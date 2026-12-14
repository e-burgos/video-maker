import { createHash, randomBytes } from 'node:crypto';

import type { OAuthLoopbackHandle, RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { FORM_CONTENT_TYPE, GoogleNetworkError, formBody, googleRequest, parseJsonObject } from './google-request';
import { youtubeApiError, youtubeNetworkError } from './youtube-api-error';
import { clearLegacyChannelIfMatches, migrateLegacyYoutubeChannel } from './migrate-legacy-youtube-channel';
import { fetchOwnChannel } from './youtube-channel';
import type { YoutubeChannel } from './youtube-channel';
import {
  readChannelRegistry,
  refreshTokenSecretFor,
  removeChannel,
  setDefaultChannelId,
  upsertChannel,
} from './youtube-channel-registry';
import type { ChannelRegistry, ConnectedChannel } from './youtube-channel-registry';
import {
  GOOGLE_API_TIMEOUT_MS,
  GOOGLE_AUTH_URL,
  GOOGLE_REVOKE_URL,
  GOOGLE_TOKEN_URL,
  OAUTH_CONNECT_TIMEOUT_MS,
  YOUTUBE_CLIENT_ID_SECRET,
  YOUTUBE_CLIENT_SECRET_SECRET,
  YOUTUBE_SCOPES,
} from './youtube-constants';

const ACCESS_TOKEN_SAFETY_MARGIN_MS = 60_000;
const DEFAULT_ACCESS_TOKEN_LIFETIME_SEC = 3600;
const VERIFIER_BYTES = 48;
const STATE_BYTES = 24;
const GOOGLE_RESOURCE = 'youtube';

export interface YoutubeIntegrationStatus {
  readonly clientConfigured: boolean;
  readonly connected: boolean;
  readonly channel: YoutubeChannel | null;
  readonly channels: readonly ConnectedChannel[];
  readonly defaultChannelId: string | null;
}

export interface YoutubeTokenSource {
  readonly accessToken: () => Promise<string>;
  readonly invalidateAccessToken: () => void;
}

export interface YoutubeOAuth {
  readonly status: () => Promise<YoutubeIntegrationStatus>;
  readonly registry: () => Promise<ChannelRegistry>;
  readonly saveClient: (clientId: string, clientSecret: string) => Promise<YoutubeIntegrationStatus>;
  readonly startConnect: () => Promise<{ readonly authUrl: string }>;
  readonly disconnect: (channelId?: string) => Promise<void>;
  readonly setDefaultChannel: (channelId: string) => Promise<YoutubeIntegrationStatus>;
  readonly accessToken: (channelId?: string | null) => Promise<string>;
  readonly invalidateAccessToken: (channelId?: string | null) => void;
  readonly tokenSourceFor: (channelId: string | null) => YoutubeTokenSource;
}

interface OAuthClient {
  readonly clientId: string;
  readonly clientSecret: string;
}

interface TokenGrant {
  readonly accessToken: string;
  readonly refreshToken: string | null;
  readonly expiresInSec: number;
}

interface CachedAccessToken {
  readonly value: string;
  readonly expiresAtMs: number;
}

interface PendingConnect {
  readonly state: string;
  readonly handle: OAuthLoopbackHandle;
}

function base64Url(bytes: Buffer): string {
  return bytes.toString('base64url');
}

function challengeOf(verifier: string): string {
  return base64Url(createHash('sha256').update(verifier).digest());
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/gu, (character) => `&#${String(character.charCodeAt(0))};`);
}

const CLOSE_WINDOW_SCRIPT = '<script>setTimeout(function () { window.close(); }, 1500);</script>';

function callbackPage(heading: string, detail: string, closeScript = ''): string {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Video Maker</title></head><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1rem"><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(detail)}</p>${closeScript}</body></html>`;
}

const SUCCESS_PAGE = callbackPage(
  'Listo, ya podés volver al estudio',
  'YouTube quedó conectado. Esta ventana se cierra sola; si no, cerrala.',
  CLOSE_WINDOW_SCRIPT,
);

function failurePage(reason: string): string {
  return callbackPage('No pudimos conectar YouTube', `${reason} Cerrá esta pestaña y probá de nuevo desde el estudio.`);
}

function notConnected(hint: string): PipelineStageError {
  return new PipelineStageError({ code: 'YOUTUBE_NOT_CONNECTED', stage: null, resource: GOOGLE_RESOURCE, hint });
}

function clientMissing(): PipelineStageError {
  return new PipelineStageError({
    code: 'YOUTUBE_CLIENT_MISSING',
    stage: null,
    resource: GOOGLE_RESOURCE,
    hint: 'store the Google OAuth client id and secret in Settings first',
  });
}

function parseGrant(text: string): TokenGrant | null {
  const body = parseJsonObject(text);
  if (body === null || typeof body.access_token !== 'string') {
    return null;
  }
  return {
    accessToken: body.access_token,
    refreshToken: typeof body.refresh_token === 'string' ? body.refresh_token : null,
    expiresInSec: typeof body.expires_in === 'number' ? body.expires_in : DEFAULT_ACCESS_TOKEN_LIFETIME_SEC,
  };
}

function channelNotConnected(channelId: string): PipelineStageError {
  return new PipelineStageError({
    code: 'YOUTUBE_CHANNEL_NOT_CONNECTED',
    stage: null,
    resource: channelId,
    hint: 'pick one of the channels connected in Settings › YouTube',
  });
}

function asYoutubeChannel(channel: ConnectedChannel | undefined): YoutubeChannel | null {
  return channel === undefined
    ? null
    : { id: channel.id, title: channel.title, handle: channel.handle, thumbnailUrl: channel.thumbnailUrl };
}

export function createYoutubeOAuth(deps: RenderApiDependencies): YoutubeOAuth {
  const { settings } = deps.localStore;
  let pending: PendingConnect | null = null;
  let migration: Promise<void> | null = null;
  const cached = new Map<string, CachedAccessToken>();
  const refreshing = new Map<string, Promise<string>>();

  const nowMs = (): number => Date.parse(deps.clock.nowIso());

  async function readClient(): Promise<OAuthClient | null> {
    const [clientId, clientSecret] = await Promise.all([
      deps.secretStore.get(YOUTUBE_CLIENT_ID_SECRET),
      deps.secretStore.get(YOUTUBE_CLIENT_SECRET_SECRET),
    ]);
    return clientId === null || clientSecret === null ? null : { clientId, clientSecret };
  }

  function cancelPendingConnect(): void {
    pending?.handle.close();
    pending = null;
  }

  async function forgetChannel(channelId: string): Promise<void> {
    cached.delete(channelId);
    removeChannel(settings, channelId);
    await deps.secretStore.delete(refreshTokenSecretFor(channelId));
    await clearLegacyChannelIfMatches(deps, channelId);
  }

  async function revokeBestEffort(token: string): Promise<void> {
    try {
      await googleRequest(deps, {
        url: GOOGLE_REVOKE_URL,
        method: 'POST',
        headers: { 'content-type': FORM_CONTENT_TYPE },
        body: formBody({ token }),
        timeoutMs: GOOGLE_API_TIMEOUT_MS,
      });
    } catch {
      deps.logger.error({ event: 'youtube-revoke-failed' });
    }
  }

  async function requestGrant(fields: Readonly<Record<string, string>>, channelId: string | null): Promise<TokenGrant> {
    let status: number;
    let text: string;
    try {
      const response = await googleRequest(deps, {
        url: GOOGLE_TOKEN_URL,
        method: 'POST',
        headers: { 'content-type': FORM_CONTENT_TYPE },
        body: formBody(fields),
        timeoutMs: GOOGLE_API_TIMEOUT_MS,
      });
      status = response.status;
      text = await response.text();
    } catch (cause) {
      throw cause instanceof GoogleNetworkError ? youtubeNetworkError(cause) : cause;
    }

    if (status === 400 && parseJsonObject(text)?.error === 'invalid_grant') {
      if (channelId !== null) {
        await forgetChannel(channelId);
      }
      throw notConnected('Google rejected the stored access, connect YouTube again');
    }
    const grant = status === 200 ? parseGrant(text) : null;
    if (grant === null) {
      throw youtubeApiError(status, text);
    }
    return grant;
  }

  function remember(channelId: string, grant: TokenGrant): void {
    cached.set(channelId, { value: grant.accessToken, expiresAtMs: nowMs() + grant.expiresInSec * 1000 });
  }

  async function refreshAccessToken(channelId: string): Promise<string> {
    const [refreshToken, client] = await Promise.all([
      deps.secretStore.get(refreshTokenSecretFor(channelId)),
      readClient(),
    ]);
    if (refreshToken === null) {
      throw notConnected('connect a YouTube channel from Settings');
    }
    if (client === null) {
      throw clientMissing();
    }
    const grant = await requestGrant(
      {
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: client.clientId,
        client_secret: client.clientSecret,
      },
      channelId,
    );
    remember(channelId, grant);
    return grant.accessToken;
  }

  function channelAccessToken(channelId: string): Promise<string> {
    const current = cached.get(channelId);
    if (current !== undefined && current.expiresAtMs - ACCESS_TOKEN_SAFETY_MARGIN_MS > nowMs()) {
      return Promise.resolve(current.value);
    }
    const inFlight =
      refreshing.get(channelId) ??
      refreshAccessToken(channelId).finally(() => {
        refreshing.delete(channelId);
      });
    refreshing.set(channelId, inFlight);
    return inFlight;
  }

  async function backfillHandle(channel: ConnectedChannel): Promise<void> {
    try {
      const fresh = await fetchOwnChannel(deps, await channelAccessToken(channel.id));
      if (fresh.id === channel.id) {
        upsertChannel(settings, { ...channel, title: fresh.title, handle: fresh.handle, thumbnailUrl: fresh.thumbnailUrl });
      }
    } catch {
      deps.logger.error({ event: 'youtube-channel-profile-failed' });
    }
  }

  async function migrate(): Promise<void> {
    const migrated = await migrateLegacyYoutubeChannel(deps);
    if (migrated !== null && (await readClient()) !== null) {
      await backfillHandle(migrated);
    }
  }

  async function registry(): Promise<ChannelRegistry> {
    migration ??= migrate().catch((cause: unknown) => {
      migration = null;
      throw cause;
    });
    await migration;
    return readChannelRegistry(settings);
  }

  async function resolveChannelId(channelId: string | null | undefined): Promise<string> {
    const { channels, defaultChannelId } = await registry();
    const target = channelId ?? defaultChannelId;
    if (target === null) {
      throw notConnected('connect a YouTube channel from Settings');
    }
    if (!channels.some((channel) => channel.id === target)) {
      throw channelNotConnected(target);
    }
    return target;
  }

  async function accessToken(channelId?: string | null): Promise<string> {
    return channelAccessToken(await resolveChannelId(channelId));
  }

  function invalidateAccessToken(channelId?: string | null): void {
    if (channelId === undefined || channelId === null) {
      cached.clear();
      return;
    }
    cached.delete(channelId);
  }

  async function status(): Promise<YoutubeIntegrationStatus> {
    const [client, { channels, defaultChannelId }] = await Promise.all([readClient(), registry()]);
    return {
      clientConfigured: client !== null,
      connected: channels.length > 0,
      channel: asYoutubeChannel(channels.find((channel) => channel.id === defaultChannelId)),
      channels,
      defaultChannelId,
    };
  }

  async function disconnectChannel(channelId: string): Promise<void> {
    const refreshToken = await deps.secretStore.get(refreshTokenSecretFor(channelId));
    if (refreshToken !== null) {
      await revokeBestEffort(refreshToken);
    }
    await forgetChannel(channelId);
  }

  async function disconnect(channelId?: string): Promise<void> {
    const { channels } = await registry();
    if (channelId !== undefined) {
      await resolveChannelId(channelId);
      await disconnectChannel(channelId);
      return;
    }
    cancelPendingConnect();
    for (const channel of channels) {
      await disconnectChannel(channel.id);
    }
    await clearLegacyChannelIfMatches(deps, null);
  }

  async function setDefaultChannel(channelId: string): Promise<YoutubeIntegrationStatus> {
    setDefaultChannelId(settings, await resolveChannelId(channelId));
    return status();
  }

  async function saveClient(clientId: string, clientSecret: string): Promise<YoutubeIntegrationStatus> {
    const previous = await readClient();
    const changed = previous === null || previous.clientId !== clientId || previous.clientSecret !== clientSecret;
    if (changed) {
      await disconnect();
      await deps.secretStore.set(YOUTUBE_CLIENT_ID_SECRET, clientId);
      await deps.secretStore.set(YOUTUBE_CLIENT_SECRET_SECRET, clientSecret);
    }
    return status();
  }

  async function completeConnect(
    client: OAuthClient,
    verifier: string,
    redirectUri: string,
    code: string,
  ): Promise<void> {
    const grant = await requestGrant(
      {
        grant_type: 'authorization_code',
        code,
        code_verifier: verifier,
        redirect_uri: redirectUri,
        client_id: client.clientId,
        client_secret: client.clientSecret,
      },
      null,
    );
    if (grant.refreshToken === null) {
      throw new PipelineStageError({
        code: 'YOUTUBE_UPLOAD_FAILED',
        stage: null,
        resource: GOOGLE_RESOURCE,
        hint: 'Google did not return a refresh token, revoke the app access in your Google account and connect again',
      });
    }
    const channel = await fetchOwnChannel(deps, grant.accessToken);
    await registry();
    await deps.secretStore.set(refreshTokenSecretFor(channel.id), grant.refreshToken);
    upsertChannel(settings, { ...channel, connectedAt: deps.clock.nowIso() });
    remember(channel.id, grant);
  }

  async function handleCallback(
    expectedState: string,
    client: OAuthClient,
    verifier: string,
    redirectUri: string,
    query: Readonly<Record<string, string>>,
  ): Promise<string> {
    pending = null;
    if (query.state !== expectedState) {
      return failurePage('La respuesta de Google no corresponde a esta conexión.');
    }
    if (query.error !== undefined || query.code === undefined) {
      return failurePage('Google no autorizó el acceso.');
    }
    try {
      await completeConnect(client, verifier, redirectUri, query.code);
      return SUCCESS_PAGE;
    } catch (cause) {
      const code = cause instanceof PipelineStageError ? cause.code : 'INTERNAL_ERROR';
      deps.logger.error({ event: 'youtube-connect-failed', detail: { code } });
      return failurePage('Google rechazó o no completó la conexión.');
    }
  }

  async function startConnect(): Promise<{ readonly authUrl: string }> {
    const client = await readClient();
    if (client === null) {
      throw clientMissing();
    }
    cancelPendingConnect();

    const verifier = base64Url(randomBytes(VERIFIER_BYTES));
    const state = base64Url(randomBytes(STATE_BYTES));
    let redirectUri = '';
    const handle = await deps.startOAuthLoopback({
      timeoutMs: OAUTH_CONNECT_TIMEOUT_MS,
      handler: (query) => handleCallback(state, client, verifier, redirectUri, query),
    });
    redirectUri = `http://127.0.0.1:${String(handle.port)}`;
    pending = { state, handle };

    const authUrl = new URL(GOOGLE_AUTH_URL);
    authUrl.search = formBody({
      client_id: client.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: YOUTUBE_SCOPES.join(' '),
      access_type: 'offline',
      prompt: 'select_account consent',
      state,
      code_challenge: challengeOf(verifier),
      code_challenge_method: 'S256',
    });
    return { authUrl: authUrl.toString() };
  }

  function tokenSourceFor(channelId: string | null): YoutubeTokenSource {
    return {
      accessToken: () => accessToken(channelId),
      invalidateAccessToken: () => {
        invalidateAccessToken(channelId);
      },
    };
  }

  return {
    status,
    registry,
    saveClient,
    startConnect,
    disconnect,
    setDefaultChannel,
    accessToken,
    invalidateAccessToken,
    tokenSourceFor,
  };
}

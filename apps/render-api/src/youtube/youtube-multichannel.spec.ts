import { describe, expect, it } from 'vitest';

import { createCallLog } from '../__fixtures__/call-log';
import { createFakeFetchRemote } from '../__fixtures__/fake-fetch-remote';
import type { FakeFetchRemoteCall } from '../__fixtures__/fake-fetch-remote';
import { createFakeOAuthLoopback, emptyRoute, formFields, jsonRoute } from '../__fixtures__/fake-google';
import { createFakeRenderApiDependencies } from '../__fixtures__/fake-render-api-dependencies';
import { toErrorPayload } from '../errors/to-error-payload';
import { GENERAL_PLAYLIST_SETTINGS_KEY, readGeneralPlaylistFor } from './publish-queue-settings';
import { refreshTokenSecretFor, YOUTUBE_CHANNELS_SETTING_KEY } from './youtube-channel-registry';
import {
  YOUTUBE_CHANNEL_SETTING_KEY,
  YOUTUBE_CLIENT_ID_SECRET,
  YOUTUBE_CLIENT_SECRET_SECRET,
  YOUTUBE_REFRESH_TOKEN_SECRET,
} from './youtube-constants';
import { createYoutubeOAuth } from './youtube-oauth';

const ACCOUNTS: Readonly<Record<string, { readonly channel: string; readonly title: string; readonly handle: string }>> = {
  'code-display': { channel: 'UCdisplay', title: 'Display Ads', handle: '@display-ads' },
  'code-gestion': { channel: 'UCgestion', title: 'IA Gestión', handle: '@ia.gestion' },
};

function bearerOf(call: FakeFetchRemoteCall): string {
  return (call.init.headers?.authorization ?? '').replace('Bearer ', '');
}

function googleAnswer(call: FakeFetchRemoteCall) {
  if (call.url === 'https://oauth2.googleapis.com/token') {
    const fields = formFields(call);
    const account = fields.code ?? fields.refresh_token?.replace('refresh-', 'code-') ?? '';
    return jsonRoute(200, { access_token: `access-${account}`, refresh_token: account.replace('code-', 'refresh-'), expires_in: 3600 });
  }
  if (call.url.includes('/youtube/v3/channels')) {
    const account = ACCOUNTS[bearerOf(call).replace('access-', '')];
    return account === undefined
      ? jsonRoute(200, { items: [] })
      : jsonRoute(200, { items: [{ id: account.channel, snippet: { title: account.title, customUrl: account.handle } }] });
  }
  return emptyRoute(200);
}

function harness() {
  const loopback = createFakeOAuthLoopback();
  const google = createFakeFetchRemote(googleAnswer);
  const deps = createFakeRenderApiDependencies(createCallLog(), {
    fetchRemote: google.fetchRemote,
    startOAuthLoopback: loopback.start,
    clock: { nowIso: () => '2026-12-14T10:00:00.000Z' },
  });
  return { deps, loopback, google, oauth: createYoutubeOAuth(deps) };
}

async function connectAccount(h: ReturnType<typeof harness>, code: string): Promise<void> {
  await h.oauth.saveClient('client-id', 'client-secret');
  const { authUrl } = await h.oauth.startConnect();
  const handler = h.loopback.handlers[h.loopback.handlers.length - 1];
  await handler?.({ code, state: new URL(authUrl).searchParams.get('state') ?? '' });
}

async function seedLegacyConnection(deps: ReturnType<typeof harness>['deps']): Promise<void> {
  await deps.secretStore.set(YOUTUBE_CLIENT_ID_SECRET, 'client-id');
  await deps.secretStore.set(YOUTUBE_CLIENT_SECRET_SECRET, 'client-secret');
  await deps.secretStore.set(YOUTUBE_REFRESH_TOKEN_SECRET, 'refresh-display');
  deps.localStore.settings.set(YOUTUBE_CHANNEL_SETTING_KEY, { id: 'UCdisplay', title: 'Display Ads', thumbnailUrl: null });
}

describe('youtube oauth with several channels', () => {
  it('adds a second channel from another Google account without losing the first one', async () => {
    const h = harness();

    await connectAccount(h, 'code-display');
    await connectAccount(h, 'code-gestion');

    const status = await h.oauth.status();
    expect(status.channels.map((channel) => [channel.id, channel.handle])).toEqual([
      ['UCdisplay', '@display-ads'],
      ['UCgestion', '@ia.gestion'],
    ]);
    expect(status.defaultChannelId).toBe('UCdisplay');
    expect(status.channel).toMatchObject({ id: 'UCdisplay', handle: '@display-ads' });
    expect(await h.deps.secretStore.get(refreshTokenSecretFor('UCdisplay'))).toBe('refresh-display');
    expect(await h.deps.secretStore.get(refreshTokenSecretFor('UCgestion'))).toBe('refresh-gestion');
  });

  it('hands out the access token of the channel asked for and the default one when none is named', async () => {
    const h = harness();
    await connectAccount(h, 'code-display');
    await connectAccount(h, 'code-gestion');

    expect(await h.oauth.accessToken('UCgestion')).toBe('access-code-gestion');
    expect(await h.oauth.accessToken()).toBe('access-code-display');
    expect(await h.oauth.tokenSourceFor('UCgestion').accessToken()).toBe('access-code-gestion');
  });

  it('refuses a token for a channel that is not connected', async () => {
    const h = harness();
    await connectAccount(h, 'code-display');

    const error = await h.oauth.accessToken('UCother').catch((cause: unknown) => toErrorPayload(cause));

    expect(error).toMatchObject({ code: 'YOUTUBE_CHANNEL_NOT_CONNECTED', resource: 'UCother' });
  });

  it('disconnects one channel, revokes only its token and moves the default to the remaining one', async () => {
    const h = harness();
    await connectAccount(h, 'code-display');
    await connectAccount(h, 'code-gestion');
    h.google.calls.length = 0;

    await h.oauth.disconnect('UCdisplay');

    const revoked = h.google.calls.filter((call) => call.url.includes('/revoke')).map((call) => formFields(call).token);
    expect(revoked).toEqual(['refresh-display']);
    const status = await h.oauth.status();
    expect(status.channels.map((channel) => channel.id)).toEqual(['UCgestion']);
    expect(status.defaultChannelId).toBe('UCgestion');
    expect(await h.deps.secretStore.get(refreshTokenSecretFor('UCdisplay'))).toBeNull();
  });

  it('sets the default channel only to a connected one', async () => {
    const h = harness();
    await connectAccount(h, 'code-display');
    await connectAccount(h, 'code-gestion');

    expect((await h.oauth.setDefaultChannel('UCgestion')).defaultChannelId).toBe('UCgestion');
    const error = await h.oauth.setDefaultChannel('UCother').catch((cause: unknown) => toErrorPayload(cause));
    expect(error).toMatchObject({ code: 'YOUTUBE_CHANNEL_NOT_CONNECTED' });
  });

  it('forgets only the channel whose access Google revoked', async () => {
    const h = harness();
    await connectAccount(h, 'code-display');
    await connectAccount(h, 'code-gestion');
    const revoked = createFakeFetchRemote((call) =>
      formFields(call).refresh_token === 'refresh-gestion' ? jsonRoute(400, { error: 'invalid_grant' }) : googleAnswer(call),
    );
    const restarted = createYoutubeOAuth(
      createFakeRenderApiDependencies(createCallLog(), {
        fetchRemote: revoked.fetchRemote,
        secretStore: h.deps.secretStore,
        localStore: h.deps.localStore,
      }),
    );

    const error = await restarted.accessToken('UCgestion').catch((cause: unknown) => toErrorPayload(cause));

    expect(error).toMatchObject({ code: 'YOUTUBE_NOT_CONNECTED' });
    expect((await restarted.status()).channels.map((channel) => channel.id)).toEqual(['UCdisplay']);
  });
});

describe('migration of the single legacy channel', () => {
  it('turns the legacy channel into the first registry entry and the default, copying its token', async () => {
    const h = harness();
    await seedLegacyConnection(h.deps);

    const status = await h.oauth.status();

    expect(status.connected).toBe(true);
    expect(status.defaultChannelId).toBe('UCdisplay');
    expect(status.channels).toEqual([
      { id: 'UCdisplay', title: 'Display Ads', handle: '@display-ads', thumbnailUrl: null, connectedAt: '2026-12-14T10:00:00.000Z' },
    ]);
    expect(await h.deps.secretStore.get(refreshTokenSecretFor('UCdisplay'))).toBe('refresh-display');
    expect(await h.deps.secretStore.get(YOUTUBE_REFRESH_TOKEN_SECRET)).toBe('refresh-display');
    expect(await h.oauth.accessToken()).toBe('access-code-display');
  });

  it('assigns the migrated channel to old publications and queue items and moves the general playlist to it', async () => {
    const h = harness();
    await seedLegacyConnection(h.deps);
    h.deps.localStore.projects.insert('promo');
    h.deps.localStore.publications.insert({
      id: 'pub-1',
      slug: 'promo',
      platform: 'youtube',
      file: 'out/a.mp4',
      title: 'A',
      privacy: 'public',
      status: 'published',
      publishAt: null,
      jobId: null,
      createdAt: '2026-12-01T10:00:00.000Z',
    });
    h.deps.localStore.publishQueue.insert({
      id: 'item-1',
      slug: 'promo',
      file: 'out/a.mp4',
      metadata: { title: 'A', description: '', tags: [], privacy: 'public' },
      createdAt: '2026-12-01T10:00:00.000Z',
    });
    h.deps.localStore.settings.set(GENERAL_PLAYLIST_SETTINGS_KEY, 'PLgeneral');

    await h.oauth.registry();

    expect(h.deps.localStore.publications.get('pub-1')?.channelId).toBe('UCdisplay');
    expect(h.deps.localStore.publishQueue.get('item-1')?.channelId).toBe('UCdisplay');
    expect(readGeneralPlaylistFor(h.deps.localStore.settings, 'UCdisplay')).toBe('PLgeneral');
  });

  it('runs once: a registry emptied by disconnecting is not refilled from the legacy keys', async () => {
    const h = harness();
    await seedLegacyConnection(h.deps);
    await h.oauth.disconnect();

    const restarted = createYoutubeOAuth(h.deps);

    expect((await restarted.status()).channels).toEqual([]);
    expect(h.deps.localStore.settings.get(YOUTUBE_CHANNEL_SETTING_KEY)).toBeNull();
    expect(await h.deps.secretStore.get(YOUTUBE_REFRESH_TOKEN_SECRET)).toBeNull();
    expect(h.deps.localStore.settings.get(YOUTUBE_CHANNELS_SETTING_KEY)).toEqual([]);
  });

  it('leaves a studio without a legacy connection untouched', async () => {
    const h = harness();

    expect(await h.oauth.registry()).toEqual({ channels: [], defaultChannelId: null });
    expect(h.deps.localStore.settings.get(YOUTUBE_CHANNELS_SETTING_KEY)).toBeNull();
  });
});

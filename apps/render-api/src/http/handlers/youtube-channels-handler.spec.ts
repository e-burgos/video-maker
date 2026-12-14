import type { MediaAsset } from '@video-maker/timeline-core';
import { describe, expect, it } from 'vitest';

import { createCallLog } from '../../__fixtures__/call-log';
import { createFakeFetchRemote } from '../../__fixtures__/fake-fetch-remote';
import type { FakeFetchRemoteCall } from '../../__fixtures__/fake-fetch-remote';
import { emptyRoute, formFields, jsonRoute } from '../../__fixtures__/fake-google';
import { createFakeObjectStorage } from '../../__fixtures__/fake-object-storage';
import { createFakeRenderApiDependencies } from '../../__fixtures__/fake-render-api-dependencies';
import { requestLine } from '../../__fixtures__/http-request';
import type { ServerConfig } from '../../config/server-config';
import type { StoreConfig } from '../../config/store-config';
import type { Job } from '../../jobs/render-job';
import { readPublishQueueSettings } from '../../youtube/publish-queue-settings';
import { refreshTokenSecretFor, writeChannels } from '../../youtube/youtube-channel-registry';
import type { ConnectedChannel } from '../../youtube/youtube-channel-registry';
import { YOUTUBE_CLIENT_ID_SECRET, YOUTUBE_CLIENT_SECRET_SECRET } from '../../youtube/youtube-constants';
import { handleRequest } from '../handle-request';
import { createRenderApiRuntime } from '../render-api-runtime';
import type { PublishQueueBody, PublishQueueItemBody } from './publish-queue-handler';
import type { PublishChannelBody } from './youtube-channels-handler';

const STORE: StoreConfig = {
  mediaRoot: '/media',
  dbPath: '/media/.studio/studio.db',
  maxUploadBytes: 2_147_483_648,
  objectStore: 'fs',
  motionAssetsRoot: '/assets',
  brandsRoot: '/brands',
};
const CONFIG: ServerConfig = { host: '127.0.0.1', port: 4310, webRoot: null, accessToken: null };
const SESSION_URI = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&upload_id=S1';

const DISPLAY: ConnectedChannel = { id: 'UCdisplay', title: 'Display Ads', handle: '@display-ads', thumbnailUrl: null, connectedAt: 't' };
const GESTION: ConnectedChannel = { id: 'UCgestion', title: 'IA Gestión', handle: '@ia.gestion', thumbnailUrl: null, connectedAt: 't' };

function brandManifest(id: string, channel: string | null): string {
  return JSON.stringify({
    id,
    name: id,
    spokenName: id,
    tagline: 'Hecho a mano.',
    logo: 'img/logo.svg',
    palette: { background: '#101820', accent: '#ff5500', accent2: '#00aaff', text: '#ffffff' },
    fonts: [{ family: 'Outfit', file: 'fonts/outfit.woff2' }],
    devices: {},
    images: {},
    music: [],
    voice: { id: 'es_AR-daniela-high', lengthScale: 1.08 },
    ...(channel === null ? {} : { publish: { youtube: { channel } } }),
  });
}

function googleAnswer(call: FakeFetchRemoteCall) {
  if (call.url === 'https://oauth2.googleapis.com/token') {
    return jsonRoute(200, { access_token: `access-${formFields(call).refresh_token ?? ''}`, expires_in: 3600 });
  }
  if (call.url.includes('/youtube/v3/playlists')) {
    const token = call.init.headers?.authorization ?? '';
    return jsonRoute(200, { items: [{ id: token.includes('gestion') ? 'PLgestion' : 'PLdisplay', snippet: { title: 'Lista' } }] });
  }
  if (call.url.includes('uploadType=resumable&part=')) {
    return emptyRoute(200, { location: SESSION_URI });
  }
  if (call.url === SESSION_URI) {
    return jsonRoute(200, { id: 'vid123' });
  }
  return emptyRoute(200);
}

async function harness(channels: readonly ConnectedChannel[] = [DISPLAY, GESTION]) {
  const callLog = createCallLog();
  const storage = createFakeObjectStorage(callLog, {
    directories: ['/media/promo', '/media/promo/out', '/brands/iagestion', '/brands/optica-gestion'],
    files: [
      { path: '/media/promo/out/video.mp4', contents: '0123456789' },
      { path: '/brands/iagestion/brand.json', contents: brandManifest('iagestion', '@ia.gestion') },
      { path: '/brands/optica-gestion/brand.json', contents: brandManifest('optica-gestion', null) },
    ],
  });
  const google = createFakeFetchRemote(googleAnswer);
  const deps = createFakeRenderApiDependencies(callLog, {
    storage,
    fetchRemote: google.fetchRemote,
    probeAsset: async ({ path }): Promise<MediaAsset> => ({
      id: path,
      kind: 'video',
      path,
      durationMs: 42_000,
      fps: 30,
      width: 1920,
      height: 1080,
      hasAudio: true,
      probedAt: '2026-12-14T00:00:00.000Z',
    }),
  });
  deps.localStore.projects.insert('promo');
  await deps.secretStore.set(YOUTUBE_CLIENT_ID_SECRET, 'client-id');
  await deps.secretStore.set(YOUTUBE_CLIENT_SECRET_SECRET, 'client-secret');
  for (const channel of channels) {
    await deps.secretStore.set(refreshTokenSecretFor(channel.id), channel.id === 'UCgestion' ? 'gestion' : 'display');
  }
  writeChannels(deps.localStore.settings, channels);
  const runtime = createRenderApiRuntime(deps, undefined, STORE);
  return { deps, runtime, google };
}

type Harness = Awaited<ReturnType<typeof harness>>;

async function* jsonBody(value: unknown): AsyncGenerator<Uint8Array> {
  yield new TextEncoder().encode(JSON.stringify(value));
}

function call(h: Harness, method: string, path: string, body?: unknown) {
  return handleRequest(
    requestLine({ method, path, ...(body === undefined ? {} : { body: jsonBody(body) }) }),
    h.deps,
    STORE,
    h.runtime,
    CONFIG,
  );
}

function errorCode(response: { body: unknown }): string | undefined {
  return (response.body as { error?: { code: string } }).error?.code;
}

const QUEUE_ITEM = { slug: 'promo', file: 'out/video.mp4', title: 'Mi video', description: 'D', tags: ['uno'], privacy: 'public' };

describe('youtube channel endpoints', () => {
  it('lists the connected channels with the default one', async () => {
    const h = await harness();

    const response = await call(h, 'GET', '/integrations/youtube/channels');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ channels: [DISPLAY, GESTION], defaultChannelId: 'UCdisplay' });
  });

  it('sets the default channel and disconnects a single channel', async () => {
    const h = await harness();

    const updated = await call(h, 'PUT', '/integrations/youtube/channels/UCgestion/default');
    expect((updated.body as { defaultChannelId: string }).defaultChannelId).toBe('UCgestion');

    const removed = await call(h, 'DELETE', '/integrations/youtube/channels/UCgestion');
    expect(removed.status).toBe(204);
    expect((await call(h, 'GET', '/integrations/youtube/channels')).body).toEqual({ channels: [DISPLAY], defaultChannelId: 'UCdisplay' });
    expect(errorCode(await call(h, 'DELETE', '/integrations/youtube/channels/UCnadie'))).toBe('YOUTUBE_CHANNEL_NOT_CONNECTED');
  });

  it('lists the playlists of the channel asked for', async () => {
    const h = await harness();

    const response = await call(h, 'GET', '/integrations/youtube/playlists?channelId=@ia.gestion');

    expect((response.body as { playlists: { id: string }[] }).playlists.map((playlist) => playlist.id)).toEqual(['PLgestion']);
  });
});

describe('channel of a project', () => {
  it('resolves the brand channel and answers the resolution error with several channels and no brand channel', async () => {
    const h = await harness();
    h.deps.localStore.projects.setBrand('promo', 'iagestion');

    const byBrand = (await call(h, 'GET', '/projects/promo/publish/youtube/channel')).body as PublishChannelBody;
    expect(byBrand).toEqual({
      channel: { id: 'UCgestion', title: 'IA Gestión', handle: '@ia.gestion' },
      source: 'brand',
      error: null,
      projectChannelId: null,
      brand: { id: 'iagestion', channel: '@ia.gestion' },
    });

    h.deps.localStore.projects.setBrand('promo', 'optica-gestion');
    const unresolved = (await call(h, 'GET', '/projects/promo/publish/youtube/channel')).body as PublishChannelBody;
    expect(unresolved.channel).toBeNull();
    expect(unresolved.error).toMatchObject({ code: 'YOUTUBE_CHANNEL_NOT_RESOLVED', resource: 'optica-gestion' });
  });

  it('stores and clears the channel chosen for the project, which wins over the brand', async () => {
    const h = await harness();
    h.deps.localStore.projects.setBrand('promo', 'iagestion');

    const chosen = (await call(h, 'PUT', '/projects/promo/publish/youtube/channel', { channelId: '@display-ads' })).body as PublishChannelBody;
    expect(chosen).toMatchObject({ channel: { id: 'UCdisplay' }, source: 'project', projectChannelId: 'UCdisplay' });

    const cleared = (await call(h, 'PUT', '/projects/promo/publish/youtube/channel', { channelId: null })).body as PublishChannelBody;
    expect(cleared).toMatchObject({ channel: { id: 'UCgestion' }, source: 'brand', projectChannelId: null });

    const unknown = await call(h, 'PUT', '/projects/promo/publish/youtube/channel', { channelId: '@otro' });
    expect(errorCode(unknown)).toBe('YOUTUBE_CHANNEL_NOT_CONNECTED');
  });

  it('answers the resolved channel and its playlists in the publish options, and honors channelId', async () => {
    const h = await harness();
    h.deps.localStore.projects.setBrand('promo', 'iagestion');

    const options = (await call(h, 'GET', '/projects/promo/publish/youtube/options')).body as {
      channels: object[];
      target: PublishChannelBody;
      playlists: { id: string }[];
    };
    expect(options.channels).toHaveLength(2);
    expect(options.target.channel?.id).toBe('UCgestion');
    expect(options.playlists.map((playlist) => playlist.id)).toEqual(['PLgestion']);

    const overridden = (await call(h, 'GET', '/projects/promo/publish/youtube/options?channelId=UCdisplay')).body as {
      target: PublishChannelBody;
      playlists: { id: string }[];
    };
    expect(overridden.target).toMatchObject({ channel: { id: 'UCdisplay' }, source: 'request' });
    expect(overridden.playlists.map((playlist) => playlist.id)).toEqual(['PLdisplay']);
  });
});

describe('publishing to the resolved channel', () => {
  it('enqueues with the brand channel and reports it on the item and in the per-channel counters', async () => {
    const h = await harness();
    h.deps.localStore.projects.setBrand('promo', 'iagestion');

    const created = await call(h, 'POST', '/publish-queue/items', QUEUE_ITEM);
    const item = (created.body as { item: PublishQueueItemBody }).item;
    expect(item).toMatchObject({ channelId: 'UCgestion', channel: { id: 'UCgestion', handle: '@ia.gestion' } });

    const queue = (await call(h, 'GET', '/publish-queue')).body as PublishQueueBody;
    expect(queue.channels.map((entry) => [entry.channel.id, entry.publishedLast24h])).toEqual([
      ['UCdisplay', 0],
      ['UCgestion', 0],
    ]);
  });

  it('refuses to enqueue when the channel cannot be decided, and accepts an explicit channelId', async () => {
    const h = await harness();
    h.deps.localStore.projects.setBrand('promo', 'optica-gestion');

    const refused = await call(h, 'POST', '/publish-queue/items', QUEUE_ITEM);
    expect(refused.status).toBe(409);
    expect(errorCode(refused)).toBe('YOUTUBE_CHANNEL_NOT_RESOLVED');

    const explicit = await call(h, 'POST', '/publish-queue/items', { ...QUEUE_ITEM, channelId: 'UCdisplay' });
    expect((explicit.body as { item: PublishQueueItemBody }).item.channelId).toBe('UCdisplay');
  });

  it('pauses and limits one channel through the settings endpoint without touching the global settings', async () => {
    const h = await harness();

    const response = await call(h, 'PUT', '/publish-queue/settings', { channelId: '@ia.gestion', paused: false, dailyLimit: 3 });

    expect(response.body).toEqual({ paused: false, dailyLimit: 3 });
    expect(readPublishQueueSettings(h.deps.localStore.settings, 'UCgestion')).toEqual({ paused: false, dailyLimit: 3 });
    expect(readPublishQueueSettings(h.deps.localStore.settings)).toEqual({ paused: true, dailyLimit: 10 });
  });

  it('uploads with the token of the brand channel and records the channel on the publication', async () => {
    const h = await harness();
    h.deps.localStore.projects.setBrand('promo', 'iagestion');

    const response = await call(h, 'POST', '/projects/promo/jobs', {
      kind: 'publish',
      platform: 'youtube',
      file: 'out/video.mp4',
      title: 'Mi video',
      privacy: 'public',
    });
    await h.runtime.jobs.whenIdle();

    expect(h.runtime.jobs.get((response.body as Job).id)?.state).toBe('succeeded');
    const upload = h.google.calls.find((entry) => entry.url.includes('uploadType=resumable&part='));
    expect(upload?.init.headers?.authorization).toBe('Bearer access-gestion');
    const publications = (await call(h, 'GET', '/projects/promo/publications')).body as { channel: object }[];
    expect(publications[0]?.channel).toEqual({ id: 'UCgestion', title: 'IA Gestión', handle: '@ia.gestion' });
  });

  it('refuses a publish job whose brand channel is not connected', async () => {
    const h = await harness([DISPLAY]);
    h.deps.localStore.projects.setBrand('promo', 'iagestion');

    const response = await call(h, 'POST', '/projects/promo/jobs', {
      kind: 'publish',
      platform: 'youtube',
      file: 'out/video.mp4',
      title: 'Mi video',
      privacy: 'public',
    });

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ error: { code: 'YOUTUBE_CHANNEL_NOT_CONNECTED', resource: '@ia.gestion' } });
  });
});

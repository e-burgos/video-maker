import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { moveLegacyGeneralPlaylistTo } from './publish-queue-settings';
import {
  hasChannelRegistry,
  refreshTokenSecretFor,
  setDefaultChannelId,
  writeChannels,
} from './youtube-channel-registry';
import type { ConnectedChannel } from './youtube-channel-registry';
import { YOUTUBE_CHANNEL_SETTING_KEY, YOUTUBE_REFRESH_TOKEN_SECRET } from './youtube-constants';

interface LegacyChannel {
  readonly id: string;
  readonly title: string;
  readonly thumbnailUrl: string | null;
}

type MigrationDeps = Pick<RenderApiDependencies, 'localStore' | 'secretStore' | 'clock'>;

function readLegacyChannel(deps: MigrationDeps): LegacyChannel | null {
  const stored = deps.localStore.settings.get(YOUTUBE_CHANNEL_SETTING_KEY) as Partial<LegacyChannel> | null;
  if (typeof stored !== 'object' || stored === null || typeof stored.id !== 'string' || stored.id === '') {
    return null;
  }
  return {
    id: stored.id,
    title: typeof stored.title === 'string' ? stored.title : stored.id,
    thumbnailUrl: typeof stored.thumbnailUrl === 'string' ? stored.thumbnailUrl : null,
  };
}

export async function migrateLegacyYoutubeChannel(deps: MigrationDeps): Promise<ConnectedChannel | null> {
  const { settings } = deps.localStore;
  if (hasChannelRegistry(settings)) {
    return null;
  }
  const legacy = readLegacyChannel(deps);
  const refreshToken = await deps.secretStore.get(YOUTUBE_REFRESH_TOKEN_SECRET);
  if (legacy === null || refreshToken === null) {
    return null;
  }
  const channel: ConnectedChannel = { ...legacy, handle: null, connectedAt: deps.clock.nowIso() };
  await deps.secretStore.set(refreshTokenSecretFor(channel.id), refreshToken);
  writeChannels(settings, [channel]);
  setDefaultChannelId(settings, channel.id);
  moveLegacyGeneralPlaylistTo(settings, channel.id);
  deps.localStore.publications.assignChannelToUnassigned(channel.id);
  deps.localStore.publishQueue.assignChannelToUnassigned(channel.id);
  return channel;
}

export async function clearLegacyChannelIfMatches(deps: MigrationDeps, channelId: string | null): Promise<void> {
  const legacy = readLegacyChannel(deps);
  if (legacy === null || (channelId !== null && legacy.id !== channelId)) {
    return;
  }
  deps.localStore.settings.delete(YOUTUBE_CHANNEL_SETTING_KEY);
  await deps.secretStore.delete(YOUTUBE_REFRESH_TOKEN_SECRET);
}

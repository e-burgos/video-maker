import type { SettingsRepository } from '@video-maker/local-store';

export const PUBLISH_QUEUE_SETTINGS_KEY = 'youtube.queue';
export const CHANNEL_QUEUE_SETTINGS_KEY = 'youtube.queue.channels';
export const CATEGORY_PLAYLISTS_SETTINGS_KEY = 'youtube.categoryPlaylists';
export const GENERAL_PLAYLIST_SETTINGS_KEY = 'youtube.generalPlaylistId';
export const GENERAL_PLAYLISTS_SETTINGS_KEY = 'youtube.generalPlaylists';

export const DEFAULT_DAILY_PUBLISH_LIMIT = 10;
export const MIN_DAILY_PUBLISH_LIMIT = 1;
export const MAX_DAILY_PUBLISH_LIMIT = 500;

export interface PublishQueueSettings {
  readonly paused: boolean;
  readonly dailyLimit: number;
}

export interface CategoryPlaylistSettings {
  readonly categoryPlaylists: Readonly<Record<string, string>>;
  readonly generalPlaylistId: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toQueueSettings(stored: Record<string, unknown>): PublishQueueSettings {
  return {
    paused: stored.paused !== false,
    dailyLimit: typeof stored.dailyLimit === 'number' ? stored.dailyLimit : DEFAULT_DAILY_PUBLISH_LIMIT,
  };
}

function readGlobalQueueSettings(settings: SettingsRepository): PublishQueueSettings {
  const stored = settings.get(PUBLISH_QUEUE_SETTINGS_KEY);
  return isRecord(stored) ? toQueueSettings(stored) : { paused: true, dailyLimit: DEFAULT_DAILY_PUBLISH_LIMIT };
}

function readStoredChannelQueueSettings(settings: SettingsRepository): Record<string, PublishQueueSettings> {
  const stored = settings.get(CHANNEL_QUEUE_SETTINGS_KEY);
  if (!isRecord(stored)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(stored).flatMap(([channelId, value]) => (isRecord(value) ? [[channelId, toQueueSettings(value)]] : [])),
  );
}

export function readPublishQueueSettings(settings: SettingsRepository, channelId: string | null = null): PublishQueueSettings {
  const own = channelId === null ? undefined : readStoredChannelQueueSettings(settings)[channelId];
  return own ?? readGlobalQueueSettings(settings);
}

export function writePublishQueueSettings(
  settings: SettingsRepository,
  value: PublishQueueSettings,
  channelId: string | null = null,
): void {
  if (channelId === null) {
    settings.set(PUBLISH_QUEUE_SETTINGS_KEY, value);
    return;
  }
  settings.set(CHANNEL_QUEUE_SETTINGS_KEY, { ...readStoredChannelQueueSettings(settings), [channelId]: value });
}

function readStringMap(settings: SettingsRepository, key: string): Record<string, string> {
  const stored = settings.get(key);
  if (!isRecord(stored)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(stored).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== ''),
  );
}

function readLegacyGeneralPlaylistId(settings: SettingsRepository): string | null {
  const general = settings.get(GENERAL_PLAYLIST_SETTINGS_KEY);
  return typeof general === 'string' && general !== '' ? general : null;
}

export function readGeneralPlaylists(settings: SettingsRepository): Readonly<Record<string, string>> {
  return readStringMap(settings, GENERAL_PLAYLISTS_SETTINGS_KEY);
}

export function readGeneralPlaylistFor(settings: SettingsRepository, channelId: string | null): string | null {
  if (channelId === null) {
    return readLegacyGeneralPlaylistId(settings);
  }
  return readGeneralPlaylists(settings)[channelId] ?? null;
}

export function writeGeneralPlaylistFor(settings: SettingsRepository, channelId: string | null, playlistId: string | null): void {
  if (channelId === null) {
    writeLegacyGeneralPlaylistId(settings, playlistId);
    return;
  }
  const others = Object.fromEntries(Object.entries(readGeneralPlaylists(settings)).filter(([key]) => key !== channelId));
  settings.set(GENERAL_PLAYLISTS_SETTINGS_KEY, playlistId === null ? others : { ...others, [channelId]: playlistId });
}

export function writeGeneralPlaylists(settings: SettingsRepository, playlists: Readonly<Record<string, string>>): void {
  settings.set(GENERAL_PLAYLISTS_SETTINGS_KEY, playlists);
}

function writeLegacyGeneralPlaylistId(settings: SettingsRepository, playlistId: string | null): void {
  if (playlistId === null) {
    settings.delete(GENERAL_PLAYLIST_SETTINGS_KEY);
    return;
  }
  settings.set(GENERAL_PLAYLIST_SETTINGS_KEY, playlistId);
}

export function moveLegacyGeneralPlaylistTo(settings: SettingsRepository, channelId: string): void {
  const legacy = readLegacyGeneralPlaylistId(settings);
  if (legacy !== null && readGeneralPlaylistFor(settings, channelId) === null) {
    writeGeneralPlaylistFor(settings, channelId, legacy);
  }
}

export function readCategoryPlaylistSettings(
  settings: SettingsRepository,
  channelId: string | null = null,
): CategoryPlaylistSettings {
  return {
    categoryPlaylists: readStringMap(settings, CATEGORY_PLAYLISTS_SETTINGS_KEY),
    generalPlaylistId: readGeneralPlaylistFor(settings, channelId),
  };
}

export function writeCategoryPlaylistSettings(
  settings: SettingsRepository,
  value: CategoryPlaylistSettings,
  channelId: string | null = null,
): void {
  settings.set(CATEGORY_PLAYLISTS_SETTINGS_KEY, value.categoryPlaylists);
  writeGeneralPlaylistFor(settings, channelId, value.generalPlaylistId);
}

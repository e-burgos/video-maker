import type { SettingsRepository } from '@video-maker/local-store';

import { YOUTUBE_REFRESH_TOKEN_SECRET } from './youtube-constants';

export const YOUTUBE_CHANNELS_SETTING_KEY = 'youtube.channels';
export const YOUTUBE_DEFAULT_CHANNEL_SETTING_KEY = 'youtube.defaultChannelId';
export const YOUTUBE_PROJECT_CHANNELS_SETTING_KEY = 'youtube.projectChannels';

export interface ConnectedChannel {
  readonly id: string;
  readonly title: string;
  readonly handle: string | null;
  readonly thumbnailUrl: string | null;
  readonly connectedAt: string;
}

export interface ChannelSummary {
  readonly id: string;
  readonly title: string;
  readonly handle: string | null;
}

export interface ChannelRegistry {
  readonly channels: readonly ConnectedChannel[];
  readonly defaultChannelId: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function textOrNull(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

function toConnectedChannel(value: unknown): ConnectedChannel | null {
  if (!isRecord(value) || typeof value.id !== 'string' || value.id === '') {
    return null;
  }
  return {
    id: value.id,
    title: typeof value.title === 'string' && value.title !== '' ? value.title : value.id,
    handle: textOrNull(value.handle),
    thumbnailUrl: textOrNull(value.thumbnailUrl),
    connectedAt: typeof value.connectedAt === 'string' ? value.connectedAt : '',
  };
}

export function refreshTokenSecretFor(channelId: string): string {
  return `${YOUTUBE_REFRESH_TOKEN_SECRET}:${channelId}`;
}

export function channelSummary(channel: ConnectedChannel): ChannelSummary {
  return { id: channel.id, title: channel.title, handle: channel.handle };
}

export function describeChannel(channels: readonly ConnectedChannel[], channelId: string | null): ChannelSummary | null {
  if (channelId === null) {
    return null;
  }
  const known = channels.find((channel) => channel.id === channelId);
  return known === undefined ? { id: channelId, title: channelId, handle: null } : channelSummary(known);
}

export function hasChannelRegistry(settings: SettingsRepository): boolean {
  return Array.isArray(settings.get(YOUTUBE_CHANNELS_SETTING_KEY));
}

export function readChannels(settings: SettingsRepository): readonly ConnectedChannel[] {
  const stored = settings.get(YOUTUBE_CHANNELS_SETTING_KEY);
  return Array.isArray(stored) ? stored.flatMap((entry) => toConnectedChannel(entry) ?? []) : [];
}

export function readChannelRegistry(settings: SettingsRepository): ChannelRegistry {
  const channels = readChannels(settings);
  const stored = settings.get(YOUTUBE_DEFAULT_CHANNEL_SETTING_KEY);
  const storedDefault = channels.find((channel) => channel.id === stored);
  return { channels, defaultChannelId: storedDefault?.id ?? channels[0]?.id ?? null };
}

export function writeChannels(settings: SettingsRepository, channels: readonly ConnectedChannel[]): void {
  settings.set(YOUTUBE_CHANNELS_SETTING_KEY, channels);
}

export function setDefaultChannelId(settings: SettingsRepository, channelId: string | null): void {
  if (channelId === null) {
    settings.delete(YOUTUBE_DEFAULT_CHANNEL_SETTING_KEY);
    return;
  }
  settings.set(YOUTUBE_DEFAULT_CHANNEL_SETTING_KEY, channelId);
}

export function upsertChannel(settings: SettingsRepository, channel: ConnectedChannel): void {
  const { channels, defaultChannelId } = readChannelRegistry(settings);
  const known = channels.some((existing) => existing.id === channel.id);
  writeChannels(
    settings,
    known ? channels.map((existing) => (existing.id === channel.id ? channel : existing)) : [...channels, channel],
  );
  setDefaultChannelId(settings, defaultChannelId ?? channel.id);
}

export function removeChannel(settings: SettingsRepository, channelId: string): void {
  const { channels, defaultChannelId } = readChannelRegistry(settings);
  const remaining = channels.filter((channel) => channel.id !== channelId);
  writeChannels(settings, remaining);
  setDefaultChannelId(settings, defaultChannelId === channelId ? (remaining[0]?.id ?? null) : defaultChannelId);
}

export function readProjectChannels(settings: SettingsRepository): Readonly<Record<string, string>> {
  const stored = settings.get(YOUTUBE_PROJECT_CHANNELS_SETTING_KEY);
  if (!isRecord(stored)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(stored).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== ''),
  );
}

export function setProjectChannel(settings: SettingsRepository, slug: string, channelId: string | null): void {
  const others = Object.fromEntries(Object.entries(readProjectChannels(settings)).filter(([key]) => key !== slug));
  settings.set(YOUTUBE_PROJECT_CHANNELS_SETTING_KEY, channelId === null ? others : { ...others, [slug]: channelId });
}

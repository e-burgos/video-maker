import type { ReviewStatus } from '@video-maker/timeline-core';
import { responseShapeUnexpected } from './render-api-error';
import { YOUTUBE_PRIVACIES } from './youtube-types';
import type {
  Publication,
  PublishJob,
  YouTubeChannel,
  YouTubeChannelSource,
  YouTubeChannelSummary,
  YouTubeConnectedChannel,
  YouTubeConnectStart,
  YouTubeDraft,
  YouTubeIntegration,
  YouTubePlaylist,
  YouTubePrivacy,
  YouTubePublishFile,
  YouTubePublishOptions,
  YouTubePublishTarget,
} from './youtube-types';
import type { PublicationStatus, RenderApiErrorPayload } from './render-api-types';
import { parseJob } from './parse-render-job';

const PUBLICATION_STATUSES: readonly PublicationStatus[] = ['uploading', 'published', 'scheduled', 'failed'];
const CHANNEL_SOURCES: readonly YouTubeChannelSource[] = ['request', 'project', 'brand', 'default'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringOrNull(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

export function isYouTubePrivacy(value: unknown): value is YouTubePrivacy {
  return typeof value === 'string' && (YOUTUBE_PRIVACIES as readonly string[]).includes(value);
}

function isChannel(value: unknown): value is YouTubeChannel {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    typeof value['title'] === 'string' &&
    isStringOrNull(value['thumbnailUrl'] ?? null)
  );
}

function normalizeChannel(value: YouTubeChannel): YouTubeChannel {
  const handle = typeof value.handle === 'string' ? { handle: value.handle } : {};
  return { id: value.id, title: value.title, thumbnailUrl: value.thumbnailUrl ?? null, ...handle };
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

export function parseChannelSummary(value: unknown): YouTubeChannelSummary | null {
  if (!isRecord(value) || typeof value['id'] !== 'string' || typeof value['title'] !== 'string') {
    return null;
  }
  return { id: value['id'], title: value['title'], handle: stringOrNull(value['handle']) };
}

function parseConnectedChannel(value: unknown): YouTubeConnectedChannel | null {
  const summary = parseChannelSummary(value);
  if (summary === null || !isRecord(value)) {
    return null;
  }
  return {
    ...summary,
    thumbnailUrl: stringOrNull(value['thumbnailUrl']),
    connectedAt: stringOrNull(value['connectedAt']) ?? '',
  };
}

function parseConnectedChannels(value: unknown): YouTubeConnectedChannel[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map(parseConnectedChannel).filter((channel): channel is YouTubeConnectedChannel => channel !== null);
}

function parseErrorPayload(value: unknown): RenderApiErrorPayload | null {
  if (!isRecord(value) || typeof value['code'] !== 'string' || typeof value['message'] !== 'string') {
    return null;
  }
  return value as RenderApiErrorPayload;
}

function parseChannelSource(value: unknown): YouTubeChannelSource | null {
  return typeof value === 'string' && (CHANNEL_SOURCES as readonly string[]).includes(value)
    ? (value as YouTubeChannelSource)
    : null;
}

export function parsePublishTarget(value: unknown): YouTubePublishTarget | null {
  if (!isRecord(value)) {
    return null;
  }
  return {
    channel: parseChannelSummary(value['channel']),
    source: parseChannelSource(value['source']),
    error: parseErrorPayload(value['error']),
  };
}

function parseChannelSummaries(value: unknown): YouTubeChannelSummary[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map(parseChannelSummary).filter((channel): channel is YouTubeChannelSummary => channel !== null);
}

export function parseYouTubeIntegration(value: unknown): YouTubeIntegration {
  if (
    !isRecord(value) ||
    typeof value['clientConfigured'] !== 'boolean' ||
    typeof value['connected'] !== 'boolean' ||
    !(value['channel'] === null || value['channel'] === undefined || isChannel(value['channel']))
  ) {
    throw responseShapeUnexpected(200, 'a youtube integration document');
  }

  const channel = isChannel(value['channel']) ? normalizeChannel(value['channel']) : null;
  return {
    clientConfigured: value['clientConfigured'],
    connected: value['connected'],
    channel,
    channels: parseConnectedChannels(value['channels']),
    defaultChannelId: stringOrNull(value['defaultChannelId']) ?? channel?.id ?? null,
  };
}

export function parseYouTubeConnectStart(value: unknown): YouTubeConnectStart {
  if (!isRecord(value) || typeof value['authUrl'] !== 'string') {
    throw responseShapeUnexpected(200, 'a youtube connect document');
  }

  return { authUrl: value['authUrl'] };
}

function isReviewStatus(value: unknown): value is ReviewStatus {
  return value === 'pass' || value === 'warn' || value === 'fail';
}

function isPublishFile(value: unknown): value is YouTubePublishFile {
  return (
    isRecord(value) &&
    typeof value['path'] === 'string' &&
    typeof value['durationSec'] === 'number' &&
    typeof value['width'] === 'number' &&
    typeof value['height'] === 'number' &&
    typeof value['isShort'] === 'boolean' &&
    typeof value['sizeBytes'] === 'number' &&
    (value['reviewStatus'] === undefined || value['reviewStatus'] === null || isReviewStatus(value['reviewStatus']))
  );
}

function isPlaylist(value: unknown): value is YouTubePlaylist {
  return isRecord(value) && typeof value['id'] === 'string' && typeof value['title'] === 'string';
}

export function parseYouTubePublishOptions(value: unknown): YouTubePublishOptions {
  if (
    !isRecord(value) ||
    !Array.isArray(value['files']) ||
    !value['files'].every(isPublishFile) ||
    !Array.isArray(value['playlists']) ||
    !value['playlists'].every(isPlaylist)
  ) {
    throw responseShapeUnexpected(200, 'a youtube publish options document');
  }

  const defaults = value['defaults'];
  const privacy =
    isRecord(defaults) && isYouTubePrivacy(defaults['privacy']) ? defaults['privacy'] : 'public';

  return {
    files: value['files'].map((file) => ({ ...file, reviewStatus: file.reviewStatus ?? null })),
    playlists: value['playlists'],
    defaults: { privacy },
    channels: parseChannelSummaries(value['channels']),
    target: parsePublishTarget(value['target']),
  };
}

export function parseYouTubeDraft(value: unknown): YouTubeDraft {
  if (
    !isRecord(value) ||
    typeof value['title'] !== 'string' ||
    typeof value['description'] !== 'string' ||
    !Array.isArray(value['tags']) ||
    !value['tags'].every((tag) => typeof tag === 'string')
  ) {
    throw responseShapeUnexpected(200, 'a youtube metadata draft');
  }

  return { title: value['title'], description: value['description'], tags: value['tags'] as string[] };
}

function isPublication(value: unknown): value is Publication {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    typeof value['platform'] === 'string' &&
    typeof value['file'] === 'string' &&
    typeof value['title'] === 'string' &&
    isStringOrNull(value['videoId'] ?? null) &&
    isStringOrNull(value['url'] ?? null) &&
    isYouTubePrivacy(value['privacy']) &&
    typeof value['status'] === 'string' &&
    (PUBLICATION_STATUSES as readonly string[]).includes(value['status']) &&
    isStringOrNull(value['publishAt'] ?? null) &&
    isStringOrNull(value['publishedAt'] ?? null) &&
    typeof value['createdAt'] === 'string'
  );
}

export function parsePublications(value: unknown): Publication[] {
  if (!Array.isArray(value) || !value.every(isPublication)) {
    throw responseShapeUnexpected(200, 'a publication listing');
  }

  return value.map((publication) => ({
    ...publication,
    videoId: publication.videoId ?? null,
    url: publication.url ?? null,
    publishAt: publication.publishAt ?? null,
    publishedAt: publication.publishedAt ?? null,
    channel: parseChannelSummary(publication.channel),
  }));
}

export function parsePublishJob(value: unknown): PublishJob {
  const job = parseJob(value);
  if (job.kind !== 'publish') {
    throw responseShapeUnexpected(200, 'a publish job document');
  }

  return job;
}

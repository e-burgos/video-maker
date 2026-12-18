import { responseShapeUnexpected } from './render-api-error';
import type { ProjectMode } from './render-api-types';
import {
  SOCIAL_CONNECTION_METHODS,
  SOCIAL_FORMAT_PURPOSES,
  SOCIAL_NETWORKS,
  VIDEO_PLACEMENTS,
  SOCIAL_PIECE_STATUSES,
  SOCIAL_SCHEDULE_STATUSES,
  VIDEO_SCHEDULE_STATUSES,
  YOUTUBE_VIDEO_STATUSES,
} from './social-types';
import type {
  PublishableVideo,
  YoutubeVideoState,
  VideoPlacementOption,
  SocialPieceSchedule,
  CalendarEntry,
  CreatedSocialScheduleItem,
  SocialConnection,
  SocialConnectionAccount,
  SocialConnectionMethod,
  SocialConnections,
  SocialFormat,
  SocialHandoff,
  SocialNetwork,
  SocialPiece,
  SocialPieceStatus,
  SocialScheduleItem,
  SocialScheduleStatus,
  VideoScheduleStatus,
  YoutubeScheduleEntry,
} from './social-types';

const PROJECT_MODES: readonly ProjectMode[] = ['footage', 'motion', '3d', 'generative'];

export type JsonObject = Record<string, unknown>;

export function isRecord(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

export function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

export function oneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

export function requireRecord(value: unknown, context: string): JsonObject {
  if (!isRecord(value)) {
    throw responseShapeUnexpected(200, context);
  }
  return value;
}

export function requireString(source: JsonObject, key: string, context: string): string {
  const value = source[key];
  if (typeof value !== 'string') {
    throw responseShapeUnexpected(200, context);
  }
  return value;
}

function requireNetwork(source: JsonObject, context: string): SocialNetwork {
  const value = source['network'];
  if (!oneOf(SOCIAL_NETWORKS, value)) {
    throw responseShapeUnexpected(200, context);
  }
  return value;
}

function requireMethod(source: JsonObject, context: string): SocialConnectionMethod {
  const value = source['method'];
  if (!oneOf(SOCIAL_CONNECTION_METHODS, value)) {
    throw responseShapeUnexpected(200, context);
  }
  return value;
}

function parseAccount(value: unknown, context: string): SocialConnectionAccount {
  if (!isRecord(value) || !Object.values(value).every((entry) => typeof entry === 'string')) {
    throw responseShapeUnexpected(200, context);
  }
  return { ...(value as SocialConnectionAccount) };
}

export function parseSocialFormat(value: unknown): SocialFormat {
  const context = 'a social format';
  const source = requireRecord(value, context);
  const numbers = ['widthPx', 'heightPx', 'minSlides', 'maxSlides', 'captionMaxChars', 'maxHashtags'] as const;
  if (numbers.some((key) => typeof source[key] !== 'number') || !(source['output'] === 'jpg' || source['output'] === 'pdf')) {
    throw responseShapeUnexpected(200, context);
  }
  return {
    id: requireString(source, 'id', context),
    network: requireNetwork(source, context),
    label: requireString(source, 'label', context),
    widthPx: source['widthPx'] as number,
    heightPx: source['heightPx'] as number,
    minSlides: source['minSlides'] as number,
    maxSlides: source['maxSlides'] as number,
    output: source['output'],
    captionMaxChars: source['captionMaxChars'] as number,
    maxHashtags: source['maxHashtags'] as number,
    guidance: typeof source['guidance'] === 'string' ? source['guidance'] : '',
    purpose: oneOf(SOCIAL_FORMAT_PURPOSES, source['purpose']) ? source['purpose'] : 'post',
  };
}

export function parseSocialFormats(value: unknown): SocialFormat[] {
  const source = requireRecord(value, 'a social format listing');
  if (!Array.isArray(source['formats'])) {
    throw responseShapeUnexpected(200, 'a social format listing');
  }
  return source['formats'].map(parseSocialFormat);
}

function parsePieceContent(value: unknown, context: string) {
  const source = requireRecord(value, context);
  if (typeof source['caption'] !== 'string' || !isStringArray(source['hashtags']) || !Array.isArray(source['slides'])) {
    throw responseShapeUnexpected(200, context);
  }
  return {
    caption: source['caption'],
    hashtags: source['hashtags'],
    firstComment: stringOrNull(source['firstComment']),
    altText: stringOrNull(source['altText']),
    documentTitle: stringOrNull(source['documentTitle']),
    slideCount: source['slides'].length,
  };
}

function approvedAtOf(value: unknown): string | null {
  return isRecord(value) ? stringOrNull(value['approvedAt']) : null;
}

function pieceScheduleOf(value: unknown): SocialPieceSchedule | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const { id, scheduledAt, status, connectionId } = record;
  return typeof id === 'string' && typeof scheduledAt === 'string' && typeof status === 'string' && typeof connectionId === 'string'
    ? { id, scheduledAt, status, connectionId }
    : null;
}

export function parseSocialPiece(value: unknown): SocialPiece {
  const context = 'a social piece';
  const source = requireRecord(value, context);
  const status = source['status'];
  if (
    !oneOf<SocialPieceStatus>(SOCIAL_PIECE_STATUSES, status) ||
    typeof source['renderUpToDate'] !== 'boolean' ||
    !isStringArray(source['files']) ||
    !isStringArray(source['warnings'])
  ) {
    throw responseShapeUnexpected(200, context);
  }
  return {
    id: requireString(source, 'id', context),
    brand: requireString(source, 'brand', context),
    format: parseSocialFormat(source['format']),
    title: requireString(source, 'title', context),
    status,
    content: parsePieceContent(source['content'], context),
    composedCaption: requireString(source, 'composedCaption', context),
    renderUpToDate: source['renderUpToDate'],
    files: source['files'],
    warnings: source['warnings'],
    approvedAt: approvedAtOf(source['approval']),
    schedule: pieceScheduleOf(source['schedule']),
    createdAt: requireString(source, 'createdAt', context),
    updatedAt: requireString(source, 'updatedAt', context),
  };
}

export function parseSocialPieces(value: unknown): SocialPiece[] {
  const source = requireRecord(value, 'a social piece listing');
  if (!Array.isArray(source['pieces'])) {
    throw responseShapeUnexpected(200, 'a social piece listing');
  }
  return source['pieces'].map(parseSocialPiece);
}

export function parseSocialConnection(value: unknown): SocialConnection {
  const context = 'a social connection';
  const source = requireRecord(value, context);
  if (!isStringArray(source['brands'])) {
    throw responseShapeUnexpected(200, context);
  }
  return {
    id: requireString(source, 'id', context),
    network: requireNetwork(source, context),
    label: requireString(source, 'label', context),
    handle: stringOrNull(source['handle']),
    method: requireMethod(source, context),
    account: parseAccount(source['account'], context),
    brands: source['brands'],
    openUrl: stringOrNull(source['openUrl']),
  };
}

export function parseSocialConnections(value: unknown): SocialConnections {
  const source = requireRecord(value, 'a social connection listing');
  if (!Array.isArray(source['connections'])) {
    throw responseShapeUnexpected(200, 'a social connection listing');
  }
  return { connections: source['connections'].map(parseSocialConnection) };
}

export function parseSocialScheduleItem(value: unknown): SocialScheduleItem {
  const context = 'a social schedule item';
  const source = requireRecord(value, context);
  const status = source['status'];
  const connection = requireRecord(source['connection'], context);
  if (
    !oneOf<SocialScheduleStatus>(SOCIAL_SCHEDULE_STATUSES, status) ||
    typeof source['ready'] !== 'boolean' ||
    typeof source['outOfSync'] !== 'boolean'
  ) {
    throw responseShapeUnexpected(200, context);
  }
  return {
    kind: 'social',
    id: requireString(source, 'id', context),
    brand: requireString(source, 'brand', context),
    network: requireNetwork(source, context),
    connectionId: requireString(source, 'connectionId', context),
    pieceId: stringOrNull(source['pieceId']),
    videoSlug: stringOrNull(source['videoSlug']),
    scheduledAt: requireString(source, 'scheduledAt', context),
    status,
    externalUrl: stringOrNull(source['externalUrl']),
    notes: stringOrNull(source['notes']),
    piece: parseSchedulePiece(source['piece'], context),
    video: parseScheduleVideo(source['video']),
    connection: {
      id: requireString(connection, 'id', context),
      label: requireString(connection, 'label', context),
      handle: stringOrNull(connection['handle']),
    },
    ready: source['ready'],
    outOfSync: source['outOfSync'],
    missingCrossPost: oneOf(SOCIAL_NETWORKS, source['missingCrossPost']) ? source['missingCrossPost'] : null,
  };
}

export function parseCreatedScheduleItem(value: unknown): CreatedSocialScheduleItem {
  const source = requireRecord(value, 'a social schedule item');
  const crossPosted = source['crossPosted'];
  return {
    ...parseSocialScheduleItem(source),
    crossPosted: isRecord(crossPosted) ? parseSocialScheduleItem(crossPosted) : null,
  };
}

export function parseScheduleVideo(value: unknown): SocialScheduleItem['video'] {
  if (!isRecord(value) || typeof value['slug'] !== 'string' || value['slug'] === '') {
    return null;
  }
  return { slug: value['slug'], title: optionalText(value['title']) ?? value['slug'], file: optionalText(value['file']) };
}

function parseSchedulePiece(value: unknown, context: string): SocialScheduleItem['piece'] {
  if (value === null || value === undefined) {
    return null;
  }
  const source = requireRecord(value, context);
  return {
    id: requireString(source, 'id', context),
    title: requireString(source, 'title', context),
    format: requireString(source, 'format', context),
    status: requireString(source, 'status', context),
    thumbnail: stringOrNull(source['thumbnail']),
    files: Array.isArray(source['files']) ? source['files'].filter((file): file is string => typeof file === 'string') : [],
  };
}

function parseYoutubeEntry(source: JsonObject): YoutubeScheduleEntry {
  const context = 'a youtube calendar entry';
  return {
    kind: 'youtube',
    id: requireString(source, 'id', context),
    brand: requireString(source, 'brand', context),
    slug: requireString(source, 'slug', context),
    title: requireString(source, 'title', context),
    scheduledAt: requireString(source, 'scheduledAt', context),
    status: requireString(source, 'status', context),
    url: stringOrNull(source['url']),
    file: stringOrNull(source['file']),
  };
}

export function parseCalendarEntry(value: unknown): CalendarEntry {
  const source = requireRecord(value, 'a calendar entry');
  return source['kind'] === 'youtube' ? parseYoutubeEntry(source) : parseSocialScheduleItem(source);
}

export function parseCalendarEntries(value: unknown): CalendarEntry[] {
  const source = requireRecord(value, 'a social calendar');
  if (!Array.isArray(source['entries'])) {
    throw responseShapeUnexpected(200, 'a social calendar');
  }
  return source['entries'].map(parseCalendarEntry);
}

export function parseSocialHandoff(value: unknown): SocialHandoff {
  const context = 'a social handoff';
  const source = requireRecord(value, context);
  if (!isStringArray(source['files'])) {
    throw responseShapeUnexpected(200, context);
  }
  return {
    item: parseSocialScheduleItem(source['item']),
    method: requireMethod(source, context),
    openUrl: stringOrNull(source['openUrl']),
    handle: stringOrNull(source['handle']),
    scheduledLocal: requireString(source, 'scheduledLocal', context),
    timeZone: requireString(source, 'timeZone', context),
    postType: requireString(source, 'postType', context),
    caption: requireString(source, 'caption', context),
    firstComment: stringOrNull(source['firstComment']),
    altText: stringOrNull(source['altText']),
    documentTitle: stringOrNull(source['documentTitle']),
    files: source['files'],
  };
}

function parsePlacementOption(value: unknown): VideoPlacementOption[] {
  if (typeof value !== 'object' || value === null) {
    return [];
  }
  const { network, placement } = value as Record<string, unknown>;
  return oneOf(SOCIAL_NETWORKS, network) && oneOf(VIDEO_PLACEMENTS, placement) ? [{ network, placement }] : [];
}

function parsePublishableVideo(value: unknown): PublishableVideo {
  const context = 'a publishable video';
  const source = requireRecord(value, context);
  const networks = source['networks'];
  const width = source['width'];
  const height = source['height'];
  const durationSec = source['durationSec'];
  if (!isStringArray(networks) || typeof width !== 'number' || typeof height !== 'number' || typeof durationSec !== 'number') {
    throw responseShapeUnexpected(200, context);
  }
  return {
    slug: requireString(source, 'slug', context),
    title: requireString(source, 'title', context),
    brand: typeof source['brand'] === 'string' ? source['brand'] : null,
    file: requireString(source, 'file', context),
    width,
    height,
    durationSec,
    renderedAt: typeof source['renderedAt'] === 'string' ? source['renderedAt'] : null,
    networks: networks.filter((network): network is SocialNetwork => (SOCIAL_NETWORKS as readonly string[]).includes(network)),
    placements: Array.isArray(source['placements']) ? source['placements'].flatMap(parsePlacementOption) : [],
    mode: PROJECT_MODES.find((mode) => mode === source['mode']) ?? null,
    targetNetworks: knownNetworks(source['targetNetworks']),
    scheduleStatus: parseVideoScheduleStatus(source['scheduleStatus']),
    youtube: parseYoutubeVideoState(source['youtube']),
  };
}

function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

export function parseYoutubeVideoState(value: unknown): YoutubeVideoState | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const source = value as Record<string, unknown>;
  const status = YOUTUBE_VIDEO_STATUSES.find((candidate) => candidate === source['status']);
  return status === undefined ? null : { status, at: optionalText(source['at']), url: optionalText(source['url']) };
}

export function knownNetworks(value: unknown): SocialNetwork[] {
  return isStringArray(value)
    ? value.filter((network): network is SocialNetwork => (SOCIAL_NETWORKS as readonly string[]).includes(network))
    : [];
}

function parseVideoScheduleStatus(value: unknown): VideoScheduleStatus {
  return VIDEO_SCHEDULE_STATUSES.find((status) => status === value) ?? 'unscheduled';
}

export function parsePublishableVideos(value: unknown): PublishableVideo[] {
  const source = requireRecord(value, 'publishable videos');
  const videos = source['videos'];
  if (!Array.isArray(videos)) {
    throw responseShapeUnexpected(200, 'publishable videos');
  }
  return videos.map(parsePublishableVideo);
}

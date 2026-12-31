import { SOCIAL_NETWORKS } from '@video-maker/local-store';
import type {
  SocialNetwork,
  SocialScheduleRecord,
} from '@video-maker/local-store';
import { join } from 'node:path/posix';
import { z } from 'zod';

import { brandSocialOf } from '../brands/brand-library';
import type { BrandCrossPost } from '../brands/brand-social';
import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { PLACEMENT_RULES, VIDEO_PLACEMENTS } from './video-placements';
import {
  brandConnection,
  connectionOpenUrl,
  parseWith,
  requireConnection,
} from './social-connections-service';
import {
  isApprovedAndCurrent,
  requirePiece,
  toPieceView,
} from './social-pieces-service';
import type { SocialPieceView } from './social-pieces-service';

export const SOCIAL_TIME_ZONE = 'America/Argentina/Buenos_Aires';

const IsoDate = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'an ISO date-time');

export const NewScheduleItemSchema = z
  .strictObject({
    brand: z.string().trim().min(1).optional(),
    pieceId: z.string().trim().min(1).optional(),
    video: z
      .strictObject({
        slug: z.string().trim().min(1),
        file: z.string().trim().min(1),
        network: z.enum(SOCIAL_NETWORKS),
        placement: z.enum(VIDEO_PLACEMENTS).optional(),
      })
      .optional(),
    scheduledAt: IsoDate,
    connectionId: z.string().trim().min(1).optional(),
    notes: z.string().max(500).nullable().default(null),
  })
  .refine(
    (value) => (value.pieceId === undefined) !== (value.video === undefined),
    'give either pieceId or video',
  );

export const ScheduleItemPatchSchema = z.strictObject({
  scheduledAt: IsoDate.optional(),
  notes: z.string().max(500).nullable().optional(),
  status: z.enum(['cancelled', 'published', 'planned']).optional(),
  externalUrl: z.string().url().nullable().optional(),
});

export const ConfirmScheduledSchema = z.strictObject({
  externalUrl: z.string().url().nullable().default(null),
});

export const CalendarQuerySchema = z.strictObject({
  brand: z.string().trim().min(1).optional(),
  from: IsoDate.optional(),
  to: IsoDate.optional(),
});

export interface ScheduleItemView extends SocialScheduleRecord {
  readonly kind: 'social';
  readonly piece: {
    readonly id: string;
    readonly title: string;
    readonly format: string;
    readonly status: string;
    readonly thumbnail: string | null;
    readonly files: readonly string[];
  } | null;
  readonly video: ScheduleVideoView | null;
  readonly connection: {
    readonly id: string;
    readonly label: string;
    readonly handle: string | null;
  };
  readonly ready: boolean;
  readonly outOfSync: boolean;
  readonly missingCrossPost: SocialNetwork | null;
}

export interface ScheduleVideoView {
  readonly slug: string;
  readonly title: string;
  readonly file: string | null;
}

export function scheduleVideoOf(deps: RenderApiDependencies, item: SocialScheduleRecord): ScheduleVideoView | null {
  if (item.videoSlug === null) {
    return null;
  }
  const title = deps.localStore.projects.get(item.videoSlug)?.title ?? null;
  return { slug: item.videoSlug, title: title ?? item.videoSlug, file: item.videoFile };
}

export interface CreatedScheduleItem extends ScheduleItemView {
  readonly crossPosted: ScheduleItemView | null;
}

export interface YoutubeCalendarEntry {
  readonly kind: 'youtube';
  readonly id: string;
  readonly brand: string;
  readonly slug: string;
  readonly title: string;
  readonly scheduledAt: string;
  readonly status: string;
  readonly url: string | null;
  readonly file: string | null;
}

export type CalendarEntry = ScheduleItemView | YoutubeCalendarEntry;

export interface SocialHandoff {
  readonly item: ScheduleItemView;
  readonly method: string;
  readonly openUrl: string | null;
  readonly account: Readonly<Record<string, string>>;
  readonly handle: string | null;
  readonly scheduledLocal: string;
  readonly timeZone: string;
  readonly postType: string;
  readonly caption: string;
  readonly firstComment: string | null;
  readonly altText: string | null;
  readonly documentTitle: string | null;
  readonly files: readonly string[];
}

function scheduleInvalid(
  hint: string,
  resource: string | null = null,
): PipelineStageError {
  return new PipelineStageError({
    code: 'SOCIAL_SCHEDULE_INVALID',
    stage: null,
    resource,
    hint,
  });
}

export function requireScheduleItem(
  deps: RenderApiDependencies,
  id: string,
): SocialScheduleRecord {
  const item = deps.localStore.socialSchedule.get(id);
  if (item === null) {
    throw new PipelineStageError({
      code: 'SOCIAL_SCHEDULE_ITEM_NOT_FOUND',
      stage: null,
      resource: id,
    });
  }
  return item;
}

function syncHash(
  deps: RenderApiDependencies,
  item: SocialScheduleRecord,
  piece: SocialPieceView | null,
): string {
  return deps.hashText(
    JSON.stringify({
      at: item.scheduledAt,
      content: piece?.contentHash ?? item.videoFile,
    }),
  );
}

function pieceOf(
  deps: RenderApiDependencies,
  item: SocialScheduleRecord,
): SocialPieceView | null {
  return item.pieceId === null
    ? null
    : toPieceView(deps, requirePiece(deps, item.pieceId));
}

function sameContent(left: SocialScheduleRecord, right: SocialScheduleRecord): boolean {
  return left.pieceId !== null
    ? left.pieceId === right.pieceId
    : left.videoSlug !== null && left.videoSlug === right.videoSlug && left.videoFile === right.videoFile;
}

function isLive(item: SocialScheduleRecord): boolean {
  return item.status !== 'cancelled';
}

export function missingCrossPostOf(
  item: SocialScheduleRecord,
  crossPost: readonly BrandCrossPost[],
  schedule: readonly SocialScheduleRecord[],
): SocialNetwork | null {
  if (!isLive(item)) {
    return null;
  }
  const missing = crossPost.find(
    (rule) =>
      rule.from === item.network &&
      !schedule.some((other) => other.network === rule.to && isLive(other) && sameContent(item, other)),
  );
  return missing?.to ?? null;
}

export function toScheduleItemView(
  deps: RenderApiDependencies,
  item: SocialScheduleRecord,
  crossPost: readonly BrandCrossPost[] = [],
): ScheduleItemView {
  const piece = pieceOf(deps, item);
  const connection = requireConnection(deps, item.connectionId);
  return {
    ...item,
    kind: 'social',
    piece:
      piece === null
        ? null
        : {
            id: piece.id,
            title: piece.title,
            format: piece.format.id,
            status: piece.status,
            thumbnail:
              piece.files.find((file) => !file.endsWith('.pdf')) ?? null,
            files: piece.files,
          },
    video: scheduleVideoOf(deps, item),
    connection: {
      id: connection.id,
      label: connection.label,
      handle: connection.handle,
    },
    ready:
      piece === null ? item.videoFile !== null : isApprovedAndCurrent(piece),
    outOfSync:
      item.status === 'scheduled' &&
      item.handedOffHash !== syncHash(deps, item, piece),
    missingCrossPost:
      crossPost.length === 0
        ? null
        : missingCrossPostOf(item, crossPost, deps.localStore.socialSchedule.list({ brand: item.brand })),
  };
}

function videoBrand(deps: RenderApiDependencies, slug: string): string | null {
  const own = deps.localStore.projects.get(slug)?.brand ?? null;
  if (own !== null) {
    return own;
  }
  const organization = deps.localStore.organization.getOrganization();
  const folderId = organization.videos[slug]?.folderId;
  return organization.folders.find((folder) => folder.id === folderId)?.brands?.[0] ?? null;
}

function resolveConnectionId(
  deps: RenderApiDependencies,
  brand: string,
  network: SocialNetwork,
  explicit: string | undefined,
): string {
  if (explicit !== undefined) {
    const connection = requireConnection(deps, explicit);
    if (connection.network !== network) {
      throw scheduleInvalid(
        `connection ${connection.id} is ${connection.network}, the item goes to ${network}`,
        explicit,
      );
    }
    if (!deps.localStore.socialConnections.linksOfBrand(brand).some((link) => link.connectionId === connection.id)) {
      throw scheduleInvalid(`connection ${connection.id} is not linked to ${brand}: link it to the brand first or pick one of its own accounts`, explicit);
    }
    return connection.id;
  }
  const linked = brandConnection(deps, brand, network);
  if (linked === null) {
    throw new PipelineStageError({
      code: 'SOCIAL_CONNECTION_NOT_FOUND',
      stage: null,
      resource: `${brand}/${network}`,
      hint: `Link a ${network} connection to ${brand} first.`,
    });
  }
  return linked.id;
}

function placementOn(network: SocialNetwork, placement: string | null): string | null {
  return PLACEMENT_RULES.some((rule) => rule.network === network && rule.placement === placement) ? placement : null;
}

function crossPostPair(
  deps: RenderApiDependencies,
  record: SocialScheduleRecord,
  crossPost: readonly BrandCrossPost[],
): SocialScheduleRecord | null {
  const rule = crossPost.find((candidate) => candidate.from === record.network);
  const connection = rule === undefined ? null : brandConnection(deps, record.brand, rule.to);
  if (rule === undefined || connection === null) {
    return null;
  }
  const taken = deps.localStore.socialSchedule
    .list({ brand: record.brand })
    .some((other) => other.network === rule.to && isLive(other) && other.scheduledAt === record.scheduledAt && sameContent(record, other));
  if (taken) {
    return null;
  }
  return deps.localStore.socialSchedule.insert({
    id: deps.randomId(),
    brand: record.brand,
    network: rule.to,
    connectionId: connection.id,
    pieceId: record.pieceId,
    videoSlug: record.videoSlug,
    videoFile: record.videoFile,
    videoPlacement: placementOn(rule.to, record.videoPlacement),
    scheduledAt: record.scheduledAt,
    notes: record.notes,
    createdAt: deps.clock.nowIso(),
  });
}

export async function createScheduleItem(
  deps: RenderApiDependencies,
  store: StoreConfig,
  raw: unknown,
): Promise<CreatedScheduleItem> {
  const record = insertScheduleItem(deps, raw);
  const { crossPost } = await brandSocialOf(deps, store, record.brand);
  const pair = crossPostPair(deps, record, crossPost);
  return {
    ...toScheduleItemView(deps, record, crossPost),
    crossPosted: pair === null ? null : toScheduleItemView(deps, pair, crossPost),
  };
}

function insertScheduleItem(
  deps: RenderApiDependencies,
  raw: unknown,
): SocialScheduleRecord {
  const input = parseWith(NewScheduleItemSchema, raw);
  const piece =
    input.pieceId === undefined
      ? null
      : toPieceView(deps, requirePiece(deps, input.pieceId));
  const ownBrand = piece?.brand ?? (input.video === undefined ? null : videoBrand(deps, input.video.slug));
  if (ownBrand !== null && input.brand !== undefined && input.brand !== ownBrand) {
    throw scheduleInvalid(`${piece === null ? `video ${input.video?.slug ?? ''}` : `piece ${piece.id}`} belongs to ${ownBrand}`, input.brand);
  }
  const brand = ownBrand ?? input.brand;
  if (brand === undefined) {
    throw scheduleInvalid('a video schedule item needs its brand');
  }
  if (
    piece !== null &&
    input.brand !== undefined &&
    input.brand !== piece.brand
  ) {
    throw scheduleInvalid(
      `piece ${piece.id} belongs to ${piece.brand}`,
      input.brand,
    );
  }
  if (
    input.video !== undefined &&
    !deps.localStore.projects.exists(input.video.slug)
  ) {
    throw new PipelineStageError({
      code: 'PROJECT_NOT_FOUND',
      stage: null,
      resource: input.video.slug,
    });
  }
  const network = piece?.format.network ?? (input.video?.network as SocialNetwork);
  const placement = input.video?.placement;
  if (placement !== undefined && !PLACEMENT_RULES.some((rule) => rule.network === network && rule.placement === placement)) {
    throw scheduleInvalid(`${network} does not take a video as ${placement}`, placement);
  }
  const duplicated =
    piece !== null &&
    deps.localStore.socialSchedule
      .listForPiece(piece.id)
      .some((item) => item.status !== 'cancelled');
  if (duplicated) {
    throw scheduleInvalid(
      `piece ${piece.id} is already in the schedule; move that item instead`,
      piece.id,
    );
  }
  return deps.localStore.socialSchedule.insert({
    id: deps.randomId(),
    brand,
    network,
    connectionId: resolveConnectionId(deps, brand, network, input.connectionId),
    pieceId: piece?.id ?? null,
    videoSlug: input.video?.slug ?? null,
    videoFile: input.video?.file ?? null,
    videoPlacement: input.video?.placement ?? null,
    scheduledAt: new Date(input.scheduledAt).toISOString(),
    notes: input.notes,
    createdAt: deps.clock.nowIso(),
  });
}

export function updateScheduleItem(
  deps: RenderApiDependencies,
  id: string,
  raw: unknown,
): ScheduleItemView {
  requireScheduleItem(deps, id);
  const patch = parseWith(ScheduleItemPatchSchema, raw);
  const now = deps.clock.nowIso();
  deps.localStore.socialSchedule.update(id, {
    ...(patch.scheduledAt === undefined
      ? {}
      : { scheduledAt: new Date(patch.scheduledAt).toISOString() }),
    ...(patch.notes === undefined ? {} : { notes: patch.notes }),
    ...(patch.externalUrl === undefined
      ? {}
      : { externalUrl: patch.externalUrl }),
    ...(patch.status === undefined ? {} : { status: patch.status }),
    ...(patch.status === 'published' ? { publishedAt: now } : {}),
    ...(patch.status === 'planned'
      ? { handedOffHash: null, handedOffAt: null }
      : {}),
    updatedAt: now,
  });
  return toScheduleItemView(deps, requireScheduleItem(deps, id));
}

export function deleteScheduleItem(
  deps: RenderApiDependencies,
  id: string,
): void {
  const item = requireScheduleItem(deps, id);
  if (item.status === 'scheduled') {
    throw scheduleInvalid(
      'The item is already scheduled in the network; cancel it there and mark it cancelled first.',
      id,
    );
  }
  deps.localStore.socialSchedule.remove(id);
}

function requireReady(view: ScheduleItemView): void {
  if (!view.ready) {
    throw new PipelineStageError({
      code: 'SOCIAL_PIECE_NOT_APPROVED',
      stage: null,
      resource: view.pieceId ?? view.id,
      hint: 'Only an approved piece whose render matches the approved version can be scheduled in the network.',
    });
  }
}

function localDateTime(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SOCIAL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const value = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')} ${value('hour')}:${value('minute')}`;
}

export function buenosAiresDay(iso: string): string {
  return localDateTime(iso).slice(0, 10);
}

export function scheduleHandoff(
  deps: RenderApiDependencies,
  store: StoreConfig,
  id: string,
): SocialHandoff {
  const item = requireScheduleItem(deps, id);
  const view = toScheduleItemView(deps, item);
  requireReady(view);
  const connection = requireConnection(deps, item.connectionId);
  const piece = pieceOf(deps, item);
  const files =
    piece === null
      ? [join(store.mediaRoot, item.videoSlug ?? '', item.videoFile ?? '')]
      : piece.files
          .filter(
            (file) => piece.format.output !== 'pdf' || file.endsWith('.pdf'),
          )
          .map((file) => join(store.mediaRoot, file));
  return {
    item: view,
    method: connection.method,
    openUrl: connectionOpenUrl(connection),
    account: connection.account,
    handle: connection.handle,
    scheduledLocal: localDateTime(item.scheduledAt),
    timeZone: SOCIAL_TIME_ZONE,
    postType: piece?.format.id ?? item.videoPlacement ?? 'video',
    caption: piece?.composedCaption ?? item.notes ?? '',
    firstComment: piece?.content.firstComment ?? null,
    altText: piece?.content.altText ?? null,
    documentTitle: piece?.content.documentTitle ?? piece?.title ?? null,
    files,
  };
}

export function confirmScheduled(
  deps: RenderApiDependencies,
  id: string,
  raw: unknown,
): ScheduleItemView {
  const item = requireScheduleItem(deps, id);
  const { externalUrl } = parseWith(ConfirmScheduledSchema, raw);
  requireReady(toScheduleItemView(deps, item));
  const now = deps.clock.nowIso();
  deps.localStore.socialSchedule.update(id, {
    status: 'scheduled',
    handedOffHash: syncHash(deps, item, pieceOf(deps, item)),
    handedOffAt: now,
    ...(externalUrl === null ? {} : { externalUrl }),
    updatedAt: now,
  });
  return toScheduleItemView(deps, requireScheduleItem(deps, id));
}

function inRange(
  iso: string | null,
  from: string | undefined,
  to: string | undefined,
): iso is string {
  return (
    iso !== null &&
    (from === undefined || iso >= from) &&
    (to === undefined || iso < to)
  );
}

export function youtubeEntries(
  deps: RenderApiDependencies,
  brand: string | undefined,
  from: string | undefined,
  to: string | undefined,
): YoutubeCalendarEntry[] {
  const projects = deps.localStore.projects
    .list()
    .filter(
      (project) =>
        project.brand !== null &&
        (brand === undefined || project.brand === brand),
    );
  const brandOf = new Map(
    projects.map((project) => [project.slug, project.brand as string]),
  );
  const published = projects.flatMap((project) =>
    deps.localStore.publications
      .listByProject(project.slug)
      .filter((publication) => publication.platform === 'youtube')
      .flatMap((publication): YoutubeCalendarEntry[] => {
        const at = publication.publishAt ?? publication.publishedAt;
        return inRange(at, from, to)
          ? [
              {
                kind: 'youtube',
                id: publication.id,
                brand: brandOf.get(project.slug) ?? '',
                slug: project.slug,
                title: publication.title,
                scheduledAt: at,
                status: publication.status,
                url: publication.url,
                file: publication.file,
              },
            ]
          : [];
      }),
  );
  const queued = deps.localStore.publishQueue
    .list()
    .filter(
      (entry) =>
        brandOf.has(entry.slug) &&
        (entry.status === 'queued' || entry.status === 'publishing'),
    )
    .flatMap((entry): YoutubeCalendarEntry[] =>
      inRange(entry.metadata.publishAt ?? null, from, to)
        ? [
            {
              kind: 'youtube',
              id: entry.id,
              brand: brandOf.get(entry.slug) ?? '',
              slug: entry.slug,
              title: entry.metadata.title,
              scheduledAt: entry.metadata.publishAt as string,
              status: `queue-${entry.status}`,
              url: null,
              file: entry.file,
            },
          ]
        : [],
    );
  return [...published, ...queued];
}

async function crossPostByBrand(
  deps: RenderApiDependencies,
  store: StoreConfig,
  brands: readonly string[],
): Promise<ReadonlyMap<string, readonly BrandCrossPost[]>> {
  const unique = [...new Set(brands)];
  return new Map(await Promise.all(unique.map(async (brand) => [brand, (await brandSocialOf(deps, store, brand)).crossPost] as const)));
}

export async function socialCalendar(
  deps: RenderApiDependencies,
  store: StoreConfig,
  raw: unknown,
): Promise<{ readonly entries: readonly CalendarEntry[] }> {
  const query = parseWith(CalendarQuerySchema, raw);
  const from =
    query.from === undefined ? undefined : new Date(query.from).toISOString();
  const to =
    query.to === undefined ? undefined : new Date(query.to).toISOString();
  const items = deps.localStore.socialSchedule.list({
    ...(query.brand === undefined ? {} : { brand: query.brand }),
    ...(from === undefined ? {} : { from }),
    ...(to === undefined ? {} : { to }),
  });
  const crossPost = await crossPostByBrand(deps, store, items.map((item) => item.brand));
  const social = items.map((item) => toScheduleItemView(deps, item, crossPost.get(item.brand) ?? []));
  const entries: CalendarEntry[] = [
    ...social,
    ...youtubeEntries(deps, query.brand, from, to),
  ].sort((left, right) => left.scheduledAt.localeCompare(right.scheduledAt));
  return { entries };
}

import { SOCIAL_BRIEF_CASTS, SOCIAL_BRIEF_FORMATS, SOCIAL_BRIEF_STAGES } from '@video-maker/local-store';
import type { SocialBriefFields, SocialBriefRecord, SocialScheduleRecord } from '@video-maker/local-store';
import { z } from 'zod';

import { locateBrand } from '../brands/brand-library';
import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { hasPublishableFile } from './publishable-videos';
import type { SampleClassifierFor } from './publishable-videos';
import { parseWith } from './social-connections-service';

export const BRIEF_NETWORKS = ['instagram', 'facebook', 'linkedin', 'youtube'] as const;

export const SOCIAL_BRIEF_STATUSES = ['idea', 'script-ready', 'in-production', 'approved', 'scheduled', 'published'] as const;

export type SocialBriefStatus = (typeof SOCIAL_BRIEF_STATUSES)[number];

export const BRIEF_OWNER = 'Esteban';
const NOBODY = '—';

const IsoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u, 'a day as YYYY-MM-DD');

function nullableText(max: number) {
  return z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => (value === '' ? null : value));
}

const TextList = (max: number, items: number) => z.array(z.string().trim().min(1).max(max)).max(items);

const AttachmentSchema = z.strictObject({
  name: z.string().trim().min(1).max(200),
  url: z.string().trim().min(1).max(2000),
  type: z.string().trim().max(60).nullable().default(null),
  poster: z.string().trim().max(2000).nullable().default(null),
});

const BRIEF_FIELDS = {
  externalId: z.string().trim().min(1).max(80).nullable(),
  brand: z.string().trim().min(1),
  title: z.string().trim().min(1).max(200),
  format: z.enum(SOCIAL_BRIEF_FORMATS),
  networks: z
    .array(z.enum(BRIEF_NETWORKS))
    .min(1)
    .transform((networks) => [...new Set(networks)]),
  audience: nullableText(500),
  pain: nullableText(1000),
  hook: nullableText(500),
  scenes: TextList(1000, 40),
  cta: nullableText(500),
  caption: nullableText(5000),
  abTitles: TextList(200, 10),
  aiRequest: nullableText(5000),
  attachments: z.array(AttachmentSchema).max(30),
  author: nullableText(80),
  desiredDate: IsoDay.nullable(),
  stage: z.enum(SOCIAL_BRIEF_STAGES),
  cast: z.enum(SOCIAL_BRIEF_CASTS).nullable(),
  pieceId: z.string().trim().min(1).nullable(),
  videoSlug: z.string().trim().min(1).nullable(),
  notes: nullableText(2000),
};

export const BriefPatchSchema = z.strictObject(BRIEF_FIELDS).partial();

export const NewBriefSchema = BriefPatchSchema.extend({
  brand: BRIEF_FIELDS.brand,
  title: BRIEF_FIELDS.title,
  format: BRIEF_FIELDS.format,
  networks: BRIEF_FIELDS.networks,
});

export const BriefListQuerySchema = z.strictObject({
  brand: z.string().trim().min(1).optional(),
  unscheduled: z.enum(['1', 'true']).optional(),
});

const BRIEF_DEFAULTS: Omit<SocialBriefFields, 'brand' | 'title' | 'format' | 'networks'> = {
  externalId: null,
  audience: null,
  pain: null,
  hook: null,
  scenes: [],
  cta: null,
  caption: null,
  abTitles: [],
  aiRequest: null,
  attachments: [],
  author: null,
  desiredDate: null,
  stage: 'idea',
  cast: null,
  pieceId: null,
  videoSlug: null,
  notes: null,
};

export interface SocialBriefView extends SocialBriefRecord {
  readonly status: SocialBriefStatus;
  readonly turn: string;
  readonly scheduledAt: string | null;
  readonly publishedUrl: string | null;
  readonly linkedTitle: string | null;
}

export interface BriefViewContext {
  readonly schedule: readonly SocialScheduleRecord[];
  readonly now: string;
  readonly videoIsPublishable: (slug: string) => Promise<boolean>;
}

function definedFields(patch: Readonly<Record<string, unknown>>): Partial<SocialBriefFields> {
  return Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined)) as Partial<SocialBriefFields>;
}

function briefInvalid(hint: string, resource: string | null = null): PipelineStageError {
  return new PipelineStageError({ code: 'SOCIAL_BRIEF_INVALID', stage: null, resource, hint });
}

export function requireBrief(deps: RenderApiDependencies, id: string): SocialBriefRecord {
  const brief = deps.localStore.socialBriefs.get(id);
  if (brief === null) {
    throw new PipelineStageError({ code: 'SOCIAL_BRIEF_NOT_FOUND', stage: null, resource: id });
  }
  return brief;
}

export function briefViewContext(
  deps: RenderApiDependencies,
  store: StoreConfig,
  sampleClassifierFor: SampleClassifierFor,
): BriefViewContext {
  return {
    schedule: deps.localStore.socialSchedule.list(),
    now: deps.clock.nowIso(),
    videoIsPublishable: (slug) => hasPublishableFile(deps, store, slug, sampleClassifierFor(slug)),
  };
}

export function linkedScheduleItems(brief: SocialBriefRecord, schedule: readonly SocialScheduleRecord[]): readonly SocialScheduleRecord[] {
  return schedule.filter(
    (item) =>
      item.status !== 'cancelled' &&
      ((brief.pieceId !== null && item.pieceId === brief.pieceId) || (brief.videoSlug !== null && item.videoSlug === brief.videoSlug)),
  );
}

async function isApproved(deps: RenderApiDependencies, brief: SocialBriefRecord, context: BriefViewContext): Promise<boolean> {
  if (brief.pieceId !== null && deps.localStore.socialPieces.get(brief.pieceId)?.status === 'approved') {
    return true;
  }
  return brief.videoSlug !== null && (await context.videoIsPublishable(brief.videoSlug));
}

export async function briefStatus(
  deps: RenderApiDependencies,
  brief: SocialBriefRecord,
  items: readonly SocialScheduleRecord[],
  context: BriefViewContext,
): Promise<SocialBriefStatus> {
  if (items.some((item) => item.status === 'published')) {
    return 'published';
  }
  if (items.some((item) => item.status === 'scheduled')) {
    return 'scheduled';
  }
  if (await isApproved(deps, brief, context)) {
    return 'approved';
  }
  return brief.pieceId !== null || brief.videoSlug !== null ? 'in-production' : brief.stage;
}

export function briefTurn(status: SocialBriefStatus, author: string | null): string {
  if (status === 'idea') {
    return author ?? NOBODY;
  }
  return status === 'published' ? NOBODY : BRIEF_OWNER;
}

function nearestScheduledAt(items: readonly SocialScheduleRecord[], now: string): string | null {
  const times = items.map((item) => item.scheduledAt).sort();
  return times.find((time) => time >= now) ?? times.at(-1) ?? null;
}

function linkedTitle(deps: RenderApiDependencies, brief: SocialBriefRecord): string | null {
  if (brief.pieceId !== null) {
    return deps.localStore.socialPieces.get(brief.pieceId)?.title ?? null;
  }
  if (brief.videoSlug === null) {
    return null;
  }
  const project = deps.localStore.projects.get(brief.videoSlug);
  return project === null ? null : (project.title ?? project.slug);
}

export async function toBriefView(deps: RenderApiDependencies, brief: SocialBriefRecord, context: BriefViewContext): Promise<SocialBriefView> {
  const items = linkedScheduleItems(brief, context.schedule);
  const status = await briefStatus(deps, brief, items, context);
  return {
    ...brief,
    status,
    turn: briefTurn(status, brief.author),
    scheduledAt: nearestScheduledAt(items, context.now),
    publishedUrl: items.find((item) => item.status === 'published' && item.externalUrl !== null)?.externalUrl ?? null,
    linkedTitle: linkedTitle(deps, brief),
  };
}

export async function listSocialBriefs(
  deps: RenderApiDependencies,
  context: BriefViewContext,
  raw: unknown,
): Promise<readonly SocialBriefView[]> {
  const query = parseWith(BriefListQuerySchema, raw);
  const views = await Promise.all(deps.localStore.socialBriefs.list(query.brand).map((brief) => toBriefView(deps, brief, context)));
  return query.unscheduled === undefined ? views : views.filter((view) => view.scheduledAt === null && view.status !== 'published');
}

async function assertBriefLinks(deps: RenderApiDependencies, store: StoreConfig, fields: SocialBriefFields): Promise<void> {
  await locateBrand(deps, store, fields.brand);
  if (fields.pieceId !== null) {
    const piece = deps.localStore.socialPieces.get(fields.pieceId);
    if (piece === null || piece.brand !== fields.brand) {
      throw briefInvalid(`piece ${fields.pieceId} does not exist in ${fields.brand}`, fields.pieceId);
    }
  }
  if (fields.videoSlug !== null && !deps.localStore.projects.exists(fields.videoSlug)) {
    throw briefInvalid(`video ${fields.videoSlug} does not exist`, fields.videoSlug);
  }
}

function assertExternalIdFree(deps: RenderApiDependencies, externalId: string | null, ownId: string | null): void {
  const owner = externalId === null ? null : deps.localStore.socialBriefs.getByExternalId(externalId);
  if (owner !== null && owner.id !== ownId) {
    throw briefInvalid(`external id ${externalId ?? ''} already belongs to ${owner.id}`, externalId);
  }
}

function newBriefId(deps: RenderApiDependencies): string {
  return `brief_${deps.randomId()}`;
}

export function insertBrief(deps: RenderApiDependencies, fields: SocialBriefFields): SocialBriefRecord {
  return deps.localStore.socialBriefs.insert({ ...fields, id: newBriefId(deps), createdAt: deps.clock.nowIso() });
}

export async function createSocialBrief(
  deps: RenderApiDependencies,
  store: StoreConfig,
  context: BriefViewContext,
  raw: unknown,
): Promise<SocialBriefView> {
  const fields = { ...BRIEF_DEFAULTS, ...definedFields(parseWith(NewBriefSchema, raw)) } as SocialBriefFields;
  await assertBriefLinks(deps, store, fields);
  assertExternalIdFree(deps, fields.externalId, null);
  return toBriefView(deps, insertBrief(deps, fields), context);
}

export async function getSocialBrief(deps: RenderApiDependencies, context: BriefViewContext, id: string): Promise<SocialBriefView> {
  return toBriefView(deps, requireBrief(deps, id), context);
}

export async function patchSocialBrief(
  deps: RenderApiDependencies,
  store: StoreConfig,
  context: BriefViewContext,
  id: string,
  raw: unknown,
): Promise<SocialBriefView> {
  const current = requireBrief(deps, id);
  const patch = definedFields(parseWith(BriefPatchSchema, raw));
  await assertBriefLinks(deps, store, { ...current, ...patch });
  assertExternalIdFree(deps, patch.externalId ?? null, id);
  deps.localStore.socialBriefs.update(id, { ...patch, updatedAt: deps.clock.nowIso() });
  return toBriefView(deps, requireBrief(deps, id), context);
}

export function deleteSocialBrief(deps: RenderApiDependencies, id: string): void {
  requireBrief(deps, id);
  deps.localStore.socialBriefs.remove(id);
}

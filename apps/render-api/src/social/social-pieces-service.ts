import type { SocialPieceRecord } from '@video-maker/local-store';
import { z } from 'zod';

import { brandSocialOf, locateBrand } from '../brands/brand-library';
import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { toIdentifier } from '../store/organization';
import { loadSocialBrandStyle } from './social-brand-style';
import { parseWith } from './social-connections-service';
import { requireSocialFormat } from './social-formats';
import type { SocialFormat } from './social-formats';
import { assertFitsFormat, composeCaption, contentWarnings, formatProblems, neverPhraseWarnings, parseSocialPieceContent } from './social-piece-content';
import type { SocialPieceContent } from './social-piece-content';
import { assertSocialImagesExist } from './social-images';
import { renderSocialPiece, socialPieceDirectory } from './social-piece-renderer';

export const NewPieceSchema = z.strictObject({
  brand: z.string().trim().min(1),
  format: z.string().trim().min(1),
  title: z.string().trim().min(1).max(120),
  content: z.unknown(),
});

const SlideChange = z.record(z.string(), z.unknown());

export const PiecePatchSchema = z.strictObject({
  title: z.string().trim().min(1).max(120).optional(),
  caption: z.string().optional(),
  hashtags: z.array(z.string()).optional(),
  firstComment: z.string().nullable().optional(),
  altText: z.string().nullable().optional(),
  documentTitle: z.string().nullable().optional(),
  slides: z.array(z.unknown()).optional(),
  slideChanges: z.array(z.strictObject({ index: z.number().int().min(1), changes: SlideChange })).optional(),
  insertSlides: z.array(z.strictObject({ at: z.number().int().min(1), slide: z.unknown() })).optional(),
  removeSlides: z.array(z.number().int().min(1)).optional(),
});

export const ApprovalSchema = z.strictObject({ userConfirmation: z.string().trim().min(1).max(500) });

type PiecePatch = z.infer<typeof PiecePatchSchema>;

export interface PieceScheduleSummary {
  readonly id: string;
  readonly scheduledAt: string;
  readonly status: string;
  readonly connectionId: string;
}

function pieceSchedule(deps: RenderApiDependencies, pieceId: string): PieceScheduleSummary | null {
  const item = deps.localStore.socialSchedule.listForPiece(pieceId).find((record) => record.status !== 'cancelled');
  return item === undefined ? null : { id: item.id, scheduledAt: item.scheduledAt, status: item.status, connectionId: item.connectionId };
}

export interface SocialPieceView {
  readonly id: string;
  readonly brand: string;
  readonly format: SocialFormat;
  readonly title: string;
  readonly status: SocialPieceRecord['status'];
  readonly content: SocialPieceContent;
  readonly composedCaption: string;
  readonly contentHash: string;
  readonly renderUpToDate: boolean;
  readonly files: readonly string[];
  readonly warnings: readonly string[];
  readonly approval: SocialPieceRecord['approval'];
  readonly schedule: PieceScheduleSummary | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

const PHOTO_TEXT_FIELDS = ['eyebrow', 'title', 'body'] as const;

function withoutEmptyPhotoText(slide: SocialPieceContent['slides'][number]): unknown {
  if (slide.kind !== 'image') {
    return slide;
  }
  return Object.fromEntries(Object.entries(slide).filter(([key, value]) => !(PHOTO_TEXT_FIELDS as readonly string[]).includes(key) || value !== null));
}

export function pieceContentHash(deps: RenderApiDependencies, format: string, content: SocialPieceContent): string {
  return deps.hashText(JSON.stringify({ format, content: { ...content, slides: content.slides.map(withoutEmptyPhotoText) } }));
}

export function requirePiece(deps: RenderApiDependencies, id: string): SocialPieceRecord {
  const piece = deps.localStore.socialPieces.get(id);
  if (piece === null) {
    throw new PipelineStageError({ code: 'SOCIAL_PIECE_NOT_FOUND', stage: null, resource: id });
  }
  return piece;
}

export function toPieceView(deps: RenderApiDependencies, piece: SocialPieceRecord): SocialPieceView {
  const format = requireSocialFormat(piece.format);
  const content = parseSocialPieceContent(piece.content);
  const contentHash = pieceContentHash(deps, piece.format, content);
  const renderUpToDate = piece.render?.contentHash === contentHash;
  return {
    id: piece.id,
    brand: piece.brand,
    format,
    title: piece.title,
    status: piece.status,
    content,
    composedCaption: composeCaption(content),
    contentHash,
    renderUpToDate,
    files: renderUpToDate ? (piece.render?.files ?? []) : [],
    warnings: [...formatProblems(content, format), ...contentWarnings(content)],
    approval: piece.approval,
    schedule: pieceSchedule(deps, piece.id),
    createdAt: piece.createdAt,
    updatedAt: piece.updatedAt,
  };
}

export function isApprovedAndCurrent(view: SocialPieceView): boolean {
  return view.status === 'approved' && view.renderUpToDate && view.approval?.contentHash === view.contentHash;
}

export async function withBrandWarnings(deps: RenderApiDependencies, store: StoreConfig, view: SocialPieceView): Promise<SocialPieceView> {
  const { rules } = await brandSocialOf(deps, store, view.brand);
  return { ...view, warnings: [...view.warnings, ...neverPhraseWarnings(view.content, rules.never)] };
}

export async function listSocialPieces(deps: RenderApiDependencies, store: StoreConfig, brand: string | undefined): Promise<readonly SocialPieceView[]> {
  const views = deps.localStore.socialPieces.list(brand).map((piece) => toPieceView(deps, piece));
  const brands = [...new Set(views.map((view) => view.brand))];
  const neverByBrand = new Map(await Promise.all(brands.map(async (id) => [id, (await brandSocialOf(deps, store, id)).rules.never] as const)));
  return views.map((view) => ({ ...view, warnings: [...view.warnings, ...neverPhraseWarnings(view.content, neverByBrand.get(view.brand) ?? [])] }));
}

export async function getSocialPiece(deps: RenderApiDependencies, store: StoreConfig, id: string): Promise<SocialPieceView> {
  return withBrandWarnings(deps, store, toPieceView(deps, requirePiece(deps, id)));
}

function uniquePieceId(deps: RenderApiDependencies, title: string): string {
  const base = `${deps.clock.nowIso().slice(0, 10)}-${toIdentifier(title).slice(0, 48) || 'pieza'}`;
  let candidate = base;
  for (let suffix = 2; deps.localStore.socialPieces.get(candidate) !== null; suffix += 1) {
    candidate = `${base}-${String(suffix)}`;
  }
  return candidate;
}

export async function createSocialPiece(deps: RenderApiDependencies, store: StoreConfig, raw: unknown): Promise<SocialPieceView> {
  const input = parseWith(NewPieceSchema, raw);
  await locateBrand(deps, store, input.brand);
  const format = requireSocialFormat(input.format);
  const content = parseSocialPieceContent(input.content);
  assertFitsFormat(content, format);
  const record = deps.localStore.socialPieces.insert({
    id: uniquePieceId(deps, input.title),
    brand: input.brand,
    format: format.id,
    title: input.title,
    content,
    createdAt: deps.clock.nowIso(),
  });
  return withBrandWarnings(deps, store, toPieceView(deps, record));
}

function slideAt(slides: readonly unknown[], index: number): Record<string, unknown> {
  const slide = slides[index - 1];
  if (typeof slide !== 'object' || slide === null) {
    throw new PipelineStageError({ code: 'SOCIAL_PIECE_INVALID', stage: null, resource: `slide ${String(index)}`, hint: `the piece has ${String(slides.length)} slides` });
  }
  return slide as Record<string, unknown>;
}

function patchedSlides(current: readonly unknown[], patch: PiecePatch): unknown[] {
  let slides: unknown[] = [...(patch.slides ?? current)];
  for (const { index, changes } of patch.slideChanges ?? []) {
    slides[index - 1] = { ...slideAt(slides, index), ...changes };
  }
  const removals = new Set(patch.removeSlides ?? []);
  for (const index of removals) {
    slideAt(slides, index);
  }
  slides = slides.filter((_, position) => !removals.has(position + 1));
  for (const { at, slide } of [...(patch.insertSlides ?? [])].sort((left, right) => left.at - right.at)) {
    slides.splice(Math.min(at - 1, slides.length), 0, slide);
  }
  return slides;
}

function patchedContent(content: SocialPieceContent, patch: PiecePatch): unknown {
  return {
    ...content,
    slides: patchedSlides(content.slides, patch),
    ...(patch.caption === undefined ? {} : { caption: patch.caption }),
    ...(patch.hashtags === undefined ? {} : { hashtags: patch.hashtags }),
    ...(patch.firstComment === undefined ? {} : { firstComment: patch.firstComment }),
    ...(patch.altText === undefined ? {} : { altText: patch.altText }),
    ...(patch.documentTitle === undefined ? {} : { documentTitle: patch.documentTitle }),
  };
}

function sameRenderedContent(current: SocialPieceContent, next: SocialPieceContent): boolean {
  return JSON.stringify([current.slides, current.documentTitle]) === JSON.stringify([next.slides, next.documentTitle]);
}

export function patchSocialPiece(deps: RenderApiDependencies, id: string, raw: unknown): SocialPieceView {
  const piece = requirePiece(deps, id);
  const patch = parseWith(PiecePatchSchema, raw);
  const format = requireSocialFormat(piece.format);
  const current = parseSocialPieceContent(piece.content);
  const content = parseSocialPieceContent(patchedContent(current, patch));
  assertFitsFormat(content, format);
  const currentHash = pieceContentHash(deps, piece.format, current);
  const nextHash = pieceContentHash(deps, piece.format, content);
  const changed = nextHash !== currentHash;
  const keepsRender = changed && piece.render?.contentHash === currentHash && sameRenderedContent(current, content);
  deps.localStore.socialPieces.update(id, {
    ...(patch.title === undefined ? {} : { title: patch.title }),
    content,
    ...(changed ? { status: keepsRender ? ('in-review' as const) : ('draft' as const), approval: null } : {}),
    ...(keepsRender && piece.render !== null ? { render: { ...piece.render, contentHash: nextHash } } : {}),
    updatedAt: deps.clock.nowIso(),
  });
  return toPieceView(deps, requirePiece(deps, id));
}

export async function renderSocialPieceById(deps: RenderApiDependencies, store: StoreConfig, id: string): Promise<SocialPieceView> {
  const view = toPieceView(deps, requirePiece(deps, id));
  assertFitsFormat(view.content, view.format);
  await assertSocialImagesExist(deps, store, view.content);
  const style = await loadSocialBrandStyle(deps, store, view.brand);
  const files = await renderSocialPiece(deps, store, {
    mediaRoot: store.mediaRoot,
    pieceId: id,
    contentHash: view.contentHash,
    format: view.format,
    content: view.content,
    style,
  });
  const keepsApproval = view.approval?.contentHash === view.contentHash;
  deps.localStore.socialPieces.update(id, {
    render: { files, contentHash: view.contentHash, renderedAt: deps.clock.nowIso() },
    status: keepsApproval ? 'approved' : 'in-review',
    updatedAt: deps.clock.nowIso(),
  });
  return getSocialPiece(deps, store, id);
}

export function approveSocialPiece(deps: RenderApiDependencies, id: string, raw: unknown): SocialPieceView {
  const { userConfirmation } = parseWith(ApprovalSchema, raw);
  const view = toPieceView(deps, requirePiece(deps, id));
  if (!view.renderUpToDate) {
    throw new PipelineStageError({ code: 'SOCIAL_PIECE_NOT_RENDERED', stage: null, resource: id, hint: 'Render the piece and show it before approving it.' });
  }
  const now = deps.clock.nowIso();
  deps.localStore.socialPieces.update(id, {
    status: 'approved',
    approval: { contentHash: view.contentHash, userConfirmation, approvedAt: now },
    updatedAt: now,
  });
  return toPieceView(deps, requirePiece(deps, id));
}

export async function deleteSocialPiece(deps: RenderApiDependencies, store: StoreConfig, id: string): Promise<void> {
  requirePiece(deps, id);
  const scheduled = deps.localStore.socialSchedule.listForPiece(id).filter((item) => item.status === 'scheduled');
  if (scheduled.length > 0) {
    throw new PipelineStageError({
      code: 'SOCIAL_SCHEDULE_INVALID',
      stage: null,
      resource: id,
      hint: 'The piece is already scheduled in the network; cancel it there and mark the schedule item cancelled first.',
    });
  }
  deps.localStore.socialPieces.remove(id);
  await deps.storage.removeDirectory(socialPieceDirectory(store, id));
}

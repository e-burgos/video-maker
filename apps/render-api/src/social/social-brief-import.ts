import type { SocialBriefAttachment, SocialBriefCast, SocialBriefFields, SocialBriefFormat, SocialNetwork } from '@video-maker/local-store';
import { z } from 'zod';

import { listBrands } from '../brands/brand-library';
import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { insertBrief, requireBrief, toBriefView } from './social-briefs-service';
import type { BriefViewContext, SocialBriefView } from './social-briefs-service';
import { parseWith } from './social-connections-service';
import { foldedText } from './social-piece-content';

export type ImportedBriefFields = Omit<SocialBriefFields, 'pieceId' | 'videoSlug'>;

export interface PlanBrandLabel {
  readonly brand: string;
  readonly planLabel: string;
}

export type PlanRecordOutcome =
  | { readonly kind: 'brief'; readonly externalId: string; readonly fields: ImportedBriefFields }
  | { readonly kind: 'skipped'; readonly id: string; readonly reason: string };

export interface BriefImportResult {
  readonly created: number;
  readonly updated: number;
  readonly skipped: readonly { readonly id: string; readonly reason: string }[];
  readonly briefs: readonly SocialBriefView[];
}

export const BriefImportSchema = z.strictObject({ records: z.array(z.unknown()).max(2000) });

type PlanRecord = Readonly<Record<string, unknown>>;

const FORMAT_BY_LABEL: Readonly<Record<string, SocialBriefFormat>> = {
  reel: 'reel',
  video: 'video',
  carrusel: 'carousel',
  post: 'post',
  historia: 'story',
  short: 'short',
};

const CAST_BY_LABEL: Readonly<Record<string, SocialBriefCast>> = {
  terminado: 'terminado',
  finalista: 'finalista',
  'prueba de concepto': 'prueba-de-concepto',
  descartado: 'descartado',
};

const NETWORK_BY_LABEL: Readonly<Record<string, SocialNetwork>> = {
  ig: 'instagram',
  instagram: 'instagram',
  fb: 'facebook',
  facebook: 'facebook',
  li: 'linkedin',
  in: 'linkedin',
  linkedin: 'linkedin',
  yt: 'youtube',
  youtube: 'youtube',
  shorts: 'youtube',
};

const NETWORK_SEPARATOR = /\s*(?:\+|,|\/|&|\by\b)\s*/u;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/u;

function normalizedLabel(text: string): string {
  return foldedText(text).replace(/\s+/gu, ' ').trim();
}

function textOf(record: PlanRecord, key: string): string | null {
  const value = record[key];
  if (typeof value !== 'string' && typeof value !== 'number') {
    return null;
  }
  const text = String(value).trim();
  return text === '' ? null : text;
}

function linesOf(value: unknown): string[] {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/\r?\n/u) : [];
  return raw.filter((line): line is string => typeof line === 'string').map((line) => line.trim()).filter((line) => line !== '');
}

function planLabelOf(record: PlanRecord): string | null {
  const label = textOf(record, 'ml');
  if (label !== null) {
    return label;
  }
  const brand = textOf(record, 'marca');
  const line = textOf(record, 'linea');
  return brand === null ? null : line === null ? brand : `${brand} · ${line}`;
}

function brandOf(record: PlanRecord, labels: readonly PlanBrandLabel[]): string | null {
  const label = planLabelOf(record);
  if (label === null) {
    return null;
  }
  return labels.find((candidate) => normalizedLabel(candidate.planLabel) === normalizedLabel(label))?.brand ?? null;
}

function networksOf(record: PlanRecord): SocialNetwork[] {
  const labels = Array.isArray(record.redes) ? linesOf(record.redes) : (textOf(record, 'red') ?? '').split(NETWORK_SEPARATOR);
  const networks = labels.map((label) => NETWORK_BY_LABEL[normalizedLabel(label)]).filter((network): network is SocialNetwork => network !== undefined);
  return [...new Set(networks)];
}

function attachmentOf(value: unknown): SocialBriefAttachment | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const entry = value as PlanRecord;
  const url = textOf(entry, 'u');
  return url === null ? null : { name: textOf(entry, 'n') ?? url.split('/').at(-1) ?? url, url, type: textOf(entry, 't'), poster: textOf(entry, 'p') };
}

function attachmentsOf(value: unknown): SocialBriefAttachment[] {
  return Array.isArray(value) ? value.map(attachmentOf).filter((attachment): attachment is SocialBriefAttachment => attachment !== null) : [];
}

function desiredDateOf(record: PlanRecord): string | null {
  const day = textOf(record, 'fecha');
  return day !== null && ISO_DAY.test(day) ? day : null;
}

function castOf(record: PlanRecord): SocialBriefCast | null {
  const label = textOf(record, 'cast');
  return label === null ? null : (CAST_BY_LABEL[normalizedLabel(label)] ?? null);
}

function skipped(id: string, reason: string): PlanRecordOutcome {
  return { kind: 'skipped', id, reason };
}

function recordFields(record: PlanRecord, brand: string, format: SocialBriefFormat, networks: SocialNetwork[], externalId: string, title: string): ImportedBriefFields {
  return {
    externalId,
    brand,
    title,
    format,
    networks,
    audience: textOf(record, 'seg'),
    pain: textOf(record, 'dolor'),
    hook: textOf(record, 'gancho'),
    scenes: linesOf(record.escenas),
    cta: textOf(record, 'cta'),
    caption: textOf(record, 'texto'),
    abTitles: linesOf(record.ab),
    aiRequest: textOf(record, 'ia'),
    attachments: attachmentsOf(record.adj),
    author: textOf(record, 'autor'),
    desiredDate: desiredDateOf(record),
    stage: (textOf(record, 'est') ?? 'Idea') === 'Idea' ? 'idea' : 'script-ready',
    cast: castOf(record),
    notes: textOf(record, 'nota'),
  };
}

export function mapPlanRecord(raw: unknown, labels: readonly PlanBrandLabel[]): PlanRecordOutcome {
  const record = typeof raw === 'object' && raw !== null && !Array.isArray(raw) ? (raw as PlanRecord) : {};
  const externalId = textOf(record, 'id');
  if (externalId === null) {
    return skipped('', 'el registro no tiene id');
  }
  const brand = brandOf(record, labels);
  if (brand === null) {
    return skipped(externalId, `ninguna marca tiene planLabel «${planLabelOf(record) ?? ''}»`);
  }
  const format = FORMAT_BY_LABEL[normalizedLabel(textOf(record, 'fmt') ?? '')];
  if (format === undefined) {
    return skipped(externalId, `formato desconocido «${textOf(record, 'fmt') ?? ''}»`);
  }
  const networks = networksOf(record);
  if (networks.length === 0) {
    return skipped(externalId, 'sin redes reconocibles');
  }
  const title = textOf(record, 'tit');
  if (title === null) {
    return skipped(externalId, 'sin título');
  }
  return { kind: 'brief', externalId, fields: recordFields(record, brand, format, networks, externalId, title) };
}

export async function planBrandLabels(deps: RenderApiDependencies, store: StoreConfig): Promise<readonly PlanBrandLabel[]> {
  return (await listBrands(deps, store)).flatMap((brand) => (brand.social.planLabel === null ? [] : [{ brand: brand.id, planLabel: brand.social.planLabel }]));
}

function upsertBrief(deps: RenderApiDependencies, outcome: Extract<PlanRecordOutcome, { kind: 'brief' }>): { readonly id: string; readonly created: boolean } {
  const existing = deps.localStore.socialBriefs.getByExternalId(outcome.externalId);
  if (existing === null) {
    return { id: insertBrief(deps, { ...outcome.fields, pieceId: null, videoSlug: null }).id, created: true };
  }
  deps.localStore.socialBriefs.update(existing.id, { ...outcome.fields, updatedAt: deps.clock.nowIso() });
  return { id: existing.id, created: false };
}

export async function importSocialBriefs(
  deps: RenderApiDependencies,
  store: StoreConfig,
  context: BriefViewContext,
  raw: unknown,
): Promise<BriefImportResult> {
  const { records } = parseWith(BriefImportSchema, raw);
  const labels = await planBrandLabels(deps, store);
  const outcomes = records.map((record) => mapPlanRecord(record, labels));
  const upserts = outcomes.flatMap((outcome) => (outcome.kind === 'brief' ? [upsertBrief(deps, outcome)] : []));
  const ids = [...new Set(upserts.map((upsert) => upsert.id))];
  const briefs = await Promise.all(ids.map((id) => toBriefView(deps, requireBrief(deps, id), context)));
  return {
    created: upserts.filter((upsert) => upsert.created).length,
    updated: upserts.filter((upsert) => !upsert.created).length,
    skipped: outcomes.flatMap((outcome) => (outcome.kind === 'skipped' ? [{ id: outcome.id, reason: outcome.reason }] : [])),
    briefs,
  };
}

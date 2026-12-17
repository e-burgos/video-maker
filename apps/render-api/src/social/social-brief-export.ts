import type { SocialBriefCast } from '@video-maker/local-store';
import { z } from 'zod';

import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { listSocialBriefs } from './social-briefs-service';
import type { BriefViewContext, SocialBriefStatus, SocialBriefView } from './social-briefs-service';
import { parseWith } from './social-connections-service';
import { buenosAiresDay } from './social-schedule-service';

export interface PlanExportRecord {
  readonly id: string;
  readonly est?: string;
  readonly fecha: string;
  readonly vm: string;
  readonly pub: string;
  readonly cast: string;
}

export const BriefExportQuerySchema = z.strictObject({ brand: z.string().trim().min(1).optional() });

const STATUS_LABEL: Readonly<Record<SocialBriefStatus, string>> = {
  idea: 'Idea',
  'script-ready': 'Guion listo',
  'in-production': 'En producción',
  approved: 'Aprobada',
  scheduled: 'Programada',
  published: 'Publicada',
};

const CAST_LABEL: Readonly<Record<SocialBriefCast, string>> = {
  terminado: 'Terminado',
  finalista: 'Finalista',
  'prueba-de-concepto': 'Prueba de concepto',
  descartado: 'Descartado',
};

const STUDIO_EVIDENCED: ReadonlySet<SocialBriefStatus> = new Set(['in-production', 'approved', 'scheduled', 'published']);

export function toPlanExportRecord(view: SocialBriefView & { readonly externalId: string }): PlanExportRecord {
  return {
    id: view.externalId,
    ...(STUDIO_EVIDENCED.has(view.status) ? { est: STATUS_LABEL[view.status] } : {}),
    fecha: view.scheduledAt === null ? (view.desiredDate ?? '') : buenosAiresDay(view.scheduledAt),
    vm: view.linkedTitle === null ? '' : `Video Maker · ${view.linkedTitle}`,
    pub: view.publishedUrl ?? '',
    cast: view.cast === null ? '' : CAST_LABEL[view.cast],
  };
}

function hasExternalId(view: SocialBriefView): view is SocialBriefView & { readonly externalId: string } {
  return view.externalId !== null;
}

export async function exportSocialBriefs(
  deps: RenderApiDependencies,
  context: BriefViewContext,
  raw: unknown,
): Promise<{ readonly records: readonly PlanExportRecord[] }> {
  const query = parseWith(BriefExportQuerySchema, raw);
  const views = await listSocialBriefs(deps, context, query.brand === undefined ? {} : { brand: query.brand });
  return { records: views.filter(hasExternalId).map(toPlanExportRecord) };
}

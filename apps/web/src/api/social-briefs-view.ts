import type { SocialBrief, SocialBriefCast, SocialRhythmRow } from './social-types';

export type BriefGroup = { brand: string; briefs: SocialBrief[] };

export type CastSummary = Record<SocialBriefCast | 'none', number>;

const VIDEO_EXTENSION = /\.(mp4|webm|mov|m4v)(\?|#|$)/iu;

export function isUnscheduledBrief(brief: SocialBrief): boolean {
  return brief.scheduledAt === null && brief.status !== 'published';
}

export function isReelBrief(brief: SocialBrief): boolean {
  return brief.format === 'reel' || brief.format === 'short';
}

export function groupBriefsByBrand(briefs: readonly SocialBrief[]): BriefGroup[] {
  const groups = new Map<string, SocialBrief[]>();
  for (const brief of briefs) {
    groups.set(brief.brand, [...(groups.get(brief.brand) ?? []), brief]);
  }
  return [...groups].map(([brand, grouped]) => ({ brand, briefs: grouped }));
}

export function summarizeCasting(briefs: readonly SocialBrief[]): CastSummary {
  const summary: CastSummary = { terminado: 0, finalista: 0, 'prueba-de-concepto': 0, descartado: 0, none: 0 };
  for (const brief of briefs) {
    summary[brief.cast ?? 'none'] += 1;
  }
  return summary;
}

export function briefVideoUrl(brief: SocialBrief): string | null {
  const video = brief.attachments.find((attachment) => attachment.type?.startsWith('video') === true || VIDEO_EXTENSION.test(attachment.url));
  return video !== undefined && /^https?:\/\//iu.test(video.url) ? video.url : null;
}

export function briefPoster(brief: SocialBrief): string | null {
  const poster = brief.attachments.find((attachment) => attachment.poster !== null)?.poster ?? null;
  return poster !== null && /^https?:\/\//iu.test(poster) ? poster : null;
}

export function rhythmRowsFor(rows: readonly SocialRhythmRow[], allowedBrands: readonly string[], brand: string | null): SocialRhythmRow[] {
  return rows.filter((row) => allowedBrands.includes(row.brand) && (brand === null || row.brand === brand));
}

export function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

export function joinLines(lines: readonly string[]): string {
  return lines.join('\n');
}

export function trimmedOrNull(text: string): string | null {
  const trimmed = text.trim();
  return trimmed === '' ? null : trimmed;
}

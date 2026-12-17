import type { SocialNetwork, SocialScheduleRecord } from '@video-maker/local-store';
import { z } from 'zod';

import { listBrands } from '../brands/brand-library';
import type { BrandSocial } from '../brands/brand-social';
import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { parseWith } from './social-connections-service';
import { buenosAiresDay, youtubeEntries } from './social-schedule-service';
import type { YoutubeCalendarEntry } from './social-schedule-service';

export const RhythmQuerySchema = z.strictObject({
  week: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/u, 'a day as YYYY-MM-DD')
    .optional(),
});

export interface RhythmTarget {
  readonly network: SocialNetwork;
  readonly count: number;
  readonly videos: number | null;
}

export interface RhythmRow {
  readonly brand: string;
  readonly brandName: string;
  readonly network: SocialNetwork;
  readonly target: number;
  readonly count: number;
  readonly videosTarget: number | null;
  readonly videosCount: number;
  readonly met: boolean;
  readonly active: boolean;
}

export interface SocialRhythm {
  readonly weekStart: string;
  readonly weekEnd: string;
  readonly rows: readonly RhythmRow[];
}

interface WeekWindow {
  readonly start: string;
  readonly end: string;
  readonly from: string;
  readonly to: string;
}

const DAY_MS = 86_400_000;
const BUENOS_AIRES_OFFSET = '-03:00';

function shiftedDay(day: string, days: number): string {
  return new Date(Date.parse(`${day}T12:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function mondayOf(day: string): string {
  const weekday = new Date(`${day}T12:00:00.000Z`).getUTCDay();
  return shiftedDay(day, -((weekday + 6) % 7));
}

function midnightIso(day: string): string {
  return new Date(`${day}T00:00:00${BUENOS_AIRES_OFFSET}`).toISOString();
}

export function weekWindow(day: string): WeekWindow {
  const start = mondayOf(day);
  const next = shiftedDay(start, 7);
  return { start, end: shiftedDay(start, 6), from: midnightIso(start), to: midnightIso(next) };
}

export function rhythmTargets(social: BrandSocial): readonly RhythmTarget[] {
  const own = social.weeklyTargets.map(({ network, count, videos }) => ({ network, count, videos }));
  const inherited = social.crossPost.flatMap((rule) => {
    const source = own.find((target) => target.network === rule.from);
    return source === undefined ? [] : [{ network: rule.to, count: source.count, videos: source.videos }];
  });
  return [...own, ...inherited].filter((target, index, all) => all.findIndex((other) => other.network === target.network) === index);
}

function withinWeek(iso: string, week: WeekWindow): boolean {
  return iso >= week.from && iso < week.to;
}

export interface WeeklyCount {
  readonly total: number;
  readonly videos: number;
}

export function weeklyCount(
  brand: string,
  network: SocialNetwork,
  week: WeekWindow,
  schedule: readonly SocialScheduleRecord[],
  youtube: readonly YoutubeCalendarEntry[],
): WeeklyCount {
  const social = schedule.filter((item) => item.brand === brand && item.network === network && item.status !== 'cancelled' && withinWeek(item.scheduledAt, week));
  const plannedSlugs = new Set(social.map((item) => item.videoSlug));
  const published = network === 'youtube' ? youtube.filter((entry) => entry.brand === brand && entry.status !== 'failed' && !plannedSlugs.has(entry.slug)) : [];
  const socialVideos = social.filter((item) => item.videoSlug !== null).length;
  return { total: social.length + published.length, videos: socialVideos + published.length };
}

export function targetMet(target: RhythmTarget, count: WeeklyCount): boolean {
  return count.total >= target.count && (target.videos === null || count.videos >= target.videos);
}

export async function socialRhythm(deps: RenderApiDependencies, store: StoreConfig, raw: unknown): Promise<SocialRhythm> {
  const query = parseWith(RhythmQuerySchema, raw);
  const week = weekWindow(query.week ?? buenosAiresDay(deps.clock.nowIso()));
  const schedule = deps.localStore.socialSchedule.list({ from: week.from, to: week.to });
  const youtube = youtubeEntries(deps, undefined, week.from, week.to);
  const rows = (await listBrands(deps, store)).flatMap((brand) =>
    rhythmTargets(brand.social).map((target) => {
      const count = weeklyCount(brand.id, target.network, week, schedule, youtube);
      return {
        brand: brand.id,
        brandName: brand.name,
        network: target.network,
        target: target.count,
        count: count.total,
        videosTarget: target.videos,
        videosCount: count.videos,
        met: targetMet(target, count),
        active: brand.social.publishFrom === null || week.end >= brand.social.publishFrom,
      };
    }),
  );
  return { weekStart: week.start, weekEnd: week.end, rows };
}

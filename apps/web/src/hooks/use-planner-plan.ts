import { useCallback, useMemo } from 'react';

import { rhythmRowsFor } from '../api/social-briefs-view';
import { useRenderApi } from '../api/render-api-context';
import type { SocialBrief, SocialRhythmRow } from '../api/social-types';
import { useAsyncResource } from './use-async-resource';

export type PlannerPlanScope = {
  brand: string | null;
  allowed: readonly string[];
  week: string;
};

export type PlannerPlan = {
  briefs: SocialBrief[];
  rhythm: SocialRhythmRow[];
  reload: () => void;
};

async function orEmpty<T>(load: () => Promise<T[]>): Promise<T[]> {
  try {
    return await load();
  } catch {
    return [];
  }
}

export function usePlannerPlan({ brand, allowed, week }: PlannerPlanScope): PlannerPlan {
  const client = useRenderApi();
  const loadBriefs = useCallback(
    () => orEmpty(() => client.listSocialBriefs(brand === null ? {} : { brand })),
    [client, brand],
  );
  const loadRhythm = useCallback(
    () => orEmpty(async () => (await client.getSocialRhythm(week)).rows),
    [client, week],
  );
  const briefs = useAsyncResource<SocialBrief[]>(loadBriefs, `planner-briefs-${brand ?? 'all'}`);
  const rhythm = useAsyncResource<SocialRhythmRow[]>(loadRhythm, `planner-rhythm-${week}`);
  const reloadBriefs = briefs.reload;
  const reloadRhythm = rhythm.reload;
  const reload = useCallback(() => {
    reloadBriefs();
    reloadRhythm();
  }, [reloadBriefs, reloadRhythm]);

  return {
    briefs: useMemo(() => (briefs.data ?? []).filter((entry) => allowed.includes(entry.brand)), [briefs.data, allowed]),
    rhythm: useMemo(() => rhythmRowsFor(rhythm.data ?? [], allowed, brand), [rhythm.data, allowed, brand]),
    reload,
  };
}

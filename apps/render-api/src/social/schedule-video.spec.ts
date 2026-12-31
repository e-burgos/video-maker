import type { SocialScheduleRecord } from '@video-maker/local-store';
import { describe, expect, it } from 'vitest';

import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { scheduleVideoOf } from './social-schedule-service';

function depsWithProject(title: string | null): RenderApiDependencies {
  return { localStore: { projects: { get: (slug: string) => (slug === 'reel' ? { slug, title } : null) } } } as unknown as RenderApiDependencies;
}

function item(videoSlug: string | null, videoFile: string | null): SocialScheduleRecord {
  return { videoSlug, videoFile } as SocialScheduleRecord;
}

describe('scheduleVideoOf (FIX-e-burgos-157)', () => {
  it('names the scheduled video with the title of its project and keeps its file', () => {
    expect(scheduleVideoOf(depsWithProject('Reel Cadenas'), item('reel', 'out/video.mp4'))).toEqual({ slug: 'reel', title: 'Reel Cadenas', file: 'out/video.mp4' });
  });

  it('falls back to the slug without a title and has no video for a piece', () => {
    expect(scheduleVideoOf(depsWithProject(null), item('reel', null))).toEqual({ slug: 'reel', title: 'reel', file: null });
    expect(scheduleVideoOf(depsWithProject('x'), item(null, null))).toBeNull();
  });
});

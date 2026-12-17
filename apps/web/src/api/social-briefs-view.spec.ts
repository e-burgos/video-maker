import { describe, expect, it } from 'vitest';

import { socialBrief, socialRhythm } from './__fixtures__/social';
import {
  briefVideoUrl,
  groupBriefsByBrand,
  isReelBrief,
  isUnscheduledBrief,
  rhythmRowsFor,
  splitLines,
  summarizeCasting,
} from './social-briefs-view';

describe('social briefs view', () => {
  it('treats a brief without agenda item that is not published as unscheduled', () => {
    expect(isUnscheduledBrief(socialBrief())).toBe(true);
    expect(isUnscheduledBrief(socialBrief({ scheduledAt: '2026-12-20T15:00:00.000-03:00' }))).toBe(false);
    expect(isUnscheduledBrief(socialBrief({ status: 'published' }))).toBe(false);
  });

  it('keeps reels and shorts only and groups them by brand in order', () => {
    const briefs = [socialBrief({ id: 'a' }), socialBrief({ id: 'b', brand: 'beta', format: 'short' }), socialBrief({ id: 'c', format: 'post' }), socialBrief({ id: 'd' })];

    const groups = groupBriefsByBrand(briefs.filter(isReelBrief));

    expect(groups.map((group) => [group.brand, group.briefs.map((brief) => brief.id)])).toEqual([
      ['acme', ['a', 'd']],
      ['beta', ['b']],
    ]);
  });

  it('counts the casting of each brief and the ones without casting', () => {
    const summary = summarizeCasting([
      socialBrief({ cast: 'terminado' }),
      socialBrief({ cast: 'terminado' }),
      socialBrief({ cast: 'finalista' }),
      socialBrief({ cast: 'prueba-de-concepto' }),
      socialBrief({ cast: 'descartado' }),
      socialBrief({ cast: null }),
    ]);

    expect(summary).toEqual({ terminado: 2, finalista: 1, 'prueba-de-concepto': 1, descartado: 1, none: 1 });
  });

  it('uses the first video attachment only when its url is http or https', () => {
    const video = { name: 'v', url: 'https://cdn.example/v.mp4', type: 'video/mp4', poster: null };
    const local = { name: 'l', url: 'file:///tmp/l.mp4', type: 'video', poster: null };
    const image = { name: 'i', url: 'https://cdn.example/i.png', type: 'image/png', poster: null };

    expect(briefVideoUrl(socialBrief({ attachments: [image, video] }))).toBe(video.url);
    expect(briefVideoUrl(socialBrief({ attachments: [local, video] }))).toBeNull();
    expect(briefVideoUrl(socialBrief({ attachments: [image] }))).toBeNull();
  });

  it('limits the rhythm rows to the brand picked and to the allowed brands', () => {
    const rows = [...socialRhythm().rows, { brand: 'beta', brandName: 'Beta', network: 'instagram' as const, target: 2, count: 0, videosTarget: null, videosCount: 0, met: false, active: true }];

    expect(rhythmRowsFor(rows, ['acme', 'beta'], null)).toHaveLength(4);
    expect(rhythmRowsFor(rows, ['acme', 'beta'], 'beta')).toHaveLength(1);
    expect(rhythmRowsFor(rows, ['acme'], null)).toHaveLength(3);
  });

  it('splits multi-line text into trimmed non-empty lines', () => {
    expect(splitLines(' uno \n\n dos\n')).toEqual(['uno', 'dos']);
  });
});

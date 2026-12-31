import { describe, expect, it } from 'vitest';

import { filterVideosByQuery, matchesVideoQuery } from './video-filter';
import type { ProjectSummary } from './render-api-types';

const LAYOUT = { raw: false, catalog: false, timeline: false, edl: false, out: false };

function video(slug: string, title?: string): ProjectSummary {
  return { slug, layout: LAYOUT, ...(title === undefined ? {} : { title }) };
}

describe('matchesVideoQuery', () => {
  it('matches every video on a blank query', () => {
    expect(matchesVideoQuery(video('a'), '   ')).toBe(true);
  });

  it('matches the slug or the title, ignoring case and accents', () => {
    expect(matchesVideoQuery(video('crear-campana-ads'), 'CAMPAÑA'.replace('Ñ', 'N'))).toBe(true);
    expect(matchesVideoQuery(video('x', 'Campaña de verano'), 'campana')).toBe(true);
    expect(matchesVideoQuery(video('x', 'Campaña de verano'), 'ads')).toBe(false);
  });
});

describe('filterVideosByQuery', () => {
  it('keeps only the matching videos', () => {
    expect(filterVideosByQuery([video('uno'), video('dos')], 'do').map((entry) => entry.slug)).toEqual(['dos']);
  });
});

import { describe, expect, it } from 'vitest';

import { networksOf, placementsForVideo } from './video-placements';

const label = (options: ReturnType<typeof placementsForVideo>) => options.map((option) => `${option.network}:${option.placement}`);

describe('placementsForVideo', () => {
  it('offers a 40 s vertical reel everywhere it fits, except Google Business that takes up to 30 s', () => {
    expect(label(placementsForVideo(1080, 1920, 40))).toEqual([
      'instagram:reel',
      'instagram:story',
      'facebook:reel',
      'facebook:story',
      'facebook:feed',
      'linkedin:feed',
      'youtube:short',
      'whatsapp:status',
    ]);
  });

  it('keeps a horizontal video out of stories and YouTube Shorts', () => {
    expect(label(placementsForVideo(1920, 1080, 120))).toEqual(['instagram:reel', 'facebook:feed', 'linkedin:feed', 'youtube:video']);
  });

  it('takes a short square video to the feeds, Shorts and Google Business', () => {
    expect(label(placementsForVideo(1080, 1080, 20))).toEqual([
      'instagram:reel',
      'facebook:reel',
      'facebook:feed',
      'linkedin:feed',
      'youtube:short',
      'whatsapp:status',
      'google-business:feed',
    ]);
  });

  it('turns a long vertical video into a regular YouTube video and drops the short-only placements', () => {
    expect(label(placementsForVideo(1080, 1920, 240))).toEqual(['instagram:reel', 'facebook:feed', 'linkedin:feed', 'youtube:video']);
  });

  it('lists each network once', () => {
    expect(networksOf(placementsForVideo(1080, 1920, 40))).toEqual(['instagram', 'facebook', 'linkedin', 'youtube', 'whatsapp']);
  });
});

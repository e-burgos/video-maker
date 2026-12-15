import { describe, expect, it } from 'vitest';

import { networksForVideo, videoShape } from './video-networks';

describe('networksForVideo', () => {
  it('offers a short vertical video to every network that takes reels and shorts', () => {
    expect(networksForVideo(1080, 1920, 40)).toEqual(['instagram', 'facebook', 'linkedin', 'youtube']);
  });

  it('keeps a horizontal video away from Instagram', () => {
    expect(networksForVideo(1920, 1080, 90)).toEqual(['facebook', 'linkedin', 'youtube']);
  });

  it('drops YouTube for a vertical video longer than a short and LinkedIn past ten minutes', () => {
    expect(networksForVideo(1080, 1920, 240)).toEqual(['instagram', 'facebook', 'linkedin']);
    expect(networksForVideo(1920, 1080, 700)).toEqual(['facebook', 'youtube']);
  });

  it('tells the shape from the aspect ratio', () => {
    expect(videoShape(1080, 1080)).toBe('square');
    expect(videoShape(1080, 1350)).toBe('vertical');
  });
});

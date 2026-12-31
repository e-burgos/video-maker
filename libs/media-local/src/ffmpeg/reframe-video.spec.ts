import { describe, expect, it } from 'vitest';

import { reframeFilter } from './reframe-video';

describe('reframeFilter', () => {
  it('crops to the center of the target frame', () => {
    expect(reframeFilter({ width: 1080, height: 1080, mode: 'crop' })).toBe(
      '[0:v]scale=1080:1080:force_original_aspect_ratio=increase,crop=1080:1080,setsar=1,format=yuv420p[v]',
    );
  });

  it('keeps the whole picture over a blurred copy that fills the frame', () => {
    const filter = reframeFilter({ width: 1080, height: 1350, mode: 'fit-blur' });

    expect(filter).toContain('scale=1080:1350:force_original_aspect_ratio=decrease[fg]');
    expect(filter).toContain('boxblur=');
    expect(filter).toContain('[bg][fg]overlay=(W-w)/2:(H-h)/2');
    expect(filter.endsWith('[v]')).toBe(true);
  });
});

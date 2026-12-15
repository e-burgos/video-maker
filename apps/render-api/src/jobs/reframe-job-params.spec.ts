import { describe, expect, it } from 'vitest';

import { parseReframeJobInput, versionPresetOfFile } from './reframe-job-params';

describe('parseReframeJobInput', () => {
  it('names the new version after its source and format, filling the frame with a blurred copy by default', () => {
    expect(parseReframeJobInput({ file: 'out/video.mp4', preset: 'linkedin-4x5' })).toEqual({
      file: 'out/video.mp4',
      preset: 'linkedin-4x5',
      mode: 'fit-blur',
      output: 'video-linkedin-4x5.mp4',
    });
  });

  it('accepts the crop mode', () => {
    expect(parseReframeJobInput({ file: 'out/video.mp4', preset: 'linkedin-1x1', mode: 'crop' }).mode).toBe('crop');
  });

  it('rejects a file outside out/, an unknown format and an unknown mode', () => {
    expect(() => parseReframeJobInput({ file: '../secret.mp4', preset: 'linkedin-1x1' })).toThrow();
    expect(() => parseReframeJobInput({ file: 'out/../x.mp4', preset: 'linkedin-1x1' })).toThrow();
    expect(() => parseReframeJobInput({ file: 'out/video.mp4', preset: 'square' })).toThrow();
    expect(() => parseReframeJobInput({ file: 'out/video.mp4', preset: 'linkedin-1x1', mode: 'zoom' })).toThrow();
  });
});

describe('versionPresetOfFile', () => {
  it('recognizes a version by its preset suffix and leaves the main render alone', () => {
    expect(versionPresetOfFile('video-linkedin-4x5.mp4')).toBe('linkedin-4x5');
    expect(versionPresetOfFile('out/3f47-story-9x16.mp4')).toBe('story-9x16');
    expect(versionPresetOfFile('video.mp4')).toBeNull();
    expect(versionPresetOfFile('linkedin-4x5-promo.mp4')).toBeNull();
  });
});

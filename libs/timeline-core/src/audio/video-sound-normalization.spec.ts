import { describe, expect, it } from 'vitest';

import {
  DEFAULT_VIDEO_SOUND_TARGET_LUFS,
  VIDEO_SOUND_NORMALIZATION_MAX_BOOST_DB,
  videoSoundNormalizationGainDb,
} from './video-sound-normalization';

describe('videoSoundNormalizationGainDb', () => {
  it('la meta por defecto del sonido de los videos es -24 LUFS', () => {
    expect(DEFAULT_VIDEO_SOUND_TARGET_LUFS).toBe(-24);
  });

  it('lleva un clip fuerte a la meta', () => {
    expect(videoSoundNormalizationGainDb(-18, -24)).toBeCloseTo(-6, 10);
  });

  it('no levanta más que el tope un clip casi mudo', () => {
    expect(videoSoundNormalizationGainDb(-60, -24)).toBe(VIDEO_SOUND_NORMALIZATION_MAX_BOOST_DB);
  });

  it('deja el clip igual cuando no hay medición finita', () => {
    expect(videoSoundNormalizationGainDb(undefined, -24)).toBe(0);
    expect(videoSoundNormalizationGainDb(Number.NEGATIVE_INFINITY, -24)).toBe(0);
  });
});

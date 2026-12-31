import { describe, expect, it } from 'vitest';

import { buildVideoSoundChain } from './build-video-sound-chain';

describe('buildVideoSoundChain', () => {
  it('lleva el clip a la meta y le suma el nivel del canal de videos', () => {
    expect(buildVideoSoundChain({ measuredLufs: -30, targetLufs: -24, levelDb: -3 })).toEqual(['volume=3dB']);
  });

  it('baja un clip fuerte hasta la meta', () => {
    expect(buildVideoSoundChain({ measuredLufs: -18.5, targetLufs: -24, levelDb: 0 })).toEqual(['volume=-5.5dB']);
  });

  it('sin medición solo aplica el nivel del canal', () => {
    expect(buildVideoSoundChain({ measuredLufs: undefined, targetLufs: -24, levelDb: -6 })).toEqual(['volume=-6dB']);
  });

  it('sin medición ni nivel no agrega filtros', () => {
    expect(buildVideoSoundChain({ measuredLufs: undefined, targetLufs: -24, levelDb: 0 })).toEqual([]);
  });

  it('el canal de videos al mínimo queda en silencio aunque el clip esté bajo', () => {
    expect(buildVideoSoundChain({ measuredLufs: -40, targetLufs: -24, levelDb: -30 })).toEqual(['volume=0']);
  });
});

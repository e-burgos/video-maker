import { describe, expect, it } from 'vitest';

import {
  assertBrandCaptionStyleHasBrand,
  parseMontageFormat,
  parseMontageCaptionStyle,
  parseMontageMusic,
  parseMontageVoice,
  parseMontageLogo,
  parseMontageOverwrite,
  parseMontagePreset,
  parseMontageScript,
  parseMontageSeed,
  seedForVideo,
} from './montage-job-params';
import { PipelineStageError } from '../errors/pipeline-stage-error';

function captureError(run: () => unknown): unknown {
  try {
    run();
    return null;
  } catch (error) {
    return error;
  }
}

describe('parseMontagePreset', () => {
  it('defaults to software-demo when the value is absent', () => {
    expect(parseMontagePreset(undefined)).toBe('software-demo');
  });

  it('passes through each known preset name unchanged', () => {
    expect(parseMontagePreset('software-demo')).toBe('software-demo');
    expect(parseMontagePreset('hardware')).toBe('hardware');
    expect(parseMontagePreset('recipe')).toBe('recipe');
    expect(parseMontagePreset('educational')).toBe('educational');
  });

  it('rejects an unknown preset name with MONTAGE_PRESET_INVALID and the list of valid presets', () => {
    const error = captureError(() => parseMontagePreset('nope'));

    expect(error).toMatchObject({ code: 'MONTAGE_PRESET_INVALID', stage: null });
    expect((error as { expected: string }).expected).toContain('software-demo');
    expect((error as { expected: string }).expected).toContain('hardware');
    expect((error as { expected: string }).expected).toContain('recipe');
    expect((error as { expected: string }).expected).toContain('educational');
  });

  it('rejects a non-string preset value', () => {
    expect(captureError(() => parseMontagePreset(42))).toMatchObject({ code: 'MONTAGE_PRESET_INVALID' });
    expect(captureError(() => parseMontagePreset(null))).toMatchObject({ code: 'MONTAGE_PRESET_INVALID' });
  });
});

describe('parseMontageSeed', () => {
  it('derives a stable seed from the video slug when the value is absent, so two videos differ', () => {
    expect(parseMontageSeed(undefined, 'tutorial-uno')).toBe(seedForVideo('tutorial-uno'));
    expect(parseMontageSeed(undefined, 'tutorial-uno')).toBe(parseMontageSeed(undefined, 'tutorial-uno'));
    expect(parseMontageSeed(undefined, 'tutorial-uno')).not.toBe(parseMontageSeed(undefined, 'tutorial-dos'));
    expect(seedForVideo('tutorial-uno')).toBeLessThan(10_000);
  });

  it('passes through a non-zero non-negative integer unchanged', () => {
    expect(parseMontageSeed(7, 'slug')).toBe(7);
  });

  it('rejects a negative integer', () => {
    expect(captureError(() => parseMontageSeed(-1, 'slug'))).toMatchObject({
      code: 'MONTAGE_SEED_INVALID',
      stage: null,
    });
  });

  it('rejects a non-integer number', () => {
    expect(captureError(() => parseMontageSeed(1.5, 'slug'))).toMatchObject({ code: 'MONTAGE_SEED_INVALID' });
  });

  it('rejects a numeric string', () => {
    expect(captureError(() => parseMontageSeed('0', 'slug'))).toMatchObject({ code: 'MONTAGE_SEED_INVALID' });
  });

  it('rejects NaN', () => {
    expect(captureError(() => parseMontageSeed(Number.NaN, 'slug'))).toMatchObject({ code: 'MONTAGE_SEED_INVALID' });
  });

  it('rejects Infinity', () => {
    expect(captureError(() => parseMontageSeed(Number.POSITIVE_INFINITY, 'slug'))).toMatchObject({
      code: 'MONTAGE_SEED_INVALID',
    });
  });
});

describe('parseMontageOverwrite', () => {
  it('defaults to false when the value is absent', () => {
    expect(parseMontageOverwrite(undefined)).toBe(false);
  });

  it('passes through true unchanged', () => {
    expect(parseMontageOverwrite(true)).toBe(true);
  });

  it('passes through false unchanged', () => {
    expect(parseMontageOverwrite(false)).toBe(false);
  });

  it('rejects the string "yes"', () => {
    expect(captureError(() => parseMontageOverwrite('yes'))).toMatchObject({
      code: 'MONTAGE_OVERWRITE_INVALID',
      stage: null,
    });
  });

  it('rejects the string "true"', () => {
    expect(captureError(() => parseMontageOverwrite('true'))).toMatchObject({
      code: 'MONTAGE_OVERWRITE_INVALID',
    });
  });

  it('rejects the number 1', () => {
    expect(captureError(() => parseMontageOverwrite(1))).toMatchObject({ code: 'MONTAGE_OVERWRITE_INVALID' });
  });

  it('rejects null', () => {
    expect(captureError(() => parseMontageOverwrite(null))).toMatchObject({ code: 'MONTAGE_OVERWRITE_INVALID' });
  });
});

describe('parseMontageScript', () => {
  it('defaults both to null when neither is sent', () => {
    expect(parseMontageScript(undefined, undefined)).toEqual({ scriptPath: null, scriptText: null });
  });

  it('accepts a project-relative path', () => {
    expect(parseMontageScript('work/producer/script.txt', undefined)).toEqual({
      scriptPath: 'work/producer/script.txt',
      scriptText: null,
    });
  });

  it('accepts the script inline', () => {
    expect(parseMontageScript(undefined, 'hola mundo')).toEqual({
      scriptPath: null,
      scriptText: 'hola mundo',
    });
  });

  it('rejects sending both', () => {
    const error = captureError(() => parseMontageScript('a.txt', 'hola'));

    expect(error).toBeInstanceOf(PipelineStageError);
    expect((error as PipelineStageError).code).toBe('MONTAGE_SCRIPT_INVALID');
  });

  it('rejects an empty or non-string scriptPath', () => {
    expect((captureError(() => parseMontageScript('   ', undefined)) as PipelineStageError).code).toBe(
      'MONTAGE_SCRIPT_INVALID',
    );
    expect((captureError(() => parseMontageScript(7, undefined)) as PipelineStageError).code).toBe(
      'MONTAGE_SCRIPT_INVALID',
    );
  });

  it('rejects an empty scriptText', () => {
    expect((captureError(() => parseMontageScript(undefined, '')) as PipelineStageError).code).toBe(
      'MONTAGE_SCRIPT_INVALID',
    );
  });
});

describe('parseMontageLogo', () => {
  it('defaults to auto', () => {
    expect(parseMontageLogo(undefined)).toBe('auto');
  });

  it('accepts auto and off', () => {
    expect(parseMontageLogo('auto')).toBe('auto');
    expect(parseMontageLogo('off')).toBe('off');
  });

  it('rejects anything else with MONTAGE_LOGO_INVALID', () => {
    const error = captureError(() => parseMontageLogo('maybe'));

    expect(error).toBeInstanceOf(PipelineStageError);
    expect((error as PipelineStageError).code).toBe('MONTAGE_LOGO_INVALID');
  });
});

describe('parseMontageFormat', () => {
  it('defaults to reels-9x16', () => {
    expect(parseMontageFormat(undefined)).toBe('reels-9x16');
  });

  it.each(['reels-9x16', 'tiktok-9x16', 'shorts-9x16', 'youtube-16x9', 'story-9x16', 'linkedin-1x1', 'linkedin-4x5'])('accepts %s', (preset) => {
    expect(parseMontageFormat(preset)).toBe(preset);
  });

  it('rejects anything else with MONTAGE_FORMAT_INVALID naming every preset', () => {
    const error = captureError(() => parseMontageFormat('4k'));

    expect(error).toBeInstanceOf(PipelineStageError);
    expect((error as PipelineStageError).code).toBe('MONTAGE_FORMAT_INVALID');
    expect((error as PipelineStageError).expected).toBe(
      'one of reels-9x16, tiktok-9x16, shorts-9x16, youtube-16x9, story-9x16, linkedin-1x1, linkedin-4x5',
    );
  });
});

describe('parseMontageVoice (FIX-e-burgos-007-002)', () => {
  it('defaults to aroll', () => {
    expect(parseMontageVoice(undefined)).toBe('aroll');
  });

  it.each(['aroll', 'script'])('accepts %s', (source) => {
    expect(parseMontageVoice(source)).toBe(source);
  });

  it('rejects anything else with MONTAGE_VOICE_INVALID naming both sources', () => {
    const error = captureError(() => parseMontageVoice('piper'));

    expect(error).toBeInstanceOf(PipelineStageError);
    expect((error as PipelineStageError).code).toBe('MONTAGE_VOICE_INVALID');
    expect((error as PipelineStageError).resource).toBe('voice');
    expect((error as PipelineStageError).expected).toBe('one of aroll, script');
  });

  it('rejects a non-string with MONTAGE_VOICE_INVALID', () => {
    expect(captureError(() => parseMontageVoice(1))).toBeInstanceOf(PipelineStageError);
  });
});

describe('parseMontageCaptionStyle (FIX-e-burgos-003-003)', () => {
  it('returns null when the value is absent so the montage preset decides', () => {
    expect(parseMontageCaptionStyle(undefined)).toBeNull();
  });

  it.each(['bold-impact', 'clean-sans', 'outline-pop', 'subtle-lower', 'off'])(
    'accepts %s',
    (style) => {
      expect(parseMontageCaptionStyle(style)).toBe(style);
    },
  );

  it.each([['neon'], [3], [null], [{}]])('rejects %s with MONTAGE_CAPTION_STYLE_INVALID', (value) => {
    const error = captureError(() => parseMontageCaptionStyle(value));

    expect(error).toBeInstanceOf(PipelineStageError);
    expect(error).toMatchObject({
      code: 'MONTAGE_CAPTION_STYLE_INVALID',
      stage: null,
      resource: 'captionStyle',
      expected: 'one of bold-impact, clean-sans, outline-pop, subtle-lower, brand, off',
    });
  });
});

describe('parseMontageMusic (US-023-303)', () => {
  it('without parameters or with bed returns nothing so the montage is the one of before', () => {
    expect(parseMontageMusic(undefined, undefined)).toEqual({});
    expect(parseMontageMusic('bed', undefined)).toEqual({});
  });

  it('accepts segments with the default or a custom floor', () => {
    expect(parseMontageMusic('segments', undefined)).toEqual({ musicMode: 'segments' });
    expect(parseMontageMusic('segments', -24)).toEqual({ musicMode: 'segments', musicFloorDb: -24 });
  });

  it.each([
    [['loud', undefined], 'musicMode'],
    [['segments', -80], 'musicFloorDb'],
    [['segments', '-30'], 'musicFloorDb'],
    [['bed', -30], 'musicFloorDb'],
    [[undefined, -30], 'musicFloorDb'],
  ] as const)('rejects %j naming %s', ([mode, floor], resource) => {
    expect(captureError(() => parseMontageMusic(mode, floor))).toMatchObject({ code: 'INVALID_INPUT', resource });
  });
});

describe('assertBrandCaptionStyleHasBrand (spec-021 cycle-04)', () => {
  it('rechaza el estilo brand cuando el proyecto no tiene marca', () => {
    expect(captureError(() => assertBrandCaptionStyleHasBrand('brand', false))).toMatchObject({
      code: 'MONTAGE_CAPTION_STYLE_INVALID',
      resource: 'captionStyle',
    });
  });

  it('acepta brand con marca y cualquier otro estilo sin ella', () => {
    expect(() => assertBrandCaptionStyleHasBrand('brand', true)).not.toThrow();
    expect(() => assertBrandCaptionStyleHasBrand('clean-sans', false)).not.toThrow();
    expect(() => assertBrandCaptionStyleHasBrand(null, false)).not.toThrow();
  });
});

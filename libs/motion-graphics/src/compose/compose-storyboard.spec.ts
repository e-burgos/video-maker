import { describe, expect, it } from 'vitest';

import { catalogStoryboard, minimalBrand, testBrand } from '../__fixtures__/catalog-storyboard';
import { MotionStudioError } from '../errors/motion-studio-error';
import type { MotionStoryboard } from '../storyboard/motion-storyboard.schema';
import { brandImageUrl, composeStoryboard, cornerBug, storyboardImages } from './compose-storyboard';

const pick = (...ids: string[]): MotionStoryboard => ({ ...catalogStoryboard, scenes: catalogStoryboard.scenes.filter((s) => ids.includes(s.id)) });
const base = pick('hook', 'reveal', 'gallery', 'cta');

describe('composeStoryboard', () => {
  it('declares the font format from the file extension', () => {
    const { template } = composeStoryboard(base, { ...testBrand, fonts: [{ family: 'Brand', file: 'fonts/brand.ttf' }, { family: 'Brand2', file: 'fonts/brand.otf' }] });
    expect(template).toContain('fonts/brand.ttf") format("truetype")');
    expect(template).toContain('fonts/brand.otf") format("opentype")');
  });

  it('declares each file of a family with its own weight and unicode range', () => {
    const fonts = [
      { family: 'Poppins', file: 'fonts/poppins-latin.woff2', weight: '100 900', unicodeRange: 'U+0000-00FF' },
      { family: 'Poppins', file: 'fonts/poppins-latin-ext.woff2', weight: '100 900', unicodeRange: 'U+0100-02BA' },
      { family: 'Mono', file: 'fonts/mono-latin-700.woff2', weight: '700' },
    ];
    const { template } = composeStoryboard(base, { ...testBrand, fonts });
    expect(template).toContain('fonts/poppins-latin.woff2") format("woff2"); font-weight: 100 900; unicode-range: U+0000-00FF; }');
    expect(template).toContain('fonts/poppins-latin-ext.woff2") format("woff2"); font-weight: 100 900; unicode-range: U+0100-02BA; }');
    expect(template).toContain('fonts/mono-latin-700.woff2") format("woff2"); font-weight: 700; }');
  });

  it('writes one timed section per scene with chapter, flash and the brand kit', () => {
    const { template } = composeStoryboard(base, testBrand);
    expect(template.match(/<section id="s-/gu)).toHaveLength(4);
    expect(template).toContain('data-start="{{start:reveal}}" data-duration="{{dur:reveal}}"');
    expect(template).toContain('data-chapter="Plataforma" data-flash="1"');
    expect(template).toContain('<title>Catálogo &lt;completo&gt;</title>');
    expect(template).toContain('url("assets/brand/fonts/mono.woff2") format("woff2"); font-weight: 400;');
    expect(template).toContain('class="fmt-16x9 mg-depth"');
    expect(template).toContain('data-scene="cta" data-chapter-end="1"');
    expect(template).toContain('data-width="1920" data-height="1080"');
    expect(template).toContain('{{music_track}}');
    expect(template).toContain('id="sfx-impact"');
    expect(template).toContain('data-volume="0.8" data-automation=');
    expect(template).not.toContain('{{music_credit}}');
  });

  it('gives every scene but the last its own data-exit, never the same twice in a row', () => {
    const { template } = composeStoryboard(base, testBrand);
    const exits = [...template.matchAll(/data-scene="([^"]+)"[^>]*?data-exit="([^"]+)"/gu)].map((m) => [m[1], m[2]]);

    expect(exits.map(([id]) => id)).toEqual(['hook', 'reveal', 'gallery']);
    expect(template).not.toMatch(/data-scene="cta"[^>]*data-exit/u);
    exits.slice(1).forEach(([, exit], i) => expect(exit).not.toBe(exits[i]?.[1]));
  });

  it('loads SplitText after gsap and gives every scene a title style, never one of the two before', () => {
    const { template } = composeStoryboard(base, testBrand);
    const styles = [...template.matchAll(/data-scene="[^"]+"[^>]*?data-title-style="([^"]+)"/gu)].map((m) => m[1]);

    expect(template.indexOf('gsap.min.js')).toBeLessThan(template.indexOf('SplitText.min.js'));
    expect(template.indexOf('SplitText.min.js')).toBeLessThan(template.indexOf('motion-runtime.js'));
    expect(styles).toHaveLength(base.scenes.length);
    styles.forEach((style, i) => expect(styles.slice(Math.max(0, i - 2), i)).not.toContain(style));
  });

  it('carries the music mode and floor into the script and omits them for the default bed', () => {
    const { script: bed } = composeStoryboard(base, testBrand);
    expect(bed.music).not.toHaveProperty('mode');
    const { script: segmented } = composeStoryboard({ ...base, music: { ...(base.music as object), mode: 'segments', floorDb: -24 } as NonNullable<typeof base.music> }, testBrand);
    expect(segmented.music).toMatchObject({ mode: 'segments', floorDb: -24 });
  });

  it('carries the scene voice direction into the script and leaves undirected scenes untouched', () => {
    const directedBase = { ...base, scenes: base.scenes.map((scene, index) => (index === 0 ? { ...scene, direction: { pace: 'slow' as const, pauseAfterMs: 300 } } : scene)) };
    const { script } = composeStoryboard(directedBase, testBrand);
    expect(script.scenes[0]?.direction).toEqual({ pace: 'slow', pauseAfterMs: 300 });
    expect(script.scenes[1]).not.toHaveProperty('direction');
  });

  it('builds the script with the brand voice, default bars and the drop anchor from the track', () => {
    const { script, musicSource } = composeStoryboard(base, testBrand);
    expect(script.voice).toBe('es_AR-daniela-high');
    expect(script.music).toEqual({ file: 'Beat Song.mp3', credit: 'Beat · CC BY 4.0' });
    expect(script.scenes.map((s) => s.minBars)).toEqual([3, 3, 4, 5]);
    expect(script.scenes[1]).toMatchObject({ id: 'reveal', anchor: 12.5 });
    expect(script.noWhooshOn).toEqual(['reveal']);
    expect(script.sfx).toEqual([{ id: 'riser', scene: 'reveal', offset: -3.4 }]);
    expect(musicSource).toBe('music/Beat Song.mp3');
  });

  it('uses shorter default bars in 9:16 so short reels keep their planned length', () => {
    const { script } = composeStoryboard({ ...base, format: '9:16' }, testBrand);
    expect(script.scenes.map((s) => s.minBars)).toEqual([2, 2, 3, 3]);
  });

  it('carries minSec into the script only on the scenes that set it', () => {
    const timed = { ...base, scenes: base.scenes.map((scene, index) => (index === 0 ? { ...scene, minSec: 5 } : scene)) };
    const { script } = composeStoryboard(timed, testBrand);
    expect(script.scenes[0]?.minSec).toBe(5);
    expect(script.scenes[1]).not.toHaveProperty('minSec');
  });

  it('carries the music volume of the storyboard into the script', () => {
    const { script } = composeStoryboard({ ...base, music: { track: 'beat', volume: 0.3 } }, testBrand);
    expect(script.music).toEqual({ file: 'Beat Song.mp3', credit: 'Beat · CC BY 4.0', volume: 0.3 });
  });

  it('drops anchors without beat sync and music without a track', () => {
    const silent = composeStoryboard({ ...base, music: null, beatSync: false, voice: { id: 'otra', lengthScale: 1 } }, testBrand);
    expect(silent.script.music).toBeNull();
    expect(silent.musicSource).toBeNull();
    expect(silent.script.voice).toBe('otra');
    expect(silent.script.scenes[1]).not.toHaveProperty('anchor');
    expect(silent.template).not.toContain('sfx-impact');
    expect(silent.template).not.toContain('mg-credit');
    const numeric = composeStoryboard({ ...pick('hook', 'cta'), scenes: pick('hook', 'cta').scenes.map((s) => ({ ...s, anchor: 30 })) }, testBrand);
    expect(numeric.script.scenes[0]).toMatchObject({ anchor: 30 });
    expect(numeric.script.noWhooshOn).toEqual([]);
  });

  it('composes vertical videos at 1080x1920', () => {
    const { template } = composeStoryboard({ ...base, format: '9:16' }, testBrand);
    expect(template).toContain('class="fmt-9x16 mg-depth"');
    expect(template).toContain('data-width="1080" data-height="1920"');
  });

  it('fails on a brand mismatch or an unknown track', () => {
    expect(() => composeStoryboard({ ...base, brand: 'otra' }, testBrand)).toThrow(MotionStudioError);
    expect(() => composeStoryboard({ ...base, music: { track: 'nope' } }, testBrand)).toThrow(/no music track "nope"/u);
  });

  it('lists the project images the storyboard needs, leaving brand assets out', () => {
    expect(storyboardImages(catalogStoryboard)).toEqual(['images/foto.jpg', 'images/otra.jpg']);
  });

  it('lists the captures of a devices visual so they reach the render', () => {
    const devices = {
      ...catalogStoryboard,
      scenes: [{ id: 'd', kind: 'feature' as const, vo: 'Pantallas', props: { title: 'En todas', bullets: [], visual: { kind: 'devices' as const, images: ['images/d.png', 'images/t.png', 'images/p.png'] as [string, string, string], scroll: true } } }],
    };
    expect(storyboardImages(devices)).toEqual(['images/d.png', 'images/p.png', 'images/t.png']);
  });

  it('resolves brand image refs through the manifest', () => {
    expect(brandImageUrl('brand:local', testBrand)).toBe('assets/brand/img/local.jpg');
    expect(brandImageUrl('brand:img/x.png', testBrand)).toBe('assets/brand/img/x.png');
    expect(brandImageUrl('brand:img/x.png')).toBe('assets/brand/img/x.png');
    expect(brandImageUrl('images/a.jpg', testBrand)).toBe('images/a.jpg');
  });
});

describe('cornerBug', () => {
  it('shows the isotipo next to the brand name when the brand has one', () => {
    expect(cornerBug(testBrand)).toContain(`<span>${testBrand.name}</span>`);
  });

  it('shows only the full logo when the brand has no isotipo, so the name is not repeated', () => {
    const bug = cornerBug(minimalBrand);

    expect(bug).toBe(`<img src="assets/brand/${minimalBrand.logo}" alt="" />`);
  });
});

describe('brandImageUrl', () => {
  it('resolves plain and captioned brand images to their file', () => {
    expect(brandImageUrl('brand:local', testBrand)).toMatch(/\/img\/local\.jpg$/u);
    expect(brandImageUrl('brand:cafe', testBrand)).toMatch(/\/img\/scenes\/cafe\.jpg$/u);
    expect(brandImageUrl('images/foto.jpg', testBrand)).toBe('images/foto.jpg');
  });

describe('brand photos', () => {
  it('fails up front, naming the photo, when the storyboard asks for a brand photo that is not in the kit', () => {
    const withGone = { ...catalogStoryboard, scenes: [{ id: 'g', kind: 'gallery' as const, vo: 'Fotos', props: { images: ['brand:local', 'brand:escena-04'] } }] };
    expect(() => composeStoryboard(withGone as MotionStoryboard, testBrand)).toThrow(/brand photo "escena-04" is not in the brand kit/u);
  });
});
});

describe('3D staging', () => {
  it('stages every scene with a camera and loads Three.js only when an object3d is used', () => {
    const { template } = composeStoryboard(base, testBrand);

    expect(template).toMatch(/data-camera="orbit"/u);
    expect(template).toContain('<div class="mg-stage">');
    expect(template).not.toContain('motion-three.js');
  });

  it('draws an object3d with the brand logo when no image is given', () => {
    const withObject: MotionStoryboard = {
      ...base,
      scenes: [...base.scenes.slice(0, -1), { id: 'obj', kind: 'feature', vo: 'Mirá esto', props: { title: 'Mirá', bullets: [], visual: { kind: 'object3d', shape: 'coin', cue: 'esto' } } }, ...base.scenes.slice(-1)],
    };

    const { template } = composeStoryboard(withObject, testBrand);

    expect(template).toContain('assets/runtime/motion-three.js');
    expect(template).toMatch(/class="mg-object3d coin" data-object3d='[^']*&quot;logo&quot;:true/u);
  });

  it('keeps a flat video when depth is off', () => {
    const { template } = composeStoryboard({ ...base, depth: false }, testBrand);

    expect(template).toContain('class="fmt-16x9"');
    expect(template).not.toMatch(/data-camera="(orbit|dolly)"/u);
  });
});

describe('minimal brand', () => {
  const textOnly: MotionStoryboard = {
    ...catalogStoryboard,
    brand: 'minimal',
    music: null,
    scenes: [
      ...catalogStoryboard.scenes.filter((scene) => scene.id === 'hook'),
      { id: 'reveal', kind: 'brand-reveal', anchor: 'drop', vo: 'Esto es Minimal', props: {} },
      ...catalogStoryboard.scenes.filter((scene) => scene.id === 'cta'),
    ],
  };

  it('composes without music, photos, devices or isotipo, using the logo as isotipo and the brand voice', () => {
    const { template, script, musicSource, images } = composeStoryboard(textOnly, minimalBrand);
    expect(script.music).toBeNull();
    expect(script.sfx).toEqual([]);
    expect(script.scenes.map((scene) => scene.id)).toEqual(['hook', 'reveal', 'cta']);
    expect(script.scenes[1]).not.toHaveProperty('anchor');
    expect(musicSource).toBeNull();
    expect(images).toEqual([]);
    expect(template).toContain('assets/brand/img/logo.svg');
  });
});

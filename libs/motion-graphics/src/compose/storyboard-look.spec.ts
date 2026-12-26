import { describe, expect, it } from 'vitest';

import { catalogStoryboard, testBrand } from '../__fixtures__/catalog-storyboard';
import type { MotionStoryboard } from '../storyboard/motion-storyboard.schema';
import { MotionStoryboardSchema } from '../storyboard/motion-storyboard.schema';
import { composeStoryboard } from './compose-storyboard';

const brand = { ...testBrand, palette: { background: '#08141b', accent: '#2fd3b0', accent2: '#12a588', text: '#e8f2f0' } };
const withLook = (look: MotionStoryboard['look'], storyboard: MotionStoryboard = catalogStoryboard) => composeStoryboard({ ...storyboard, look }, brand).template;
const plain = composeStoryboard(catalogStoryboard, brand).template;
const fewScenes = { ...catalogStoryboard, scenes: catalogStoryboard.scenes.slice(0, 3) };
const LOOK_MARKS = ['look.css', 'mg-light', 'mg-large-captures', 'mg-centered-opening', 'data-ending', 'data-corner-logo'];

describe('storyboard look', () => {
  it('leaves the page byte for byte the same without look, with an empty look and with the defaults spelled out', () => {
    LOOK_MARKS.forEach((mark) => expect(plain).not.toContain(mark));
    expect(plain).toContain('<div id="mg-chapter"></div>\n        <div id="mg-ticks"><i></i><i></i><i></i><i></i></div>\n      </div>');
    expect(withLook({})).toBe(plain);
    expect(withLook({ theme: 'dark', beatDots: true, cornerLogo: 'always', ending: 'fade', captures: 'default', opening: 'default' })).toBe(plain);
  });

  it('adds the light tokens after the brand stylesheet and uses the light logo files', () => {
    const template = withLook({ theme: 'light' });
    expect(template.indexOf('id="mg-light-tokens"')).toBeGreaterThan(template.indexOf('assets/runtime/scenes.css'));
    expect(template).toContain('mg-light"');
    expect(template).toContain('-light.');
  });

  it('marks the page for the centered opening', () => {
    const template = withLook({ opening: 'centered' });
    expect(template).toContain('mg-centered-opening"');
    expect(template).toContain('assets/runtime/look.css');
    expect(template).not.toContain('mg-light');
  });

  it('removes the beat dots and holds the last scene', () => {
    const template = withLook({ beatDots: false, ending: 'hold' });
    expect(template).not.toContain('mg-ticks');
    expect(template).toContain('data-ending="hold"');
  });

  it('hides the corner logo only where the big logo or a large capture is on screen', () => {
    const scenes = catalogStoryboard.scenes.map((scene) => (scene.kind === 'ui-walkthrough' ? { ...scene, props: { ...scene.props, title: undefined } } : scene)) as MotionStoryboard['scenes'];
    const template = withLook({ cornerLogo: 'auto', captures: 'large' }, { ...catalogStoryboard, scenes });
    const hidden = [...template.matchAll(/data-scene="([^"]+)"[^>]*data-corner-logo="off"/gu)].map((match) => match[1]);
    const expected = scenes.filter((scene) => ['cta', 'brand-reveal', 'ui-walkthrough'].includes(scene.kind)).map((scene) => scene.id);
    expect(hidden).toEqual(expected);
  });

  it('rests the pointer on the corner of a highlight only with large captures', () => {
    const highlight = { action: 'highlight' as const, x: 0.2, y: 0.4, w: 0.3, h: 0.1 };
    const scenes = catalogStoryboard.scenes.map((scene) => (scene.kind === 'ui-walkthrough' ? { ...scene, props: { ...scene.props, steps: [highlight, { ...highlight, x: 0.8, y: 0.95 }] } } : scene)) as MotionStoryboard['scenes'];
    const pointers = (look: MotionStoryboard['look']) => [...withLook(look, { ...catalogStoryboard, scenes }).matchAll(/data-ui-step="highlight"[^>]*data-px="([^"]+)" data-py="([^"]+)"/gu)].map((match) => [Number(match[1]), Number(match[2])]);
    expect(pointers({ captures: 'large' }).slice(0, 2)).toEqual([[0.5, 0.5], [0.97, 0.97]]);
    expect(pointers({}).slice(0, 2)).toEqual([[0.35, 0.45], [0.9, 0.975]]);
  });

  it('keeps each scene on screen while the next one pushes it out', () => {
    const template = withLook({ transition: 'push' });
    expect(template).toContain('data-transition="push"');
    const sections = [...template.matchAll(/data-duration="\{\{(\w+):[^}]+\}\}" data-track-index="(\d)">/gu)].map((match) => [match[1], match[2]]);
    expect(sections.slice(0, 3)).toEqual([['stay', '1'], ['stay', '2'], ['stay', '1']]);
    expect(plain).not.toContain('{{stay:');
  });

  it('accepts the look in the storyboard document and rejects unknown options', () => {
    expect(MotionStoryboardSchema.safeParse({ ...fewScenes, look: { theme: 'light' } }).success).toBe(true);
    expect(MotionStoryboardSchema.safeParse({ ...fewScenes, look: { theme: 'pink' } }).success).toBe(false);
  });
});

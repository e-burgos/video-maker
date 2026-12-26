import { describe, expect, it } from 'vitest';

import { testBrand } from '../__fixtures__/catalog-storyboard';
import { mix } from './color';
import { contrastRatio, darkenUntilReadable, deriveLightTokens, lightLogoFiles, lightVariantFile, MIN_TEXT_CONTRAST } from './light-theme';

const PALETTES = {
  optica: { background: '#08141b', accent: '#2fd3b0', accent2: '#12a588', text: '#e8f2f0' },
  iagestion: { background: '#0b1e2b', accent: '#a78bfa', accent2: '#7c3aed', text: '#e8f2f0', highlight: '#ffc65c' },
  contable: { background: '#0b1e2b', accent: '#7a9bff', accent2: '#1d4ed8', text: '#e8f2f0', highlight: '#f5a623' },
};
const READABLE_TOKENS = ['--mg-text', '--mg-text-2', '--mg-text-3', '--mg-accent', '--mg-accent-2', '--mg-highlight', '--mg-ok', '--mg-bad', '--mg-warn'];

describe('light theme', () => {
  it('measures the contrast ratio of black on white', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#ffffff')).toBe(1);
  });

  it('keeps a color that already reads and darkens one that does not', () => {
    expect(darkenUntilReadable('#0b1e2b', '#ffffff')).toBe('#0b1e2b');
    expect(contrastRatio(darkenUntilReadable('#ffc65c', '#ffffff'), '#ffffff')).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it.each(Object.entries(PALETTES))('gives %s texts and accents of at least 4.5:1 on the darkest part of the background', (_name, palette) => {
    const tokens = deriveLightTokens({ ...testBrand, palette });
    const edge = mix('#ffffff', palette.accent2, 0.14);
    READABLE_TOKENS.forEach((token) => expect(contrastRatio(String(tokens[token]), edge)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST));
  });

  it('names the light logo files next to the originals', () => {
    expect(lightVariantFile('img/logo.svg')).toBe('img/logo-light.svg');
    expect(lightLogoFiles({ ...testBrand, logo: 'img/a.svg', isotipo: 'img/b.svg' })).toEqual(['img/a-light.svg', 'img/b-light.svg']);
  });

  it('asks for a palette when the brand has none', () => {
    expect(testBrand.palette).toBeUndefined();
    expect(() => deriveLightTokens(testBrand)).toThrow('palette');
  });
});

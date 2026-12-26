import { MotionStudioError } from '../errors/motion-studio-error';
import { brandIsotipo } from './brand-manifest';
import type { BrandManifest } from './brand-manifest';
import { darken, mix, parseHex, rgba } from './color';

export const MIN_TEXT_CONTRAST = 4.5;
const WHITE = '#ffffff';
const DARKEN_STEP = 0.02;
const MAX_DARKEN_STEPS = 50;
const LIGHT_SUFFIX = '-light';

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(one: string, other: string): number {
  const [low, high] = [relativeLuminance(one), relativeLuminance(other)].sort((a, b) => a - b) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

export function darkenUntilReadable(color: string, background: string): string {
  for (let step = 0; step <= MAX_DARKEN_STEPS; step += 1) {
    const candidate = darken(color, step * DARKEN_STEP);
    if (contrastRatio(candidate, background) >= MIN_TEXT_CONTRAST) return candidate;
  }
  return darken(color, 1);
}

export function lightVariantFile(file: string): string {
  const dot = file.lastIndexOf('.');
  return `${file.slice(0, dot)}${LIGHT_SUFFIX}${file.slice(dot)}`;
}

export function lightBrand(brand: BrandManifest): BrandManifest {
  return { ...brand, logo: lightVariantFile(brand.logo), ...(brand.isotipo === undefined ? {} : { isotipo: lightVariantFile(brand.isotipo) }) };
}

export function lightLogoFiles(brand: BrandManifest): string[] {
  const light = lightBrand(brand);
  return [...new Set([light.logo, brandIsotipo(light)])];
}

export function deriveLightTokens(brand: BrandManifest): Record<string, string> {
  if (brand.palette === undefined) throw new MotionStudioError('BRAND_INVALID', `the light theme needs the "palette" of brand "${brand.id}"`);
  const { background: ink, accent, accent2, danger } = brand.palette;
  const page = mix(WHITE, accent2, 0.05);
  const edge = mix(WHITE, accent2, 0.14);
  const readable = (color: string): string => darkenUntilReadable(color, edge);
  const accentText = readable(accent2);
  const accentDeep = darken(accentText, 0.05);
  const ok = readable('#059669');
  const bad = readable(danger ?? '#e11d48');
  const warn = readable('#b45309');
  return {
    '--mg-bg': page,
    '--mg-bg-gradient': `radial-gradient(ellipse 120% 90% at 50% 35%, ${WHITE} 0%, ${page} 55%, ${edge} 100%)`,
    '--mg-glow-a': rgba(accent, 0.2),
    '--mg-glow-b': rgba(accent2, 0.1),
    '--mg-glow': `0 14px 40px ${rgba(accent2, 0.28)}`,
    '--mg-accent': accentText,
    '--mg-accent-2': accentText,
    '--mg-accent-grad': `linear-gradient(90deg, ${accentDeep}, ${accentText})`,
    '--mg-accent-grad-text': `linear-gradient(100deg, ${accentDeep} 0%, ${accentText} 100%)`,
    '--mg-accent-soft': rgba(accent2, 0.14),
    '--mg-accent-line': rgba(accent2, 0.5),
    '--mg-accent-shadow': rgba(accent2, 0.28),
    '--mg-flash': rgba(accent, 0.6),
    '--mg-text': ink,
    '--mg-text-2': readable(mix(ink, WHITE, 0.28)),
    '--mg-text-3': readable(mix(ink, WHITE, 0.4)),
    '--mg-surface': WHITE,
    '--mg-surface-glass': WHITE,
    '--mg-border': rgba(ink, 0.1),
    '--mg-border-strong': rgba(ink, 0.18),
    '--mg-highlight': accentText,
    '--mg-highlight-text': `linear-gradient(${accentText}, ${accentText})`,
    '--mg-ok': ok,
    '--mg-ok-grad': `linear-gradient(180deg, ${ok}, ${darken(ok, 0.05)})`,
    '--mg-ok-line': rgba(ok, 0.45),
    '--mg-bad': bad,
    '--mg-bad-line': rgba(bad, 0.45),
    '--mg-warn': warn,
    '--mg-warn-line': rgba(warn, 0.45),
  };
}

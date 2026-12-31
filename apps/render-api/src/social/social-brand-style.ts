import { brandIsotipo } from '@video-maker/motion-graphics';
import type { BrandManifest } from '@video-maker/motion-graphics';
import { join } from 'node:path/posix';

import { describeBrand, locateBrand } from '../brands/brand-library';
import type { LocatedBrand } from '../brands/brand-library';
import { brandPaletteFromTokens } from '../brands/brand-palette';
import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import type { SocialBrandStyle } from './social-slide-html';

export function socialBrandStyle(brand: LocatedBrand, manifest: BrandManifest, tokens: Readonly<Record<string, string>>): SocialBrandStyle {
  const palette = brandPaletteFromTokens(tokens);
  const firstFamily = manifest.fonts[0]?.family ?? 'system-ui';
  return {
    id: brand.id,
    name: manifest.name,
    url: manifest.url ?? null,
    background: palette.background,
    accent: palette.accent,
    accent2: palette.accent2,
    text: palette.text,
    highlight: manifest.palette?.highlight ?? palette.accent2,
    displayFamily: manifest.typography?.display ?? firstFamily,
    bodyFamily: manifest.typography?.body ?? firstFamily,
    fontFaces: manifest.fonts.map((font) => ({ family: font.family, path: join(brand.dir, font.file) })),
    logoPath: join(brand.dir, manifest.logo),
    isotipoPath: join(brand.dir, brandIsotipo(manifest)),
  };
}

export async function loadSocialBrandStyle(deps: RenderApiDependencies, store: StoreConfig, brandId: string): Promise<SocialBrandStyle> {
  const located = await locateBrand(deps, store, brandId);
  const detail = await describeBrand(deps, located);
  return socialBrandStyle(located, detail.manifest, detail.tokens);
}

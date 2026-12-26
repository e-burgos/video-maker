import type { MusicMode, VoiceDirection } from '@video-maker/timeline-core';

import { brandCssFile, brandImageFile, brandIsotipo } from '../brand/brand-manifest';
import type { BrandManifest } from '../brand/brand-manifest';
import { impactTrack, IMPACT_VOICE_LEAD_IN_SEC } from './impact-sfx';
import { isDepthOn, planSceneCameras } from './plan-scene-cameras';
import { planSceneExits } from './plan-scene-exits';
import { planTitleStyles } from './plan-title-styles';
import { lookMarkup } from './storyboard-look';
import { MotionStudioError } from '../errors/motion-studio-error';
import { renderScene } from '../scenes/render-scene';
import { animationSfxCues } from '../scenes/animations';
import { esc } from '../scenes/scene-html';
import type { SceneContext } from '../scenes/scene-html';
import { iconSprite } from '../scenes/icons';
import { world3dLayer } from '../scenes/world3d-html';
import type { MotionStoryboard, MotionStoryboardScene } from '../storyboard/motion-storyboard.schema';

export const MOTION_COMPOSITION_ID = 'motion';
export const BRAND_ASSET_DIR = 'assets/brand';
export const RUNTIME_ASSET_DIR = 'assets/runtime';

const DEFAULT_MIN_BARS: Partial<Record<MotionStoryboardScene['kind'], number>> = { cta: 5, 'brand-reveal': 3, gallery: 4 };
const DEFAULT_MIN_BARS_VERTICAL: Partial<Record<MotionStoryboardScene['kind'], number>> = { cta: 3, 'brand-reveal': 2, gallery: 3 };

function defaultMinBarsFor(kind: MotionStoryboardScene['kind'], format: MotionStoryboard['format']): number {
  return format === '9:16' ? (DEFAULT_MIN_BARS_VERTICAL[kind] ?? 2) : (DEFAULT_MIN_BARS[kind] ?? 3);
}

export interface ScriptDocument {
  voice: string;
  lengthScale: number;
  music: { file: string; credit: string; volume?: number; mode?: MusicMode; floorDb?: number } | null;
  noWhooshOn: string[];
  scenes: Array<{ id: string; vo: string; minBars: number; minSec?: number; anchor?: number; voLeadIn?: number; direction?: VoiceDirection }>;
  sfx: Array<{ id: string; scene: string; word?: string; offset: number }>;
}

export interface ComposedStoryboard {
  template: string;
  script: ScriptDocument;
  images: string[];
  musicSource: string | null;
}

export function brandImageUrl(ref: string, brand?: BrandManifest): string {
  if (!ref.startsWith('brand:')) return ref;
  const key = ref.slice('brand:'.length);
  return `${BRAND_ASSET_DIR}/${(brand === undefined ? undefined : brandImageFile(brand, key)) ?? key}`;
}

const BRAND_REF_PREFIX = 'brand:';

function collectImages(value: unknown, found: Set<string>, includeBrandRefs: boolean): void {
  if (Array.isArray(value)) {
    value.forEach((v) => collectImages(v, found, includeBrandRefs));
    return;
  }
  if (typeof value !== 'object' || value === null) return;
  const wanted = (ref: string) => includeBrandRefs || !ref.startsWith(BRAND_REF_PREFIX);
  for (const [key, v] of Object.entries(value)) {
    if ((key === 'src' || key === 'image') && typeof v === 'string' && wanted(v)) found.add(v);
    else if (key === 'images' && Array.isArray(v)) v.filter((i): i is string => typeof i === 'string' && wanted(i)).forEach((i) => found.add(i));
    else collectImages(v, found, includeBrandRefs);
  }
}

function collectBrandPhotoKeys(value: unknown, found: Set<string>): void {
  if (Array.isArray(value)) {
    value.forEach((v) => collectBrandPhotoKeys(v, found));
    return;
  }
  if (typeof value !== 'object' || value === null) return;
  for (const [key, v] of Object.entries(value)) {
    const refs = (key === 'src' || key === 'image') && typeof v === 'string' ? [v] : key === 'images' && Array.isArray(v) ? v : null;
    if (refs === null) collectBrandPhotoKeys(v, found);
    else refs.filter((ref): ref is string => typeof ref === 'string' && ref.startsWith(BRAND_REF_PREFIX)).forEach((ref) => found.add(ref.slice(BRAND_REF_PREFIX.length)));
  }
}

function assertBrandPhotosExist(storyboard: MotionStoryboard, brand: BrandManifest): void {
  const keys = new Set<string>();
  collectBrandPhotoKeys(storyboard.scenes, keys);
  const missing = [...keys].find((key) => brandImageFile(brand, key) === undefined);
  if (missing !== undefined) {
    throw new MotionStudioError('ASSET_MISSING', `brand photo "${missing}" is not in the brand kit of "${brand.id}" (available: ${Object.keys(brand.images).join(', ')})`);
  }
}

export function storyboardImages(storyboard: MotionStoryboard): string[] {
  const found = new Set<string>();
  collectImages(storyboard.scenes, found, false);
  return [...found].sort();
}

export function storyboardSceneImageRefs(scene: MotionStoryboardScene): string[] {
  const found = new Set<string>();
  collectImages(scene, found, true);
  return [...found].sort();
}

function resolveMusic(storyboard: MotionStoryboard, brand: BrandManifest) {
  if (storyboard.music === null) return null;
  const track = brand.music.find((m) => m.id === storyboard.music?.track || m.file === storyboard.music?.track);
  if (track === undefined) throw new MotionStudioError('ASSET_MISSING', `brand "${brand.id}" has no music track "${storyboard.music.track}"`);
  return track;
}

const FONT_FORMAT_BY_EXTENSION: Record<string, string> = { woff2: 'woff2', ttf: 'truetype', otf: 'opentype' };

export function cornerBug(brand: BrandManifest): string {
  const mark = `<img src="${BRAND_ASSET_DIR}/${brandIsotipo(brand)}" alt="" />`;
  return brand.isotipo === undefined ? mark : `${mark}<span>${esc(brand.name)}</span>`;
}

function fontFormat(file: string): string {
  return FONT_FORMAT_BY_EXTENSION[file.slice(file.lastIndexOf('.') + 1).toLowerCase()] ?? 'woff2';
}

function fontFaces(brand: BrandManifest): string {
  return brand.fonts
    .map((f) => {
      const unicodeRange = f.unicodeRange === undefined ? '' : ` unicode-range: ${f.unicodeRange};`;
      return `@font-face { font-family: "${f.family}"; src: url("${BRAND_ASSET_DIR}/${f.file}") format("${fontFormat(f.file)}"); font-weight: ${f.weight ?? '100 900'};${unicodeRange} }`;
    })
    .join('\n      ');
}

export const EVENT_SFX_PREFIX = 'event';

function animationEventSfx(storyboard: MotionStoryboard): Array<{ id: string; scene: string; word?: string; offset: number }> {
  return storyboard.scenes.flatMap((scene) => {
    const visual = 'visual' in scene.props ? scene.props.visual : undefined;
    if (visual === undefined || visual.kind !== 'animation') return [];
    return animationSfxCues(visual.name, visual.cue, { labels: visual.labels, items: visual.items }).map((cue, index) => ({
      id: `${EVENT_SFX_PREFIX}-${cue.kind}-${scene.id}-${String(index)}`,
      scene: scene.id,
      ...(cue.word === null ? {} : { word: cue.word }),
      offset: Math.round(cue.offset * 1000) / 1000,
    }));
  });
}

export function composeStoryboard(storyboard: MotionStoryboard, baseBrand: BrandManifest): ComposedStoryboard {
  if (storyboard.brand !== baseBrand.id) throw new MotionStudioError('BRAND_INVALID', `storyboard asks for brand "${storyboard.brand}" but "${baseBrand.id}" was given`);
  const look = lookMarkup(storyboard, baseBrand, `${RUNTIME_ASSET_DIR}/look.css`);
  const { brand } = look;
  assertBrandPhotosExist(storyboard, brand);
  const vertical = storyboard.format === '9:16';
  const ctx: SceneContext = { brand, format: storyboard.format, imageUrl: (ref) => brandImageUrl(ref, brand), highlightPointer: look.highlightPointer };
  const track = resolveMusic(storyboard, brand);
  const dropScene = storyboard.scenes.find((s) => s.anchor === 'drop');
  const exits = planSceneExits(storyboard);
  const titleStyles = planTitleStyles(storyboard);
  const cameras = planSceneCameras(storyboard);
  const depth = isDepthOn(storyboard);
  const usesWorld3d = storyboard.scenes.some((scene) => scene.kind === 'world3d');
  const usesObject3d = storyboard.scenes.some((scene) => JSON.stringify(scene.props).includes('"kind":"object3d"'));

  const sections = storyboard.scenes
    .map((scene, index) => {
      const flash = scene.anchor === 'drop' && storyboard.beatSync ? ' data-flash="1"' : '';
      const chapter = scene.chapter ? ` data-chapter="${esc(scene.chapter)}"` : scene.kind === 'cta' ? ' data-chapter-end="1"' : '';
      const exit = exits.get(scene.id);
      const exitAttr = exit === undefined ? '' : ` data-exit="${exit}"`;
      const titleAttr = ` data-title-style="${titleStyles.get(scene.id) ?? 'split-words'}" data-camera="${cameras.get(scene.id) ?? 'still'}"${look.sceneAttributes(scene)}`;
      return `<section id="s-${scene.id}" class="clip scene" data-scene="${scene.id}"${chapter}${flash}${exitAttr}${titleAttr} data-start="{{start:${scene.id}}}" data-duration="{{${look.overlapsScenes ? 'stay' : 'dur'}:${scene.id}}}" data-track-index="${look.overlapsScenes ? 1 + (index % 2) : 1}">
        <div class="scene-in"><div class="mg-stage">${renderScene(scene, ctx)}</div></div>
      </section>`;
    })
    .join('\n      ');

  const sfx = dropScene && track
    ? `<audio id="sfx-riser" src="{{sfx_src:riser}}" data-start="{{sfx:riser}}" data-duration="{{sfx_dur:riser}}" data-track-index="12" data-volume="0.55"></audio>
      ${impactTrack(`{{start:${dropScene.id}}}`)}`
    : '';

  const width = vertical ? 1080 : 1920;
  const height = vertical ? 1920 : 1080;
  const template = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${width}, height=${height}" />
    <title>${esc(storyboard.title)}</title>
    <script src="${RUNTIME_ASSET_DIR}/gsap.min.js"></script>
    <script src="${RUNTIME_ASSET_DIR}/SplitText.min.js"></script>
    <script src="${RUNTIME_ASSET_DIR}/motion-runtime.js"></script>
    ${usesObject3d ? `<script type="module" src="${RUNTIME_ASSET_DIR}/motion-three.js"></script>` : ''}
    ${usesWorld3d ? `<script type="module" src="${RUNTIME_ASSET_DIR}/world3d.js"></script>` : ''}
    <link rel="stylesheet" href="${BRAND_ASSET_DIR}/${brandCssFile(brand)}" />
    <link rel="stylesheet" href="${RUNTIME_ASSET_DIR}/scenes.css" />${look.headTags}
    <style>
      ${fontFaces(brand)}
    </style>
  </head>
  <body>
    ${iconSprite()}
    <div id="root" class="fmt-${vertical ? '9x16' : '16x9'}${depth ? ' mg-depth' : ''}${look.rootClasses}"${look.rootAttributes} data-composition-id="${MOTION_COMPOSITION_ID}" data-start="0" data-width="${width}" data-height="${height}" data-duration="{{duration}}">
      <div class="mg-layer" data-layout-allow-overflow>
        <div class="mg-bg"></div>
        <div class="mg-dots" id="mg-dots"></div>
        <div class="mg-glow" id="mg-glow-a"></div>
        <div class="mg-glow b" id="mg-glow-b"></div>
      </div>
      ${world3dLayer(storyboard, width, height)}
      ${sections}
      <div class="mg-layer" id="mg-hud">
        <div id="mg-bug">${cornerBug(brand)}</div>
        <div id="mg-chapter"></div>${look.beatDots}
      </div>
      <div id="mg-flash"></div>
      <div class="mg-layer mg-vignette"></div>
      <div id="mg-progress"></div>
      {{music_track}}
      {{voice_tracks}}
      {{whoosh_tracks}}
      {{event_tracks}}
      ${sfx}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["${MOTION_COMPOSITION_ID}"] = createMotionRuntime({{timeline_json}}, {{words_json}}, "${MOTION_COMPOSITION_ID}");
    </script>
  </body>
</html>
`;

  const voice = storyboard.voice ?? brand.voice;
  const script: ScriptDocument = {
    voice: voice.id,
    lengthScale: voice.lengthScale,
    music: track ? { file: track.file.split('/').pop() ?? track.file, credit: track.credit, ...(storyboard.music?.volume === undefined ? {} : { volume: storyboard.music.volume }), ...(storyboard.music?.mode === undefined ? {} : { mode: storyboard.music.mode }), ...(storyboard.music?.floorDb === undefined ? {} : { floorDb: storyboard.music.floorDb }) } : null,
    noWhooshOn: dropScene ? [dropScene.id] : [],
    scenes: storyboard.scenes.map((scene) => {
      const anchor = scene.anchor === 'drop' ? track?.drop : scene.anchor;
      return {
        id: scene.id,
        vo: scene.vo,
        minBars: scene.minBars ?? defaultMinBarsFor(scene.kind, storyboard.format),
        ...(scene.minSec === undefined ? {} : { minSec: scene.minSec }),
        ...(anchor === undefined || !storyboard.beatSync ? {} : { anchor }),
        ...(scene.direction === undefined ? {} : { direction: scene.direction }),
        ...(scene === dropScene && track ? { voLeadIn: IMPACT_VOICE_LEAD_IN_SEC } : {}),
      };
    }),
    sfx: [...(dropScene && track ? [{ id: 'riser', scene: dropScene.id, offset: -3.4 }] : []), ...animationEventSfx(storyboard)],
  };

  return { template, script, images: storyboardImages(storyboard), musicSource: track ? track.file : null };
}

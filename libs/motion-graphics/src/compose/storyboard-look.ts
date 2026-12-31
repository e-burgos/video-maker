import type { BrandManifest } from '../brand/brand-manifest';
import { tokensToCss } from '../brand/derive-brand-tokens';
import { deriveLightTokens, lightBrand } from '../brand/light-theme';
import type { HighlightPointer } from '../scenes/scene-html';
import type { MotionStoryboard, MotionStoryboardScene } from '../storyboard/motion-storyboard.schema';

const BEAT_DOTS = '\n        <div id="mg-ticks"><i></i><i></i><i></i><i></i></div>';
const SCENES_WITH_BIG_LOGO: ReadonlySet<MotionStoryboardScene['kind']> = new Set(['cta', 'brand-reveal']);

export interface LookMarkup {
  brand: BrandManifest;
  headTags: string;
  rootClasses: string;
  rootAttributes: string;
  overlapsScenes: boolean;
  beatDots: string;
  highlightPointer: HighlightPointer;
  sceneAttributes: (scene: MotionStoryboardScene) => string;
}

export function usesLightTheme(storyboard: MotionStoryboard): boolean {
  return storyboard.look?.theme === 'light';
}

function showsLargeCapture(scene: MotionStoryboardScene, storyboard: MotionStoryboard): boolean {
  return storyboard.look?.captures === 'large' && scene.kind === 'ui-walkthrough' && (scene.props.title === undefined || storyboard.format === '16:9');
}

function hidesCornerLogo(scene: MotionStoryboardScene, storyboard: MotionStoryboard): boolean {
  return storyboard.look?.cornerLogo === 'auto' && (SCENES_WITH_BIG_LOGO.has(scene.kind) || showsLargeCapture(scene, storyboard));
}

function headTagsFor(brand: BrandManifest, light: boolean, rootClasses: string, stylesheet: string): string {
  if (rootClasses === '') return '';
  const tokens = light ? `\n    <style id="mg-light-tokens">\n${tokensToCss(deriveLightTokens(brand))}    </style>` : '';
  return `${tokens}\n    <link rel="stylesheet" href="${stylesheet}" />`;
}

export function lookMarkup(storyboard: MotionStoryboard, brand: BrandManifest, stylesheet: string): LookMarkup {
  const light = usesLightTheme(storyboard);
  const rootClasses = [light ? ' mg-light' : '', storyboard.look?.captures === 'large' ? ' mg-large-captures' : '', storyboard.look?.opening === 'centered' ? ' mg-centered-opening' : ''].join('');
  return {
    brand: light ? lightBrand(brand) : brand,
    headTags: headTagsFor(brand, light, rootClasses, stylesheet),
    rootClasses,
    rootAttributes: `${storyboard.look?.ending === 'hold' ? ' data-ending="hold"' : ''}${storyboard.look?.transition === 'push' ? ' data-transition="push"' : ''}`,
    overlapsScenes: storyboard.look?.transition === 'push',
    beatDots: storyboard.look?.beatDots === false ? '' : BEAT_DOTS,
    highlightPointer: storyboard.look?.captures === 'large' ? 'corner' : 'center',
    sceneAttributes: (scene) => (hidesCornerLogo(scene, storyboard) ? ' data-corner-logo="off"' : ''),
  };
}

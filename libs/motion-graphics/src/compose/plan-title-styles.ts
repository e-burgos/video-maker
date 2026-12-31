import { createSeededRandom, hashStringToSeed, pickAvoidingRecent } from '@video-maker/timeline-core';

import { FLAT_TITLE_STYLES, TITLE_STYLES } from '../storyboard/motion-storyboard.schema';
import type { MotionStoryboard, MotionStoryboardScene } from '../storyboard/motion-storyboard.schema';

export type TitleStyle = NonNullable<MotionStoryboardScene['titleStyle']>;

const RECENT_TITLE_STYLES_TO_AVOID = 2;
const CALM_TITLE_STYLES: readonly [TitleStyle, ...TitleStyle[]] = ['mask-up', 'split-lines', 'split-words'];

const CALM_CTA_TITLE_STYLES: readonly [TitleStyle, ...TitleStyle[]] = ['mask-up'];

function hasWorld3d(storyboard: MotionStoryboard): boolean {
  return storyboard.scenes.some((scene) => scene.kind === 'world3d');
}

function stylePool(storyboard: MotionStoryboard, scene: MotionStoryboardScene): readonly [TitleStyle, ...TitleStyle[]] {
  if (hasWorld3d(storyboard)) return scene.kind === 'cta' ? CALM_CTA_TITLE_STYLES : CALM_TITLE_STYLES;
  return storyboard.depth === false ? FLAT_TITLE_STYLES : TITLE_STYLES;
}

export function titleStyleSeed(storyboard: MotionStoryboard): number {
  return hashStringToSeed(`titles:${storyboard.brand}:${storyboard.title}`);
}

export function planTitleStyles(storyboard: MotionStoryboard): ReadonlyMap<string, TitleStyle> {
  const next = createSeededRandom(titleStyleSeed(storyboard));
  const styles = new Map<string, TitleStyle>();
  const used: TitleStyle[] = [];

  storyboard.scenes.forEach((scene) => {
    const style = scene.titleStyle ?? pickAvoidingRecent(stylePool(storyboard, scene), used.slice(-RECENT_TITLE_STYLES_TO_AVOID), next);
    styles.set(scene.id, style);
    used.push(style);
  });

  return styles;
}

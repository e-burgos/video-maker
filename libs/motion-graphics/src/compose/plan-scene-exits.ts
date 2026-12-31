import { createSeededRandom, hashStringToSeed, pickAvoidingRecent } from '@video-maker/timeline-core';

import type { MotionStoryboard, MotionStoryboardScene } from '../storyboard/motion-storyboard.schema';

export type SceneExit = NonNullable<MotionStoryboardScene['exit']>;

const SOFT_EXITS: readonly [SceneExit, ...SceneExit[]] = ['blur-up', 'scale-down', 'slide-left', 'drop'];
const DEPTH_SOFT_EXITS: readonly [SceneExit, ...SceneExit[]] = ['fold', 'push-back', 'tumble', 'blur-up', 'scale-down'];
const DEPTH_CHAPTER_EXITS: readonly [SceneExit, ...SceneExit[]] = ['wipe', 'iris', 'fold'];
const CHAPTER_EXITS: readonly [SceneExit, ...SceneExit[]] = ['wipe', 'iris', 'slide-left'];
const RECENT_EXITS_TO_AVOID = 2;
const WORLD3D_EXIT: SceneExit = 'blur-up';

function opensNewChapter(next: MotionStoryboardScene | undefined): boolean {
  return next?.chapter !== undefined;
}

export function sceneExitSeed(storyboard: MotionStoryboard): number {
  return hashStringToSeed(`${storyboard.brand}:${storyboard.title}`);
}

export function planSceneExits(storyboard: MotionStoryboard): ReadonlyMap<string, SceneExit> {
  const next = createSeededRandom(sceneExitSeed(storyboard));
  const exits = new Map<string, SceneExit>();
  const used: SceneExit[] = [];

  storyboard.scenes.slice(0, -1).forEach((scene, index) => {
    const chapter = opensNewChapter(storyboard.scenes[index + 1]);
    const flat = storyboard.depth === false || storyboard.scenes.some((s) => s.kind === 'world3d');
    const pool = flat ? (chapter ? CHAPTER_EXITS : SOFT_EXITS) : chapter ? DEPTH_CHAPTER_EXITS : DEPTH_SOFT_EXITS;
    const exit = scene.exit ?? (scene.kind === 'world3d' ? WORLD3D_EXIT : pickAvoidingRecent(pool, used.slice(-RECENT_EXITS_TO_AVOID), next));
    exits.set(scene.id, exit);
    used.push(exit);
  });

  return exits;
}

import type { MotionStoryboard, MotionStoryboardScene } from '../storyboard/motion-storyboard.schema';

export type SceneCamera = NonNullable<MotionStoryboardScene['camera']>;

const DEFAULT_CAMERA_BY_KIND: Partial<Record<MotionStoryboardScene['kind'], SceneCamera>> = {
  'ui-walkthrough': 'dolly',
  connections: 'still',
  dashboard: 'dolly',
  world3d: 'still',
};

export function isDepthOn(storyboard: MotionStoryboard): boolean {
  return storyboard.depth !== false;
}

export function planSceneCameras(storyboard: MotionStoryboard): ReadonlyMap<string, SceneCamera> {
  const depth = isDepthOn(storyboard) && !storyboard.scenes.some((scene) => scene.kind === 'world3d');
  return new Map(
    storyboard.scenes.map((scene): [string, SceneCamera] => [scene.id, depth ? (scene.camera ?? DEFAULT_CAMERA_BY_KIND[scene.kind] ?? 'orbit') : 'still']),
  );
}

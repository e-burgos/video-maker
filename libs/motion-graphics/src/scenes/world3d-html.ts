import type { SceneOf } from '../storyboard/motion-storyboard.schema';
import type { MotionStoryboard } from '../storyboard/motion-storyboard.schema';
import { headline } from './scene-html';

export const WORLD3D_DATA_ID = 'w3d-data';

export function world3dScene({ props }: SceneOf<'world3d'>): string {
  return `<div class="mg-frame w3d-frame"><div class="mg-copy w3d-copy">${headline(props.title, props.accent, 'lg', undefined, props.accentColor)}</div></div>`;
}

export function world3dScenes(storyboard: MotionStoryboard): ReadonlyArray<{ id: string; props: SceneOf<'world3d'>['props'] }> {
  return storyboard.scenes.flatMap((scene) => (scene.kind === 'world3d' ? [{ id: scene.id, props: scene.props }] : []));
}

export function world3dLayer(storyboard: MotionStoryboard, width: number, height: number): string {
  const scenes = world3dScenes(storyboard);
  if (scenes.length === 0) return '';
  const data = JSON.stringify({ scenes: scenes.map(({ id, props }) => ({ id, set: props.set, shot: props.shot, objects: props.objects ?? null, stations: props.stations ?? null, people: props.people ?? null })) }).replace(/</gu, '\\u003c');
  return `<canvas id="w3d-canvas" class="w3d-canvas" width="${String(width)}" height="${String(height)}"></canvas>
      <script type="application/json" id="${WORLD3D_DATA_ID}">${data}</script>`;
}

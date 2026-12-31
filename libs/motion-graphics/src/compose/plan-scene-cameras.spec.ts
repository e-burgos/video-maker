import { describe, expect, it } from 'vitest';

import { planSceneCameras } from './plan-scene-cameras';
import type { MotionStoryboard } from '../storyboard/motion-storyboard.schema';

const storyboard = (overrides: Partial<MotionStoryboard> = {}): MotionStoryboard =>
  ({
    version: 1,
    title: 'Prueba',
    brand: 'displayads',
    format: '16:9',
    beatSync: false,
    music: null,
    scenes: [
      { id: 'a', vo: 'Hola', kind: 'feature', props: { title: 'Hola', bullets: [] } },
      { id: 'b', vo: 'Mirá', kind: 'ui-walkthrough', props: {} },
      { id: 'c', vo: 'Así', kind: 'connections', props: {}, camera: 'orbit' },
    ],
    ...overrides,
  }) as unknown as MotionStoryboard;

describe('planSceneCameras', () => {
  it('orbits by default, dollies over captures and keeps an explicit camera', () => {
    const cameras = planSceneCameras(storyboard());

    expect([...cameras.values()]).toEqual(['orbit', 'dolly', 'orbit']);
  });

  it('keeps every scene of a 3D world video still because the world camera already moves', () => {
    const cameras = planSceneCameras(storyboard({ scenes: [{ id: 'w', vo: 'Hola', kind: 'world3d', props: {}, camera: 'orbit' }, { id: 'b', vo: 'Marca', kind: 'brand-reveal', props: {} }] } as Partial<MotionStoryboard>));

    expect([...cameras.values()]).toEqual(['still', 'still']);
  });

  it('keeps every scene still when depth is off', () => {
    const cameras = planSceneCameras(storyboard({ depth: false }));

    expect([...cameras.values()]).toEqual(['still', 'still', 'still']);
  });
});

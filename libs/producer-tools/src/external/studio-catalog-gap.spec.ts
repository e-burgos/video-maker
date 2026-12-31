import { describe, expect, it } from 'vitest';

import { ANIMATION_NAMES, SCENE_KINDS } from '@video-maker/motion-graphics/catalog';

import { studioCatalogGap } from './studio-catalog-gap';

describe('studioCatalogGap', () => {
  it('is null when the studio offers everything this MCP knows', () => {
    expect(studioCatalogGap({ motion: { animations: [...ANIMATION_NAMES], sceneKinds: [...SCENE_KINDS] } }, '0.5.2')).toBeNull();
  });

  it('lists the animations an older studio lacks', () => {
    const gap = studioCatalogGap({ motion: { animations: ['delivery', 'payment'], sceneKinds: [...SCENE_KINDS] } }, '0.5.1');
    expect(gap?.missingAnimations).toContain('hdmi-plug');
    expect(gap?.missingSceneKinds).toEqual([]);
    expect(gap?.hint).toContain('0.5.1');
  });

  it('is null when the studio does not report its catalog', () => {
    expect(studioCatalogGap(null, 'unknown')).toBeNull();
  });
});

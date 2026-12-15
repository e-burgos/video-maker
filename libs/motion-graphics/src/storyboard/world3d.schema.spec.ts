import { describe, expect, it } from 'vitest';

import { parseMotionStoryboard } from './parse-motion-storyboard';

const aiPromoScene = {
  id: 'ia',
  kind: 'world3d',
  vo: '¿Una promo para la merienda? La inteligencia artificial te la arma.',
  props: {
    title: 'Promos con',
    accent: 'IA',
    set: 'cafe',
    shot: 'hand-off',
    objects: [
      { kind: 'phone', screen: { kind: 'ai-promo', prompt: 'Armame una promo para la merienda', headline: 'Merienda', detail: 'Café + tostado', badge: 'Promo IA', icon: 'coffee' } },
      { kind: 'tv', screen: { kind: 'promo', headline: 'Merienda', detail: 'Café + tostado', badge: 'Promo IA' } },
    ],
  },
};

const menuScene = {
  id: 'carta',
  kind: 'world3d',
  vo: 'A las doce, la carta pasa sola al almuerzo.',
  props: {
    title: 'Cambia sola',
    set: 'cafe',
    shot: 'dolly-in',
    objects: [{ kind: 'tv', screen: { kind: 'menu', pages: [{ name: 'Desayuno', hours: '07 a 12 h', feature: 'croissant', rows: [{ text: 'Café con leche', icon: 'coffee' }] }] } }],
  },
};

const storyboard = (scenes: unknown[]) => ({ version: 1, title: 'Video 3D', brand: 'acme', format: '9:16', beatSync: false, music: null, scenes });

describe('world3d scenes', () => {
  it('accept the AI that builds a promo on the phone and hands it off to the tv', () => {
    const parsed = parseMotionStoryboard(storyboard([aiPromoScene, menuScene]));
    expect(parsed.scenes[0]?.kind).toBe('world3d');
  });

  it('reject a food illustration the engine cannot draw', () => {
    const wrongIcon = { ...menuScene, props: { ...menuScene.props, objects: [{ kind: 'tv', screen: { kind: 'menu', pages: [{ name: 'Desayuno', rows: [{ text: 'Mate', icon: 'mate' }] }] } }] } };
    expect(() => parseMotionStoryboard(storyboard([wrongIcon, menuScene]))).toThrow();
  });
});

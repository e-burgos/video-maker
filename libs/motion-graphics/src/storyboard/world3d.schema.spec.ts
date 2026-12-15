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
  it('accept a tv that turns on with the Easy Pro plugged in and a wall whose screens differ until the promo is published', () => {
    const plugScene = { id: 'hdmi', kind: 'world3d', vo: 'Lo enchufás al HDMI y arranca sola.', props: { title: 'Al HDMI', set: 'studio', shot: 'plug-in', objects: [{ kind: 'tv', plug: true, screen: { kind: 'promo', headline: '2x1' } }] } };
    const publishScene = {
      id: 'publicar',
      kind: 'world3d',
      vo: 'Publicás una vez y llega a todos tus locales.',
      props: {
        title: 'Una vez',
        set: 'store',
        shot: 'hand-off',
        objects: [
          { kind: 'laptop', screen: { kind: 'publish', headline: '2x1', button: 'Publicar en 30 locales', done: 'Publicada' } },
          { kind: 'screen-wall', screen: { kind: 'promo', headline: '2x1' }, cells: [{ kind: 'promo', headline: '-20%' }, { kind: 'off' }] },
        ],
      },
    };
    const chatScene = { id: 'grupo', kind: 'world3d', vo: 'Y el grupo explota de mensajes.', props: { title: 'Mil mensajes', set: 'office', shot: 'hero-object', objects: [{ kind: 'phone', screen: { kind: 'chat', title: 'Franquiciados', messages: [{ name: 'Local 7', text: '¿Cuál promo?' }, { name: 'Local 22', text: 'No me llegó' }], unread: '×29' } }] } };
    const oldTv = { id: 'tele', kind: 'world3d', vo: '¿Una tele que no usás?', props: { title: 'Sin usar', set: 'store', shot: 'dolly-in', objects: [{ kind: 'tv', power: 'turn-on', screen: { kind: 'promo', headline: 'Oferta' } }] } };
    const parsed = parseMotionStoryboard(storyboard([plugScene, publishScene, chatScene, oldTv]));
    expect(parsed.scenes.map((scene) => scene.kind)).toEqual(['world3d', 'world3d', 'world3d', 'world3d']);
  });

  it('accept the AI that builds a promo on the phone and hands it off to the tv', () => {
    const parsed = parseMotionStoryboard(storyboard([aiPromoScene, menuScene]));
    expect(parsed.scenes[0]?.kind).toBe('world3d');
  });

  it('reject a food illustration the engine cannot draw', () => {
    const wrongIcon = { ...menuScene, props: { ...menuScene.props, objects: [{ kind: 'tv', screen: { kind: 'menu', pages: [{ name: 'Desayuno', rows: [{ text: 'Mate', icon: 'mate' }] }] } }] } };
    expect(() => parseMotionStoryboard(storyboard([wrongIcon, menuScene]))).toThrow();
  });
});

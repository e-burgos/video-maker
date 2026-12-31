import { describe, expect, it } from 'vitest';

import { testBrand } from '../__fixtures__/catalog-storyboard';
import type { MotionStoryboardScene } from '../storyboard/motion-storyboard.schema';
import { MotionSceneSchema } from '../storyboard/motion-storyboard.schema';
import { renderScene } from './render-scene';

const ctx = {
  brand: testBrand,
  format: '9:16' as const,
  imageUrl: (ref: string) => ref,
};
const render = (kind: MotionStoryboardScene['kind'], props: object): string =>
  renderScene(
    MotionSceneSchema.parse({
      id: 'escena',
      vo: 'Turnos y presupuestos.',
      kind,
      props,
    }),
    ctx,
  );
const backdrop = { image: 'images/ficha.png', frame: 'phone' };

describe('product on screen', () => {
  it.each([
    ['hook', { lines: [{ title: 'Les gusta' }] }],
    ['brand-reveal', { tagline: 'Tu web vende' }],
    ['cta', { button: 'Pedí tu demo' }],
  ] as const)(
    'puts the product under the text of %s only when asked',
    (kind, props) => {
      expect(render(kind, { ...props, backdrop })).toMatch(
        /with-backdrop.*mg-backdrop phone.*images\/ficha\.png/su,
      );
      expect(render(kind, props)).not.toContain('backdrop');
    },
  );

  it('frames the product as a photo by default', () => {
    expect(
      render('cta', {
        button: 'Pedí tu demo',
        backdrop: { image: 'images/foto.jpg' },
      }),
    ).toContain('mg-backdrop photo');
  });

  it('changes the capture on the spoken word and shows no pointer without steps', () => {
    const html = render('ui-walkthrough', {
      title: 'Todo junto',
      note: 'Con tu clave.',
      image: 'images/turnos.png',
      swaps: [{ image: 'images/presupuestos.png', cue: 'presupuestos' }],
      steps: [],
    });
    expect(html).toContain('class="mg-ui-swap" src="images/presupuestos.png"');
    expect(html).toContain('data-cue="presupuestos"');
    expect(html).toContain('<p class="mg-ui-note">Con tu clave.</p>');
    expect(html).not.toContain('data-ui-cursor');
  });
});

import { describe, expect, it } from 'vitest';

import { ANIMATION_NAMES, VisualSchema } from '../storyboard/motion-storyboard.schema';
import { animationVisual } from './animations';
import { headline, screenInner, visual } from './scene-html';
import type { SceneContext } from './scene-html';
import { testBrand } from '../__fixtures__/catalog-storyboard';

const ctx: SceneContext = { brand: testBrand, format: '9:16', imageUrl: (ref) => ref };

describe('animation visuals', () => {
  it('renders every animation name the schema accepts', () => {
    for (const name of ANIMATION_NAMES) {
      const html = animationVisual(name, undefined);
      expect(html).toContain(`class="mg-anim ${name}"`);
      expect(html).toContain('data-at=');
    }
  });

  it('times every part of an animation on its cue when there is one', () => {
    const html = animationVisual('delivery', 'retiro');
    expect(html).toContain('data-anim="drive" data-cue="retiro"');
    expect(html).toContain('data-anim="pop" data-cue="retiro" data-after="1.55"');
    expect(html).not.toContain('data-at=');
  });

  it('types an example domain and moves the order card by a fixed step', () => {
    expect(animationVisual('domain', undefined)).toContain('data-text="www.tunegocio.com.ar"');
    expect(animationVisual('orders', 'pedidos')).toContain('data-anim="advance" data-cue="pedidos" data-after="0.4" data-parallel="1" data-step="200"');
  });
  it('marks the screen mockups so a vertical frame stretches them instead of scaling', () => {
    expect(visual({ kind: 'animation', name: 'publish' }, ctx)).toContain('class="mg-anim-fit mockup"');
    expect(visual({ kind: 'animation', name: 'domain' }, ctx)).toContain('class="mg-anim-fit mockup"');
    expect(visual({ kind: 'animation', name: 'delivery' }, ctx)).toContain('class="mg-anim-fit"');
  });
});

describe('screen animations', () => {
  it('turns the old screen on after its cue and leaves it dusty before', () => {
    const html = animationVisual('old-screen', 'vender');
    expect(html).toContain('data-anim="power-on" data-cue="vender" data-after="1.2"');
    expect(html.match(/data-anim="dust"/gu)).toHaveLength(6);
  });

  it('marks the HDMI port in red, plugs the player in and only then turns the screen around', () => {
    const html = animationVisual('hdmi-plug', 'HDMI');
    expect(html).toContain('class="hdmi-mark" data-anim="pop" data-cue="HDMI" data-after="0.3"');
    expect(html).toContain('data-anim="plug" data-cue="HDMI" data-after="0.9"');
    expect(html).toContain('data-anim="flip" data-cue="HDMI" data-after="2.45"');
    expect(html.indexOf('data-anim="flip"')).toBeLessThan(html.indexOf('data-anim="plug"'));
  });
});

describe('ai design', () => {
  it('types the request and paints the piece in layers on a screen that settles in perspective', () => {
    const html = animationVisual('ai-design', undefined);
    expect(html).toContain('data-text="Promo 2x1 en helados para el finde"');
    expect(html).toContain('data-anim="settle"');
    expect(html.match(/data-anim="drop"/gu)).toHaveLength(4);
    expect(html.indexOf('data-anim="scan"')).toBeGreaterThan(html.indexOf('class="sticker"'));
  });
});

describe('animation labels and motif', () => {
  it('replaces the ice-cream promo with the texts of the storyboard', () => {
    const html = animationVisual('hdmi-plug', 'HDMI', { labels: { kicker: 'TURNOS ONLINE', headline: '24/7', detail: 'desde el celular' } });
    expect(html).toContain('TURNOS ONLINE');
    expect(html).toContain('24/7');
    expect(html).not.toContain('en helados');
  });

  it('keeps the default texts that the storyboard leaves out', () => {
    const html = animationVisual('old-screen', undefined, { labels: { offText: 'APAGADA' } });
    expect(html).toContain('APAGADA');
    expect(html).toContain('PROMO DE HOY');
  });

  it('paints the motif image instead of the ice cream', () => {
    const html = animationVisual('ai-design', undefined, { labels: { prompt: 'Anteojos de sol 30% off' }, motifUrl: 'media/x/images/lentes.png' });
    expect(html).toContain('class="motif" src="media/x/images/lentes.png"');
    expect(html).toContain('data-text="Anteojos de sol 30% off"');
    expect(html.match(/data-anim="drop"/gu)).toBeNull();
  });

  it('escapes the texts', () => {
    expect(animationVisual('old-screen', undefined, { labels: { headline: '<b>x</b>' } })).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
});

describe('scrolling captures', () => {
  it('scrolls an image screen only when asked', () => {
    expect(screenInner({ type: 'image', src: 'images/a.png', scroll: true }, ctx, undefined)).toContain('class="mg-screen image scroll"');
    expect(screenInner({ type: 'image', src: 'images/a.png', scroll: true }, ctx, undefined)).toContain('data-anim="scroll" data-at="0.6"');
    expect(screenInner({ type: 'image', src: 'images/a.png' }, ctx, undefined)).not.toContain('data-anim="scroll"');
  });

  it('shows the same site on a monitor, a tablet and a phone, scrolling one after the other', () => {
    const parsed = VisualSchema.parse({ kind: 'devices', images: ['images/d.png', 'images/t.png', 'images/p.png'], scroll: true });
    const html = visual(parsed, ctx);
    expect(html).toMatch(/mg-monitor[\s\S]*images\/d\.png[\s\S]*mg-tablet[\s\S]*images\/t\.png[\s\S]*mg-phone[\s\S]*images\/p\.png/u);
    expect(html.match(/data-anim="scroll"/gu)).toHaveLength(3);
    expect(html).toContain('data-at="1.05"');
    expect(visual({ kind: 'devices', images: ['images/d.png', 'images/t.png', 'images/p.png'] }, ctx)).not.toContain('data-anim="scroll"');
  });
});

describe('accent color per element', () => {
  it('marks the accent words with the color the storyboard picks', () => {
    expect(headline('Tu pantalla', 'trabaja sola', '', undefined, 'highlight')).toContain('<span class="mg-grad highlight">');
    expect(headline('Tu pantalla', 'trabaja sola', '', undefined, 'brand')).toContain('<span class="mg-grad brand">');
    expect(headline('Tu pantalla', 'trabaja sola')).toContain('<span class="mg-grad">');
  });
});

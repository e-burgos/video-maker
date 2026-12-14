import { describe, expect, it } from 'vitest';

import { catalogStoryboard, testBrand } from '../__fixtures__/catalog-storyboard';
import { MotionStudioError } from '../errors/motion-studio-error';
import { ICON_NAMES } from '../storyboard/motion-storyboard.schema';
import { ICON_PATHS, iconSprite } from './icons';
import { renderScene } from './render-scene';
import { animAttrs, esc, headline, promo, screenInner } from './scene-html';
import type { SceneContext } from './scene-html';

const ctx: SceneContext = { brand: testBrand, format: '16:9', imageUrl: (ref) => (ref.startsWith('brand:') ? `assets/brand/${ref.slice(6)}` : ref) };
const scene = (id: string) => {
  const found = catalogStoryboard.scenes.find((s) => s.id === id);
  if (!found) throw new Error(id);
  return found;
};
const html = (id: string, c: SceneContext = ctx) => renderScene(scene(id), c);

describe('scene html helpers', () => {
  it('escapes text and serializes animation attributes', () => {
    expect(esc(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
    expect(animAttrs(null)).toBe('');
    expect(animAttrs({ anim: 'rise', cue: 'hola', at: 1, beat: 2, dur: 0.5, after: 0.2, parallel: true, extra: { to: 3 } })).toBe(
      ' data-anim="rise" data-cue="hola" data-at="1" data-beat="2" data-dur="0.5" data-after="0.2" data-parallel="1" data-to="3"',
    );
  });

  it('ships a sprite path for every icon the schema accepts', () => {
    expect(Object.keys(ICON_PATHS).sort()).toEqual([...ICON_NAMES].sort());
    expect(iconSprite()).toContain('<symbol id="i-wifi"');
  });

  it('times list screen extras on the cue or on beats when there is no cue', () => {
    const list = { type: 'list' as const, title: 'Redes', items: ['A'], select: 0, field: 'Clave', button: 'Ir' };
    expect(screenInner(list, ctx, 'red')).toContain('data-cue="red" data-after="2.4"');
    expect(screenInner(list, ctx, undefined)).toContain('data-beat="6"');
  });
});

describe('promo', () => {
  it('shrinks the big promo text by length so a long offer stays inside its card', () => {
    expect(promo(undefined, '2x1', undefined)).toContain('<span class="b">2x1</span>');
    expect(promo(undefined, '-20 %', undefined)).toContain('<span class="b">');
    expect(promo(undefined, 'Merienda', undefined)).toContain('<span class="b fit-mid">');
    expect(promo(undefined, '2×1 Medialunas', undefined)).toContain('<span class="b fit-long">');
  });
});

describe('headline', () => {
  it('keeps hyphenated words on one line', () => {
    expect(headline('Configurá el Wi-Fi', 'desde el celular-app')).toBe('<h2 class="mg-h " data-anim="rise"><span class="mg-h-title">Configurá el Wi\u2011Fi</span> <span class="mg-grad">desde el celular\u2011app</span></h2>');
  });
});

describe('renderScene', () => {
  it('renders every scene of the catalog fixture', () => {
    for (const s of catalogStoryboard.scenes) expect(renderScene(s, ctx)).toMatch(/class="mg-frame( ui)?"/u);
  });

  it('hook swaps the first line out when the second is spoken and turns the screen off on its cue', () => {
    const out = html('hook');
    expect(out).toContain('data-anim="hide" data-cue="promo" data-after="-0.25"');
    expect(out).toContain('data-anim="swap" data-cue="apagada"');
    expect(out).toContain('<div class="mg-stamp" data-anim="pop" data-cue="vencida">VENCIDA</div>');
    expect(html('hook-solo')).not.toContain('mg-swap-stack');
  });

  it('problem strikes cards only when asked', () => {
    expect(html('pain')).toContain('data-anim="strike"');
    expect(html('pain-soft')).not.toContain('mg-strike');
  });

  it('brand reveal and cta fall back to the brand tagline and url', () => {
    expect(html('reveal')).toContain('<span class="mg-h-title">Todo bajo control.</span> <span class="mg-grad">Con IA.</span>');
    expect(html('reveal-own')).toContain('<span class="mg-h-title">Otra frase</span> <span class="mg-grad">propia</span>');
    expect(html('cta')).toContain('acme.test');
    expect(html('cta')).toContain('data-anim="glow" data-cue="cotización"');
    expect(html('cta-own')).toContain('otro.test');
    expect(html('cta-own')).toContain('data-at="2.5"');
  });

  it('feature picks a chip icon from its tone and lays out with or without a visual', () => {
    const out = html('feature');
    expect(out).toContain('mg-chip lg ok');
    expect(out).toContain('#i-x');
    expect(out).toContain('#i-alert');
    expect(out).toContain('#i-zap');
    expect(out).toContain('src="images/foto.jpg"');
    expect(html('feature-plain')).not.toContain('mg-split');
  });

  it('remote update ties every screen and link to the publish cue, or to beats without it', () => {
    expect(html('remote').match(/data-cue="celular"/gu)?.length).toBeGreaterThan(5);
    expect(html('remote-beat')).toContain('data-beat="4"');
  });

  it('schedule places blocks on the hour axis', () => {
    const out = html('schedule');
    expect(out).toContain('left:0.00%;width:calc(23.53% - 6px);transform-origin');
    expect(out).toContain('mg-block tone-');
    expect(out).toMatch(/class="mg-block [^"]* row-1"/u);
    expect(out).toContain('data-anim="select" data-cue="día"');
    expect(html('schedule-min')).not.toContain('mg-days');
  });

  it('dashboard counts up and flips the failing row on the alert cue', () => {
    expect(html('dash')).toContain('data-anim="count" data-cue="línea" data-parallel="1" data-to="2"');
    expect(html('dash')).toContain('Sin conexión');
    expect(html('dash-beat')).toContain('data-beat="8"');
    expect(html('dash-ok')).not.toContain('mg-alert');
  });

  it('ai generate shows an image or a promo result', () => {
    expect(html('ai')).toContain('assets/brand/local');
    expect(html('ai-promo')).toContain('tone-teal');
    expect(html('ai-promo')).toContain('Generar imagen');
  });

  it('context draws radar pins only when there is a radar', () => {
    expect(html('context').match(/class="mg-pin" /gu)?.length).toBe(3);
    expect(html('context-flat')).not.toContain('mg-radar');
  });

  it('suggestion highlights the accent only when it is part of the text', () => {
    expect(html('suggest')).toContain('<span class="mg-grad">promo de lluvia</span>');
    expect(html('suggest-plain')).not.toContain('mg-grad');
    expect(html('suggest-plain')).toContain('data-beat="10"');
  });

  it('projects every screen state onto the tilted device screen with a homography', () => {
    const out = html('product');
    expect(out).toContain('class="mg-device-screen perspective"');
    expect(out).toMatch(/transform:matrix3d\(/u);
    expect(out).toContain('data-anim="swap" data-cue="todo"');
    expect(out).not.toContain('skewY(6deg)');
    expect(html('product-box')).not.toContain('mg-device-screen');
  });

  it('falls back to the clipped screen for a device without an aspect ratio', () => {
    const list = { type: 'list' as const, title: 'Redes', items: ['Local'], select: 0 };
    const product = scene('product');
    const onFlat = renderScene({ ...product, props: { ...product.props, visual: { kind: 'device', device: 'flat', states: [{ screen: list }] } } } as never, ctx);
    expect(onFlat).toContain('clip-path:polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)');
    expect(onFlat).toContain('transform:skewY(0deg) rotate(0deg)');
    expect(html('product-flat')).toContain('skewY(0deg) rotate(0deg)');
  });

  it('puts a light plate behind a dark device so it does not vanish on the dark background', () => {
    const product = scene('product-box');
    const onDark = renderScene({ ...product, props: { ...product.props, visual: { kind: 'device', device: 'dark' } } } as never, ctx);
    expect(onDark).toContain('class="mg-device plate"');
    expect(html('product-box')).not.toContain('plate');
    const wiring = renderScene({ id: 'w', kind: 'connections', vo: 'Cables', props: { title: 'Cables', device: 'dark', links: [{ to: 'tv', label: 'HDMI' }] } } as never, ctx);
    expect(wiring).toContain('class="dev plate"');
  });

  it('device visuals fail when the brand lacks the device', () => {
    const missing = { ...scene('product-box'), props: { name: 'X', text: 'Y', visual: { kind: 'device' as const, device: 'nope' } } };
    expect(() => renderScene(missing as never, ctx)).toThrow(MotionStudioError);
  });

  it('gallery adapts to the number of images', () => {
    expect(html('gallery')).toContain('mg-gallery n3');
    expect(html('gallery-bare')).not.toContain('mg-label');
  });

  it('step renders phone, tablet and plain variants', () => {
    expect(html('step')).toContain('mg-phone');
    expect(html('step')).toContain('data-text="http://10.0.0.1"');
    expect(html('step-tablet')).toContain('mg-tablet');
    expect(html('step-bare')).not.toContain('mg-visual');
  });

  it('countdown and timer visuals', () => {
    expect(html('countdown').match(/<span>\d+<\/span>/gu)?.length).toBe(11);
    expect(html('countdown-icon')).toContain('#i-zap');
    expect(html('timer')).toContain('reintentando');
    expect(html('timer-bare')).not.toContain('mg-label');
    expect(html('icons')).toContain('#i-shield');
    expect(html('tv')).toContain('mg-tv');
  });

  it('connections draw cables from the device to the tv and each peer', () => {
    const out = html('conn');
    expect(out).toContain('data-from="#cx-dev" data-to="#cx-tv"');
    expect(out).toContain('class="cable teal"');
    expect(out).toContain('class="cable zinc"');
    expect(html('conn-ext')).toContain('assets/brand/img/flat.png');
    expect(() => renderScene({ ...scene('conn-tv'), props: { title: 'X', device: 'nope', links: [{ to: 'tv', label: 'HDMI' }] } } as never, ctx)).toThrow(/no device "nope"/u);
    expect(html('conn-tv')).toContain('SIN SEÑAL');
  });

  it('do-dont renders both cards', () => {
    expect(html('dd')).toContain('card bad');
    expect(html('dd')).toContain('card good');
  });

  describe('ui-walkthrough', () => {
    it('puts the capture in a browser frame with the url and a stepped overlay positioned by percentage', () => {
      const out = html('walk');
      expect(out).toContain('mg-ui-device browser');
      expect(out).toContain('<span class="mg-ui-url">acme.test/grupos</span>');
      expect(out).toContain('<img src="images/foto.jpg" alt="" />');
      expect(out).toContain('class="mg-ui-type" style="left:30%;top:40%;width:40%;height:8%"');
      expect(out).toContain('data-text="Sucursal Centro"');
      expect(out).toContain('class="mg-ui-highlight" style="left:10%;top:60%;width:30%;height:10%"');
      expect(out).toContain('class="mg-ui-anchor" style="left:90%;top:90%"');
      expect(out).toContain('with-title');
    });

    it('anchors steps to their cue, then to seconds, then spreads the rest over the scene', () => {
      const out = html('walk');
      expect(out).toContain('data-ui-step="move" data-anim="ui-mark" data-parallel="1" data-slot="0" data-count="6"');
      expect(out).toContain('data-ui-step="click" data-anim="ui-click" data-cue="grupo"');
      expect(out).toContain('data-ui-step="highlight" data-anim="ui-highlight" data-at="6"');
      expect(out).not.toMatch(/data-ui-step="click"[^>]*data-slot/u);
    });

    it('sends the cursor to the click, the field and the highlighted box but not to the zoom', () => {
      const out = html('walk');
      expect(out).toContain('data-ui-step="click" data-anim="ui-click" data-cue="grupo" data-parallel="1" data-px="0.8" data-py="0.1"');
      expect(out).toContain('data-px="0.34" data-py="0.44" data-text="Sucursal Centro"');
      expect(out).toContain('data-px="0.25" data-py="0.65"');
      expect(out).toMatch(/data-ui-step="zoom"(?![^>]*data-px)/u);
      expect(out).toContain('<svg class="mg-ui-cursor"');
    });

    it('zooms into the region with a capped scale, or twice around a bare point', () => {
      const out = html('walk');
      expect(out).toContain('data-scale="3" data-cx="0.625" data-cy="0.6"');
      expect(html('walk-phone')).toContain('data-scale="2" data-cx="0.4" data-cy="0.6"');
    });

    it('resolves box names against the boxes of the scene: areas cover the box, points go to its center', () => {
      const base = scene('walk');
      if (base.kind !== 'ui-walkthrough') throw new Error('walk');
      const boxes = [{ name: 'Plan Propio', x: 0.2, y: 0.4, w: 0.3, h: 0.1 }];
      const out = renderScene({ ...base, props: { ...base.props, boxes, steps: [{ action: 'highlight', box: 'Plan Propio' }, { action: 'click', box: 'Plan Propio' }, { action: 'zoom', box: 'Plan Propio' }] } }, ctx);
      expect(out).toContain('class="mg-ui-highlight" style="left:20%;top:40%;width:30%;height:10%"');
      expect(out).toContain('class="mg-ui-click" style="left:35%;top:45%"');
      expect(out).toContain('data-cx="0.35" data-cy="0.45"');
    });

    it('fails with the box name when a step points at a box the scene does not have', () => {
      const base = scene('walk');
      if (base.kind !== 'ui-walkthrough') throw new Error('walk');
      expect(() => renderScene({ ...base, props: { ...base.props, steps: [{ action: 'highlight', box: 'Fantasma' }] } }, ctx)).toThrow(/box "Fantasma"/u);
    });

    describe('follow-the-action camera', () => {
      const base = () => {
        const found = scene('walk');
        if (found.kind !== 'ui-walkthrough') throw new Error('walk');
        return found;
      };
      const withSteps = (steps: unknown[], extra: Record<string, unknown> = {}) => renderScene({ ...base(), props: { ...base().props, steps, ...extra } } as Parameters<typeof renderScene>[0], ctx);
      const farSteps = [{ action: 'highlight', x: 0.1, y: 0.1, w: 0.1, h: 0.08 }, { action: 'click', x: 0.8, y: 0.8 }];

      it('gives every step its own keyframe and marks the scene for the camera', () => {
        const out = withSteps(farSteps);
        expect(out).toContain('data-ui-autocamera="1" data-anim="ui-autocamera"');
        expect(out).toMatch(/data-ui-step="highlight"[^>]*data-cam-scale="2.2222" data-cam-cx="0.225" data-cam-cy="0.225"/u);
        expect(out).toMatch(/data-ui-step="click"[^>]*data-cam-scale="2.2222" data-cam-cx="0.775" data-cam-cy="0.775"/u);
      });

      it('shares one keyframe between steps whose regions overlap strongly', () => {
        const out = withSteps([{ action: 'highlight', x: 0.4, y: 0.4, w: 0.1, h: 0.08 }, { action: 'click', x: 0.45, y: 0.45 }]);
        const keys = [...out.matchAll(/data-cam-scale="([\d.]+)" data-cam-cx="([\d.]+)" data-cam-cy="([\d.]+)"/gu)].map((m) => m.slice(1).join('|'));
        expect(keys).toHaveLength(2);
        expect(keys[0]).toBe(keys[1]);
      });

      it('shows the full capture for a step that needs most of it, and skips the camera when nothing zooms', () => {
        const out = withSteps([{ action: 'highlight', x: 0.05, y: 0.1, w: 0.9, h: 0.1 }, { action: 'click', x: 0.5, y: 0.8 }]);
        expect(out).toMatch(/data-ui-step="highlight"[^>]*data-cam-scale="1" data-cam-cx="0.5"/u);
        expect(withSteps([{ action: 'highlight', x: 0.05, y: 0.1, w: 0.9, h: 0.9 }])).not.toContain('data-ui-autocamera');
      });

      it('respects autoZoom false', () => {
        const out = withSteps(farSteps, { autoZoom: false });
        expect(out).not.toContain('data-ui-autocamera');
        expect(out).not.toContain('data-cam-scale');
      });

      it('lets an explicit zoom step take over', () => {
        const out = withSteps([...farSteps, { action: 'zoom', x: 0.4, y: 0.4, w: 0.2, h: 0.2 }]);
        expect(out).not.toContain('data-ui-autocamera');
        expect(out).toContain('data-ui-step="zoom"');
      });

      it('keeps the cursor waypoints in capture fractions and wraps callout text in a body that can be counter-scaled', () => {
        const out = withSteps([...farSteps, { action: 'callout', x: 0.5, y: 0.5, text: 'Ojo' }]);
        expect(out).toContain('data-px="0.8" data-py="0.8"');
        expect(out).toContain('<div class="mg-ui-bubble h-mid v-above"><div class="mg-ui-bubble-body">Ojo</div></div>');
      });

      it('marks the frame of interface scenes so the stage can be larger', () => {
        expect(html('walk')).toContain('class="mg-frame ui"');
      });
    });

    it('places the callout bubble away from the edges of the capture', () => {
      expect(html('walk')).toContain('mg-ui-bubble h-end v-above');
      expect(html('walk-phone')).toContain('mg-ui-bubble h-mid v-below');
    });

    it('uses a phone bezel without a browser bar or title when asked', () => {
      const out = html('walk-phone');
      expect(out).toContain('mg-ui-device phone');
      expect(out).not.toContain('mg-ui-bar');
      expect(out).toContain('no-title');
      expect(out).not.toContain('<h2');
      expect(out).toContain('assets/brand/local');
    });
  });
});

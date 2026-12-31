import { beforeAll, describe, expect, it, vi } from 'vitest';

type Size = { width: number; height: number };
type View = { scale: number; x: number; y: number };
let wholeView: (img: Size, w: number, h: number) => View;

const canvasProbe = () => ({ getContext: () => ({ fillStyle: '' }) });

beforeAll(async () => {
  vi.stubGlobal('document', { getElementById: () => null, createElement: canvasProbe });
  ({ wholeView } = await import('../../assets/runtime/world3d-captura.js'));
});

const fitsInside = (img: Size, w: number, h: number) => {
  const view = wholeView(img, w, h);
  return {
    view,
    left: view.x,
    top: view.y,
    right: w - (view.x + img.width * view.scale),
    bottom: h - (view.y + img.height * view.scale),
  };
};

describe('wholeView de la captura', () => {
  it('muestra la web entera con margen aunque su proporción se parezca a la pantalla', () => {
    const { left, right, top, bottom } = fitsInside({ width: 1440, height: 900 }, 1600, 900);
    expect(Math.min(left, right, top, bottom)).toBeGreaterThan(0);
  });

  it('no recorta los costados de una captura más ancha que la pantalla', () => {
    const { left, right } = fitsInside({ width: 1920, height: 1000 }, 1600, 1000);
    expect(left).toBeGreaterThan(0);
    expect(right).toBeGreaterThan(0);
  });

  it('centra la captura en la pantalla', () => {
    const { left, right, top, bottom } = fitsInside({ width: 1280, height: 800 }, 1600, 1000);
    expect(left).toBeCloseTo(right, 5);
    expect(top).toBeCloseTo(bottom, 5);
  });
});

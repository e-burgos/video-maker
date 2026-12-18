import { ACCENT, clamp01, easeInOut, easeOut, font, lerp, window01 } from './world3d-kit.js';
import { fitFont, roundRect } from './world3d-draw.js';

const FADE = 0.35;
const BACKDROP = '#0b1020';
let imageOf = () => null;

export function useCapturaImages(lookup) {
  imageOf = lookup;
}

function screensOf(spec) {
  if (!spec || typeof spec !== 'object') return [];
  return [spec.screen, spec.flip, spec.before, ...(spec.cells || [])].filter(Boolean);
}

export function collectCapturaImages(scenes) {
  const found = new Set();
  (scenes || []).forEach((scene) => {
    [...(scene.objects || []), ...(scene.stations || [])]
      .flatMap(screensOf)
      .filter((screen) => screen.kind === 'captura')
      .forEach((screen) => screen.shots.forEach((shot) => found.add(shot.image)));
  });
  return [...found];
}

export function capturaTimeline(screen, dur) {
  const count = screen.shots.length;
  const slot = dur / count;
  return screen.shots.map((shot, i) => ({ shot, from: i * slot, to: (i + 1) * slot }));
}

function baseView(img, w, h) {
  const imageAspect = img.width / img.height;
  const screenAspect = w / h;
  const ratio = imageAspect / screenAspect;
  if (ratio > 1.3 || ratio < 1 / 1.3) {
    const scale = Math.min(w / img.width, h / img.height);
    return { scale, x: (w - img.width * scale) / 2, y: (h - img.height * scale) / 2 };
  }
  const scale = Math.max(w / img.width, h / img.height);
  return { scale, x: (w - img.width * scale) / 2, y: (h - img.height * scale) / 2 };
}

function focusView(img, w, h, focus) {
  const fw = focus.w * img.width;
  const fh = focus.h * img.height;
  const scale = Math.min(w / fw, h / fh);
  const cx = (focus.x + focus.w / 2) * img.width;
  const cy = (focus.y + focus.h / 2) * img.height;
  const x = clampOffset(w / 2 - cx * scale, w, img.width * scale);
  const y = clampOffset(h / 2 - cy * scale, h, img.height * scale);
  return { scale, x, y };
}

function clampOffset(offset, screenSize, drawnSize) {
  if (drawnSize <= screenSize) return (screenSize - drawnSize) / 2;
  return Math.min(0, Math.max(screenSize - drawnSize, offset));
}

function viewAt(img, w, h, shot, p) {
  const base = baseView(img, w, h);
  if (!shot.focus) return base;
  const zoom = easeInOut(clamp01((p - 0.12) / 0.5));
  const target = focusView(img, w, h, shot.focus);
  return { scale: lerp(base.scale, target.scale, zoom), x: lerp(base.x, target.x, zoom), y: lerp(base.y, target.y, zoom) };
}

function drawShot(ctx, w, h, shot, p) {
  const img = imageOf(shot.image);
  if (!img) {
    roundRect(ctx, 0, 0, w, h, 0, BACKDROP);
    return null;
  }
  const view = viewAt(img, w, h, shot, p);
  ctx.fillStyle = BACKDROP;
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, view.x, view.y, img.width * view.scale, img.height * view.scale);
  return { img, view };
}

function drawPointer(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = size * 0.08;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(size * 0.28, size * 0.74);
  ctx.lineTo(size * 0.5, size * 1.12);
  ctx.lineTo(size * 0.64, size * 1.04);
  ctx.lineTo(size * 0.44, size * 0.68);
  ctx.lineTo(size * 0.78, size * 0.66);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTap(ctx, w, h, drawn, shot, p) {
  if (!shot.tap || !drawn) return;
  const { img, view } = drawn;
  const x = view.x + shot.tap.x * img.width * view.scale;
  const y = view.y + shot.tap.y * img.height * view.scale;
  const size = Math.min(w, h) * 0.07;
  const arrive = easeOut(window01(p, 0.3, 0.3));
  const px = lerp(w * 0.85, x, arrive);
  const py = lerp(h * 0.9, y, arrive);
  const press = window01(p, 0.62, 0.38);
  if (press > 0) {
    ctx.strokeStyle = ACCENT;
    ctx.globalAlpha = 1 - press;
    ctx.lineWidth = size * 0.12;
    ctx.beginPath();
    ctx.arc(x, y, size * (0.3 + press * 0.9), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  drawPointer(ctx, px, py, size);
}

function drawLabel(ctx, w, h, label, p) {
  if (!label) return;
  const show = easeOut(window01(p, 0.08, 0.2));
  if (show <= 0) return;
  const size = fitFont(ctx, label, 700, h * 0.065, w * 0.7);
  ctx.font = font(700, size);
  const padX = size * 0.7;
  const boxW = ctx.measureText(label).width + padX * 2;
  const boxH = size * 1.8;
  const x = w * 0.04;
  const y = h - boxH - h * 0.05 + (1 - show) * h * 0.05;
  ctx.globalAlpha = show;
  roundRect(ctx, x, y, boxW, boxH, boxH / 2, ACCENT);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + padX, y + boxH / 2);
  ctx.globalAlpha = 1;
}

function paintSlot(ctx, w, h, slot, t) {
  const p = clamp01((t - slot.from) / (slot.to - slot.from));
  const drawn = drawShot(ctx, w, h, slot.shot, p);
  drawTap(ctx, w, h, drawn, slot.shot, p);
  drawLabel(ctx, w, h, slot.shot.label, p);
}

export function capturaPainter(screen, dur) {
  const slots = capturaTimeline(screen, dur);
  const paint = (ctx, w, h, t) => {
    const found = slots.findIndex((slot) => t < slot.to);
    const index = found === -1 ? slots.length - 1 : found;
    const current = slots[index];
    paintSlot(ctx, w, h, current, t);
    const previous = slots[index - 1];
    const fade = previous ? 1 - window01(t, current.from, FADE) : 0;
    if (fade <= 0) return;
    ctx.globalAlpha = fade;
    paintSlot(ctx, w, h, previous, previous.to);
    ctx.globalAlpha = 1;
  };
  return Object.assign(paint, { switches: slots.map((slot) => slot.from) });
}

import { font, lerp } from './world3d-kit.js';

export const roundRect = (ctx, x, y, w, h, r, fill) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
};

export function fitFont(ctx, text, weight, size, maxWidth) {
  let current = size;
  ctx.font = font(weight, current);
  while (current > 10 && ctx.measureText(text).width > maxWidth) {
    current *= 0.93;
    ctx.font = font(weight, current);
  }
  return current;
}

export function wrapText(ctx, text, maxWidth) {
  return String(text).split(' ').reduce((lines, word) => {
    const last = lines[lines.length - 1];
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= maxWidth) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
    return lines;
  }, []);
}

export function starburst(ctx, x, y, r, rotation, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = fill;
  ctx.beginPath();
  const points = 16;
  for (let k = 0; k < points * 2; k += 1) {
    const rr = k % 2 === 0 ? r : r * 0.82;
    const a = (k * Math.PI) / points;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function sparkle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

export function shine(ctx, w, h, t, period = 2.6) {
  const p = (t % period) / period;
  const x = lerp(-0.4, 1.4, p) * w;
  const g = ctx.createLinearGradient(x - w * 0.15, 0, x + w * 0.15, h * 0.3);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function texture(ctx, w, h, alpha) {
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  for (let i = 0; i < 260; i += 1) ctx.fillRect((i * 97.3) % w, (i * 53.7) % h, 2, 2);
}

export function spotlight(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function withAlpha(hex, alpha) {
  const probe = document.createElement('canvas').getContext('2d');
  probe.fillStyle = hex;
  const value = probe.fillStyle;
  if (!value.startsWith('#')) return value;
  const n = parseInt(value.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

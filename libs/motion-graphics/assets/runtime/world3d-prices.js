import { ACCENT, HIGHLIGHT, easeOut, easeOutBack, font, lerp, window01 } from './world3d-kit.js';
import { circle, fitFont, roundRect, sparkle, texture } from './world3d-draw.js';

const NAVY = '#0b1730';
const NAVY_ROW = '#10203f';

export function priceEditTimeline(dur) {
  const k = Math.max(0.75, Math.min(1.3, dur / 6));
  const editStart = 0.4 * k;
  const editEnd = editStart + 0.9 * k;
  const press = editEnd + 0.45 * k;
  return { editStart, editEnd, press, publish: press + 0.25 };
}

export function changeMoment(screen, world, dur) {
  if (!screen.change) return null;
  return world.publishAt ?? dur * 0.5;
}

function header(ctx, w, h, title, badge) {
  const bar = h * 0.15;
  roundRect(ctx, w * 0.04, h * 0.05, w * 0.92, bar, h * 0.03, ACCENT);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  fitFont(ctx, title.toUpperCase(), 900, bar * 0.46, w * 0.66);
  ctx.fillText(title.toUpperCase(), w * 0.08, h * 0.05 + bar / 2);
  if (!badge) return;
  ctx.textAlign = 'right';
  ctx.font = font(800, bar * 0.32);
  ctx.fillText(badge.toUpperCase(), w * 0.92, h * 0.05 + bar / 2);
  ctx.textAlign = 'left';
}

function priceRow(ctx, w, y, rowH, row, price, highlight) {
  if (highlight > 0) roundRect(ctx, w * 0.05, y + rowH * 0.06, w * 0.9, rowH * 0.88, rowH * 0.2, `rgba(14,165,233,${(0.35 * highlight).toFixed(3)})`);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = font(700, rowH * 0.46);
  ctx.fillText(row.text, w * 0.09, y + rowH / 2);
  ctx.textAlign = 'right';
  ctx.fillStyle = HIGHLIGHT;
  ctx.font = font(900, rowH * 0.5);
  ctx.fillText(price, w * 0.91, y + rowH / 2);
  ctx.textAlign = 'left';
}

function changedPrice(ctx, w, y, rowH, row, to, local) {
  const swap = easeOut(window01(local, 0.15, 0.35));
  priceRow(ctx, w, y, rowH, { text: row.text }, '', 1 - window01(local, 1.4, 0.6));
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = 1 - swap;
  ctx.fillStyle = HIGHLIGHT;
  ctx.font = font(900, rowH * 0.5);
  ctx.fillText(row.detail || '', w * 0.91, y + rowH / 2 - swap * rowH * 0.6);
  ctx.globalAlpha = swap;
  const pop = easeOutBack(window01(local, 0.15, 0.45));
  ctx.translate(w * 0.91, y + rowH / 2);
  ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
  ctx.fillText(to, 0, 0);
  ctx.restore();
  const glitter = window01(local, 0.2, 0.9);
  if (glitter <= 0 || glitter >= 1) return;
  [[0.72, -0.2], [0.95, 0.1], [0.82, 0.85]].forEach(([fx, fy], i) => sparkle(ctx, w * fx, y + rowH * fy, rowH * 0.22 * Math.sin(glitter * Math.PI) * (1 - i * 0.2), HIGHLIGHT));
}

export function paintPrices(ctx, w, h, screen, t, changeAt) {
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, w, h);
  header(ctx, w, h, screen.title || 'Nuestros precios', screen.badge ?? 'Hoy');
  const top = h * 0.24;
  const rowH = Math.min(h * 0.17, (h * 0.72) / screen.rows.length);
  screen.rows.forEach((row, i) => {
    const y = top + i * rowH;
    if (i % 2 === 0) roundRect(ctx, w * 0.05, y + rowH * 0.06, w * 0.9, rowH * 0.88, rowH * 0.2, NAVY_ROW);
    const changing = screen.change && screen.change.row === i && changeAt !== null && t >= changeAt;
    if (changing) changedPrice(ctx, w, y, rowH, row, screen.change.to, t - changeAt);
    else priceRow(ctx, w, y, rowH, row, row.detail || '', 0);
  });
}

function appBar(ctx, w, h, title) {
  roundRect(ctx, 0, 0, w, h * 0.13, 0, ACCENT);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.font = font(900, h * 0.034);
  ctx.fillText('DisplayAds', w * 0.07, h * 0.06);
  ctx.font = font(600, h * 0.022);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(title, w * 0.07, h * 0.1);
  circle(ctx, w * 0.9, h * 0.06, h * 0.012, '#4ade80');
}

function editField(ctx, w, y, rowH, row, value, active, caret) {
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#334155';
  ctx.font = font(600, rowH * 0.32);
  ctx.fillText(row.text, w * 0.08, y + rowH / 2);
  const box = { x: w * 0.5, y: y + rowH * 0.16, w: w * 0.42, h: rowH * 0.68 };
  roundRect(ctx, box.x, box.y, box.w, box.h, rowH * 0.12, '#ffffff');
  ctx.strokeStyle = active ? ACCENT : '#cbd5e1';
  ctx.lineWidth = active ? rowH * 0.05 : rowH * 0.025;
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, rowH * 0.12);
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = font(800, rowH * 0.34);
  ctx.textAlign = 'right';
  ctx.fillText(value, box.x + box.w - rowH * 0.18, y + rowH / 2);
  if (caret) ctx.fillRect(box.x + box.w - rowH * 0.14, y + rowH * 0.3, rowH * 0.035, rowH * 0.4);
  ctx.textAlign = 'left';
}

function typedValue(from, to, p) {
  if (p <= 0) return from;
  if (p < 0.35) return from.slice(0, Math.max(1, Math.round(from.length * (1 - p / 0.35))));
  return to.slice(0, Math.max(1, Math.round(to.length * ((p - 0.35) / 0.65))));
}

function pressButton(ctx, w, h, label, t, tl) {
  const done = t >= tl.publish;
  const bw = w * 0.84;
  const bh = h * 0.075;
  const press = 1 - 0.08 * Math.sin(window01(t, tl.press, 0.22) * Math.PI);
  ctx.save();
  ctx.translate(w / 2, h * 0.86);
  ctx.scale(press, press);
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2, done ? '#16a34a' : ACCENT);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, label, 800, bh * 0.42, bw * 0.86);
  ctx.fillText(label, 0, 2);
  ctx.restore();
  ctx.textAlign = 'left';
  const ripple = window01(t, tl.press, 0.5);
  if (ripple > 0 && ripple < 1) circle(ctx, w / 2, h * 0.86, bh * (0.3 + ripple * 1.4), `rgba(255,255,255,${(0.55 * (1 - ripple)).toFixed(3)})`);
}

export function paintPriceEdit(ctx, w, h, screen, t, dur) {
  const tl = priceEditTimeline(dur);
  ctx.fillStyle = '#f4f6fb';
  ctx.fillRect(0, 0, w, h);
  appBar(ctx, w, h, screen.title || 'Pantalla: Mostrador');
  const rowH = h * 0.1;
  const top = h * 0.17;
  const editing = window01(t, tl.editStart, tl.editEnd - tl.editStart);
  screen.rows.forEach((row, i) => {
    const target = screen.change.row === i;
    const value = target ? typedValue(row.detail || '', screen.change.to, editing) : row.detail || '';
    const active = target && t >= tl.editStart && t < tl.press;
    editField(ctx, w, top + i * rowH * 1.12, rowH, row, value, active, active && Math.floor(t * 3) % 2 === 0);
  });
  const done = t >= tl.publish;
  pressButton(ctx, w, h, done ? `✓ ${screen.done || 'Publicado'}` : screen.button || 'Publicar', t, tl);
}

export function paintReprintCard(ctx, w, h, screen, index) {
  ctx.fillStyle = '#fbfaf6';
  ctx.fillRect(0, 0, w, h);
  texture(ctx, w, h, 0.05);
  roundRect(ctx, 0, 0, w, h * 0.2, 0, '#dc2626');
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, (screen.title || 'Oferta').toUpperCase(), 900, h * 0.12, w * 0.86);
  ctx.fillText((screen.title || 'Oferta').toUpperCase(), w / 2, h * 0.1);
  ctx.fillStyle = '#111827';
  fitFont(ctx, screen.item, 700, h * 0.07, w * 0.86);
  ctx.fillText(screen.item, w / 2, h * 0.3);
  const old = screen.prices[index];
  const now = screen.prices[index + 1];
  const oldSize = fitFont(ctx, old, 900, h * 0.15, w * 0.8);
  ctx.fillText(old, w / 2, h * 0.46);
  const strike = ctx.measureText(old).width * 0.55;
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = oldSize * 0.12;
  ctx.beginPath();
  ctx.moveTo(w / 2 - strike, h * 0.47);
  ctx.lineTo(w / 2 + strike, h * 0.44);
  ctx.stroke();
  ctx.fillStyle = '#1d4ed8';
  ctx.save();
  ctx.translate(w / 2, h * 0.64);
  ctx.rotate(-0.04);
  fitFont(ctx, now, 900, h * 0.16, w * 0.8);
  ctx.fillText(now, 0, 0);
  ctx.restore();
  const stamp = `${screen.stamp || 'Reimpresión'} #${index + 1}`;
  ctx.font = font(800, h * 0.055);
  const sw = ctx.measureText(stamp).width + h * 0.08;
  roundRect(ctx, (w - sw) / 2, h * 0.8, sw, h * 0.09, h * 0.045, '#dc2626');
  ctx.fillStyle = '#ffffff';
  ctx.fillText(stamp, w / 2, h * 0.847);
  ctx.textAlign = 'left';
}

export function paintStale(ctx, w, h, screen) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#2a3140');
  bg.addColorStop(1, '#1a1f29');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, screen.text || 'Contenido viejo', 600, h * 0.11, w * 0.8);
  ctx.fillText(screen.text || 'Contenido viejo', w / 2, h / 2);
  ctx.textAlign = 'left';
}

export function paintPublishedCheck(ctx, w, h, label, local) {
  const pop = easeOutBack(window01(local, 0.35, 0.4));
  if (pop <= 0) return;
  const r = h * 0.085 * pop;
  const text = `✓ ${label}`;
  ctx.font = font(800, h * 0.075);
  const pw = ctx.measureText(text).width + h * 0.09;
  roundRect(ctx, w - pw - h * 0.05, h - h * 0.17, pw, r * 1.6, r * 0.8, '#16a34a');
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w - pw - h * 0.005, h - h * 0.17 + r * 0.8);
}

function chalkSide(ctx, w, h, rows) {
  const grad = ctx.createRadialGradient(w * 0.4, h * 0.35, 10, w * 0.5, h * 0.5, w);
  grad.addColorStop(0, '#2f4f3e');
  grad.addColorStop(1, '#1c3226');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  texture(ctx, w, h, 0.08);
  const rowH = Math.min(h * 0.17, (h * 0.72) / rows.length);
  rows.forEach((row, i) => {
    ctx.save();
    ctx.globalAlpha = 0.55 - (i % 2) * 0.15;
    ctx.fillStyle = '#f1f5f9';
    ctx.font = `italic ${font(500, rowH * 0.46)}`;
    ctx.textBaseline = 'middle';
    ctx.translate(0, h * 0.24 + rowH * (i + 0.5));
    ctx.rotate(-0.03 + i * 0.012);
    ctx.fillText(row.text, w * 0.09, 0);
    ctx.textAlign = 'right';
    ctx.fillText(row.detail || '', w * 0.91, 0);
    ctx.restore();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(w * 0.55, h * 0.3, w * 0.3, h * 0.05);
}

function cornerTag(ctx, x, y, h, text, fill, ink) {
  ctx.font = font(900, h * 0.06);
  const tw = ctx.measureText(text).width + h * 0.06;
  roundRect(ctx, x, y, tw, h * 0.09, h * 0.02, fill);
  ctx.fillStyle = ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + h * 0.03, y + h * 0.047);
  return tw;
}

export function paintBeforeAfter(ctx, w, h, screen, t, dur) {
  const sweep = easeOut(window01(t, dur * 0.12, dur * 0.5));
  const split = lerp(w * 0.97, w * 0.03, sweep);
  paintPrices(ctx, w, h, { title: screen.title, badge: '', rows: screen.rows }, t, null);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, split, h);
  ctx.clip();
  chalkSide(ctx, w, h, screen.before);
  ctx.restore();
  cornerTag(ctx, w * 0.03, h * 0.875, h, (screen.beforeLabel || 'Antes').toUpperCase(), 'rgba(0,0,0,0.6)', '#ffffff');
  const label = (screen.afterLabel || 'Ahora').toUpperCase();
  ctx.font = font(900, h * 0.06);
  cornerTag(ctx, w * 0.97 - ctx.measureText(label).width - h * 0.06, h * 0.875, h, label, HIGHLIGHT, '#1a1206');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(split - h * 0.006, 0, h * 0.012, h);
  circle(ctx, split, h / 2, h * 0.05, '#ffffff');
  ctx.fillStyle = NAVY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(900, h * 0.05);
  ctx.fillText('‹›', split, h / 2);
  ctx.textAlign = 'left';
}

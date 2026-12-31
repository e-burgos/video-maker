import { ACCENT, easeOut, easeOutBack, font, lerp, window01 } from './world3d-kit.js';
import { circle, fitFont, roundRect } from './world3d-draw.js';

const WHATSAPP = '#25d366';
const COLUMNS = ['Esf.', 'Cil.', 'Eje'];

export function fichaTimeline(screen, dur) {
  if (screen.filled) {
    const button = dur * 0.35;
    return { name: [0, 0], cells: [0, 0], add: 0, fields: [0, 0], status: dur * 0.25, button, press: button + dur * 0.2, publish: button + dur * 0.25 };
  }
  const closing = screen.status || screen.button;
  const end = closing ? dur * 0.62 : dur * 0.82;
  const fieldsSpan = screen.fields?.length ? (end - dur * 0.12) * 0.3 : 0;
  const cellsEnd = end - fieldsSpan;
  const status = closing ? dur * 0.68 : dur * 2;
  const button = dur * 0.72;
  return { name: [dur * 0.04, dur * 0.12], cells: [dur * 0.18, cellsEnd], add: cellsEnd, fields: [cellsEnd, end], status, button, press: button + dur * 0.12, publish: button + dur * 0.16 };
}

function typed(text, t, [from, to]) {
  if (to <= from) return t >= from ? text : '';
  const shown = Math.round(text.length * window01(t, from, to - from));
  return text.slice(0, shown);
}

function cellMoments(screen, tl) {
  const count = screen.rows.length * COLUMNS.length;
  const [from, to] = tl.cells;
  return Array.from({ length: count }, (_, i) => (to <= from ? from : from + ((to - from) * i) / count));
}

function paintHeader(ctx, s, pad, screen) {
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f172a';
  ctx.font = font(800, s * 0.06);
  ctx.fillText(screen.heading || 'Fichas', pad, pad + s * 0.03);
  ctx.fillStyle = '#64748b';
  ctx.font = font(500, s * 0.038);
  ctx.fillText(screen.subtitle || 'Ficha del cliente', pad, pad + s * 0.09);
}

function paintStatus(ctx, s, right, cy, screen, t, tl) {
  if (!screen.status) return 0;
  const ready = t >= tl.status;
  const pop = ready ? easeOutBack(window01(t, tl.status, 0.35)) : 1;
  const label = ready ? `✓ ${screen.status.to}` : screen.status.from;
  ctx.font = font(800, s * 0.036);
  const pw = ctx.measureText(label).width + s * 0.06;
  const ph = s * 0.07;
  ctx.save();
  ctx.translate(right - pw / 2, cy);
  ctx.scale(pop, pop);
  roundRect(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2, ready ? '#16a34a' : '#f59e0b');
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, 1);
  ctx.restore();
  ctx.textAlign = 'left';
  return pw + s * 0.03;
}

function paintClient(ctx, s, pad, y, width, screen, t, tl) {
  roundRect(ctx, pad, y, width, s * 0.14, s * 0.03, '#ffffff');
  circle(ctx, pad + s * 0.075, y + s * 0.07, s * 0.045, ACCENT);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = font(800, s * 0.045);
  ctx.fillText(screen.title.trim().charAt(0).toUpperCase(), pad + s * 0.075, y + s * 0.073);
  ctx.textAlign = 'left';
  const pillW = paintStatus(ctx, s, pad + width - s * 0.03, y + s * 0.07, screen, t, tl);
  const name = typed(screen.title, t, tl.name);
  const caret = name.length < screen.title.length && Math.floor(t * 3) % 2 === 0 ? '|' : '';
  ctx.fillStyle = '#0f172a';
  fitFont(ctx, name + caret || ' ', 800, s * 0.055, width - s * 0.2 - pillW);
  ctx.fillText(name + caret, pad + s * 0.15, y + s * 0.07);
}

function paintGrid(ctx, s, x, y, width, screen, t, tl) {
  const moments = cellMoments(screen, tl);
  const labelW = width * 0.22;
  const colW = (width - labelW) / COLUMNS.length;
  const rowH = s * 0.1;
  roundRect(ctx, x, y, width, rowH * (screen.rows.length + 1) + s * 0.02, s * 0.03, '#ffffff');
  ctx.fillStyle = '#64748b';
  ctx.font = font(700, s * 0.036);
  ctx.textAlign = 'center';
  ctx.fillStyle = ACCENT;
  ctx.fillText(screen.grid || 'Lejos', x + labelW / 2, y + rowH * 0.55);
  ctx.fillStyle = '#64748b';
  COLUMNS.forEach((column, c) => ctx.fillText(column, x + labelW + colW * (c + 0.5), y + rowH * 0.55));
  screen.rows.forEach((row, r) => {
    const cy = y + rowH * (r + 1.5);
    ctx.fillStyle = '#0f172a';
    ctx.font = font(800, s * 0.045);
    ctx.fillText(row.eye, x + labelW / 2, cy);
    [row.sph, row.cyl, row.axis].forEach((value, c) => {
      const cx = x + labelW + colW * (c + 0.5);
      roundRect(ctx, cx - colW * 0.42, cy - rowH * 0.36, colW * 0.84, rowH * 0.72, s * 0.018, '#eef2f7');
      const shown = window01(t, moments[r * COLUMNS.length + c], 0.25);
      if (shown <= 0) return;
      ctx.save();
      ctx.globalAlpha = shown;
      ctx.translate(cx, cy);
      ctx.scale(lerp(0.7, 1, easeOutBack(shown)), lerp(0.7, 1, easeOutBack(shown)));
      ctx.fillStyle = '#0f172a';
      fitFont(ctx, value, 800, s * 0.045, colW * 0.78);
      ctx.fillText(value, 0, 1);
      ctx.restore();
    });
  });
  ctx.textAlign = 'left';
  return y + rowH * (screen.rows.length + 1) + s * 0.02;
}

function paintAdd(ctx, s, x, y, screen, t, tl) {
  if (!screen.add) return;
  const shown = easeOut(window01(t, tl.add, 0.3));
  if (shown <= 0) return;
  const label = `Adición ${screen.add}`;
  ctx.font = font(800, s * 0.04);
  const pw = ctx.measureText(label).width + s * 0.06;
  ctx.save();
  ctx.globalAlpha = shown;
  roundRect(ctx, x, y + s * 0.02, pw, s * 0.07, s * 0.035, ACCENT);
  ctx.fillStyle = '#fff';
  ctx.fillText(label, x + s * 0.03, y + s * 0.056);
  ctx.restore();
}

function paintFields(ctx, s, x, y, width, height, screen, t, tl) {
  const fields = screen.fields || [];
  if (!fields.length) return;
  const [from, to] = tl.fields;
  const cardH = Math.min(s * 0.12, (height - s * 0.02 * (fields.length - 1)) / fields.length);
  fields.forEach((field, i) => {
    const at = to <= from ? from : from + ((to - from) * i) / fields.length;
    const shown = easeOut(window01(t, at, 0.3));
    if (shown <= 0) return;
    const cy = y + i * (cardH + s * 0.02);
    ctx.save();
    ctx.globalAlpha = shown;
    ctx.translate((1 - shown) * s * 0.05, 0);
    roundRect(ctx, x, cy, width, cardH, s * 0.025, '#ffffff');
    ctx.fillStyle = '#64748b';
    ctx.font = font(700, s * 0.032);
    ctx.fillText(field.label, x + s * 0.03, cy + cardH * 0.32);
    ctx.fillStyle = '#0f172a';
    fitFont(ctx, field.value, 800, s * 0.042, width - s * 0.06);
    ctx.fillText(field.value, x + s * 0.03, cy + cardH * 0.68);
    ctx.restore();
  });
}

function paintButton(ctx, w, h, s, pad, screen, t, tl) {
  if (!screen.button) return;
  const shown = easeOut(window01(t, tl.button, 0.3));
  if (shown <= 0) return;
  const done = t >= tl.publish;
  const bw = w * 0.5;
  const bh = s * 0.12;
  const bx = w - pad - bw;
  const by = h - pad - bh;
  const press = 1 - 0.08 * Math.sin(window01(t, tl.press, 0.22) * Math.PI);
  const label = done ? `✓ ${screen.done || 'Mensaje enviado'}` : screen.button;
  ctx.save();
  ctx.globalAlpha = shown;
  ctx.translate(bx + bw / 2, by + bh / 2 + (1 - shown) * s * 0.04);
  ctx.scale(press, press);
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2, done ? '#16a34a' : WHATSAPP);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  fitFont(ctx, label, 800, bh * 0.36, bw * 0.86);
  ctx.fillText(label, 0, 2);
  ctx.restore();
  const ripple = window01(t, tl.press, 0.5);
  if (ripple > 0 && ripple < 1) circle(ctx, bx + bw / 2, by + bh / 2, bh * (0.3 + ripple * 1.4), `rgba(255,255,255,${(0.55 * (1 - ripple)).toFixed(3)})`);
  ctx.textAlign = 'left';
}

export function paintFicha(ctx, w, h, screen, t, dur) {
  const tl = fichaTimeline(screen, dur);
  const s = Math.min(w, h);
  const pad = s * 0.06;
  const wide = w > h * 1.2;
  ctx.fillStyle = '#f4f5fa';
  ctx.fillRect(0, 0, w, h);
  paintHeader(ctx, s, pad, screen);
  const top = pad + s * 0.16;
  const hasFields = Boolean(screen.fields?.length);
  const mainW = wide && hasFields ? w * 0.56 : w - pad * 2;
  paintClient(ctx, s, pad, top, mainW, screen, t, tl);
  const gridBottom = paintGrid(ctx, s, pad, top + s * 0.17, mainW, screen, t, tl);
  paintAdd(ctx, s, pad, gridBottom, screen, t, tl);
  if (hasFields) {
    const fx = wide ? pad + mainW + pad * 0.6 : pad;
    const fy = wide ? top : gridBottom + s * 0.12;
    const fw = wide ? w - fx - pad : w - pad * 2;
    const reserved = screen.button ? s * 0.16 : 0;
    paintFields(ctx, s, fx, fy, fw, h - fy - pad - reserved, screen, t, tl);
  }
  paintButton(ctx, w, h, s, pad, screen, t, tl);
}

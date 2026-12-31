import { ACCENT, clamp01, easeOut, easeOutBack, font, lerp, window01 } from './world3d-kit.js';
import { circle, fitFont, roundRect } from './world3d-draw.js';

const INK = '#0f172a';
const MUTED = '#64748b';
const LINE = '#e2e8f0';
const PANEL = '#f8fafc';
const DONE = '#16a34a';
const DEFAULT_CATALOG = ['Armazón carey', 'Armazón metal', 'Anteojos de sol', 'Estuche', 'Paño microfibra', 'Líquido limpiador'];
const METHODS = ['Efectivo', 'Tarjeta', 'Transferencia'];

export function posTimeline(screen, dur) {
  const count = screen.items.length;
  const from = dur * 0.1;
  const to = dur * 0.55;
  const adds = screen.items.map((_, i) => from + ((to - from) * i) / Math.max(1, count - 1 || 1));
  const payment = dur * 0.62;
  const press = dur * 0.74;
  return { adds, payment, press, publish: press + 0.25 };
}

function catalogOf(screen) {
  const names = screen.items.map((item) => item.name);
  const extra = (screen.catalog || DEFAULT_CATALOG).filter((name) => !names.includes(name));
  return [...names, ...extra].slice(0, 6);
}

function iconKind(name) {
  const text = name.toLowerCase();
  if (text.includes('sol')) return 'sun';
  if (text.includes('estuche')) return 'case';
  if (text.includes('líquido') || text.includes('liquido') || text.includes('spray')) return 'bottle';
  if (text.includes('paño') || text.includes('pano')) return 'cloth';
  if (text.includes('cordón') || text.includes('cordon')) return 'cord';
  return 'frame';
}

function drawGlasses(ctx, cx, cy, size, color, tint) {
  const lw = size * 0.36;
  const lh = size * 0.26;
  ctx.lineWidth = Math.max(2, size * 0.05);
  ctx.strokeStyle = color;
  [-1, 1].forEach((side) => {
    const x = cx + side * size * 0.23 - lw / 2;
    ctx.beginPath();
    ctx.roundRect(x, cy - lh / 2, lw, lh, lh * 0.35);
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fill();
    }
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.05, cy - lh * 0.15);
  ctx.quadraticCurveTo(cx, cy - lh * 0.4, cx + size * 0.05, cy - lh * 0.15);
  ctx.stroke();
}

function drawIcon(ctx, kind, cx, cy, size) {
  if (kind === 'sun') return drawGlasses(ctx, cx, cy, size, '#1f2937', '#334155');
  if (kind === 'case') {
    roundRect(ctx, cx - size * 0.38, cy - size * 0.14, size * 0.76, size * 0.28, size * 0.14, ACCENT);
    return undefined;
  }
  if (kind === 'bottle') {
    roundRect(ctx, cx - size * 0.12, cy - size * 0.2, size * 0.24, size * 0.42, size * 0.06, '#93c5fd');
    roundRect(ctx, cx - size * 0.05, cy - size * 0.32, size * 0.1, size * 0.13, size * 0.02, '#1e3a8a');
    return undefined;
  }
  if (kind === 'cloth') {
    roundRect(ctx, cx - size * 0.3, cy - size * 0.22, size * 0.6, size * 0.44, size * 0.05, '#7ee6cf');
    return undefined;
  }
  if (kind === 'cord') {
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = size * 0.05;
    ctx.beginPath();
    ctx.arc(cx, cy - size * 0.05, size * 0.28, 0.2, Math.PI - 0.2);
    ctx.stroke();
    return undefined;
  }
  return drawGlasses(ctx, cx, cy, size, '#7c3a12');
}

function paintTopBar(ctx, w, s, screen) {
  const bar = s * 0.11;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, bar);
  roundRect(ctx, s * 0.035, bar * 0.28, bar * 0.44, bar * 0.44, bar * 0.12, ACCENT);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.font = font(800, bar * 0.4);
  ctx.fillText(screen.title || 'Caja', s * 0.035 + bar * 0.62, bar / 2);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = font(600, bar * 0.32);
  ctx.fillText(screen.shift || 'Turno tarde', w - s * 0.035, bar / 2);
  ctx.textAlign = 'left';
  return bar;
}

function tileRects(area, count) {
  const cols = 3;
  const rows = Math.ceil(count / cols);
  const gap = area.w * 0.03;
  const tw = (area.w - gap * (cols - 1)) / cols;
  const th = (area.h - gap * (rows - 1)) / rows;
  return Array.from({ length: count }, (_, i) => ({ x: area.x + (i % cols) * (tw + gap), y: area.y + Math.floor(i / cols) * (th + gap), w: tw, h: th }));
}

function paintCatalog(ctx, area, s, screen, t, tl) {
  ctx.fillStyle = INK;
  ctx.font = font(800, s * 0.05);
  ctx.textBaseline = 'middle';
  ctx.fillText('Productos', area.x, area.y + s * 0.03);
  const names = catalogOf(screen);
  const grid = { x: area.x, y: area.y + s * 0.08, w: area.w, h: area.h - s * 0.08 };
  tileRects(grid, names.length).forEach((rect, i) => {
    const at = i < screen.items.length ? tl.adds[i] : Infinity;
    const tap = window01(t, at - 0.12, 0.35);
    const pressed = tap > 0 && tap < 1 ? 1 - 0.06 * Math.sin(tap * Math.PI) : 1;
    ctx.save();
    ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
    ctx.scale(pressed, pressed);
    const added = t >= at;
    roundRect(ctx, -rect.w / 2, -rect.h / 2, rect.w, rect.h, s * 0.02, added ? '#ecfdf5' : '#ffffff');
    ctx.strokeStyle = added ? ACCENT : LINE;
    ctx.lineWidth = added ? s * 0.006 : s * 0.003;
    ctx.beginPath();
    ctx.roundRect(-rect.w / 2, -rect.h / 2, rect.w, rect.h, s * 0.02);
    ctx.stroke();
    drawIcon(ctx, iconKind(names[i]), 0, -rect.h * 0.12, Math.min(rect.w, rect.h) * 0.62);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    fitFont(ctx, names[i], 700, s * 0.036, rect.w * 0.9);
    ctx.fillText(names[i], 0, rect.h * 0.3);
    ctx.textAlign = 'left';
    ctx.restore();
    if (tap > 0 && tap < 1) circle(ctx, rect.x + rect.w / 2, rect.y + rect.h / 2, rect.h * (0.2 + tap * 0.6), `rgba(47, 211, 176, ${(0.35 * (1 - tap)).toFixed(3)})`);
  });
}

function paintTicketLines(ctx, panel, s, screen, t, tl) {
  const rowH = s * 0.085;
  let y = panel.y + s * 0.15;
  screen.items.forEach((item, i) => {
    const p = easeOut(window01(t, tl.adds[i], 0.3));
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(lerp(-s * 0.08, 0, p), 0);
    ctx.fillStyle = INK;
    fitFont(ctx, item.name, 700, s * 0.04, panel.w * 0.6);
    ctx.fillText(item.name, panel.x + s * 0.03, y);
    ctx.fillStyle = MUTED;
    ctx.font = font(500, s * 0.03);
    if (item.detail) ctx.fillText(item.detail, panel.x + s * 0.03, y + s * 0.036);
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = font(700, s * 0.038);
    ctx.fillText(item.price || 'x1', panel.x + panel.w - s * 0.03, y);
    ctx.textAlign = 'left';
    ctx.restore();
    y += rowH;
  });
  return y;
}

function paintPayment(ctx, panel, s, screen, t, tl, top) {
  const shown = easeOut(window01(t, tl.payment - 0.3, 0.3));
  if (shown <= 0) return;
  ctx.save();
  ctx.globalAlpha = shown;
  ctx.fillStyle = MUTED;
  ctx.font = font(600, s * 0.032);
  ctx.fillText('Medio de pago', panel.x + s * 0.03, top);
  const chosen = screen.payment || 'Tarjeta';
  const gap = s * 0.015;
  const cw = (panel.w - s * 0.06 - gap * 2) / 3;
  METHODS.forEach((method, i) => {
    const on = method === chosen && t >= tl.payment;
    const x = panel.x + s * 0.03 + i * (cw + gap);
    const pop = on ? easeOutBack(window01(t, tl.payment, 0.3)) : 1;
    ctx.save();
    ctx.translate(x + cw / 2, top + s * 0.07);
    ctx.scale(pop, pop);
    roundRect(ctx, -cw / 2, -s * 0.035, cw, s * 0.07, s * 0.035, on ? ACCENT : '#ffffff');
    ctx.strokeStyle = on ? ACCENT : LINE;
    ctx.lineWidth = s * 0.003;
    ctx.beginPath();
    ctx.roundRect(-cw / 2, -s * 0.035, cw, s * 0.07, s * 0.035);
    ctx.stroke();
    ctx.fillStyle = on ? '#ffffff' : INK;
    ctx.textAlign = 'center';
    fitFont(ctx, method, 700, s * 0.03, cw * 0.86);
    ctx.fillText(method, 0, 1);
    ctx.restore();
  });
  ctx.restore();
  ctx.textAlign = 'left';
}

function paintCharge(ctx, panel, s, screen, t, tl) {
  const done = t >= tl.publish;
  const bh = s * 0.1;
  const bw = panel.w - s * 0.06;
  const bx = panel.x + s * 0.03;
  const by = panel.y + panel.h - bh - s * 0.03;
  if (screen.total) {
    ctx.fillStyle = INK;
    ctx.font = font(800, s * 0.045);
    ctx.fillText('Total', bx, by - s * 0.05);
    ctx.textAlign = 'right';
    ctx.fillText(screen.total, bx + bw, by - s * 0.05);
    ctx.textAlign = 'left';
  }
  const press = 1 - 0.08 * Math.sin(window01(t, tl.press, 0.22) * Math.PI);
  const label = done ? `✓ ${screen.done || 'Venta registrada'}` : screen.button || 'Cobrar';
  ctx.save();
  ctx.translate(bx + bw / 2, by + bh / 2);
  ctx.scale(press, press);
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2, done ? DONE : ACCENT);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  fitFont(ctx, label, 800, bh * 0.4, bw * 0.86);
  ctx.fillText(label, 0, 2);
  ctx.restore();
  ctx.textAlign = 'left';
  const ripple = window01(t, tl.press, 0.5);
  if (ripple > 0 && ripple < 1) circle(ctx, bx + bw / 2, by + bh / 2, bh * (0.3 + ripple * 1.4), `rgba(255,255,255,${(0.55 * (1 - ripple)).toFixed(3)})`);
}

function paintTicket(ctx, panel, s, screen, t, tl) {
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, s * 0.025, PANEL);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = font(800, s * 0.05);
  ctx.fillText('Venta', panel.x + s * 0.03, panel.y + s * 0.05);
  if (screen.client) {
    ctx.fillStyle = MUTED;
    fitFont(ctx, screen.client, 600, s * 0.034, panel.w * 0.55);
    ctx.textAlign = 'right';
    ctx.fillText(screen.client, panel.x + panel.w - s * 0.03, panel.y + s * 0.05);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = LINE;
  ctx.fillRect(panel.x + s * 0.03, panel.y + s * 0.095, panel.w - s * 0.06, s * 0.004);
  const bottom = paintTicketLines(ctx, panel, s, screen, t, tl);
  paintPayment(ctx, panel, s, screen, t, tl, Math.max(bottom + s * 0.02, panel.y + panel.h * 0.55));
  paintCharge(ctx, panel, s, screen, t, tl);
}

export function paintPos(ctx, w, h, screen, t, dur) {
  const tl = posTimeline(screen, dur);
  const s = Math.min(w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  const bar = paintTopBar(ctx, w, s, screen);
  const pad = s * 0.035;
  const split = clamp01(0.56);
  const catalog = { x: pad, y: bar + pad, w: w * split - pad * 1.5, h: h - bar - pad * 2 };
  const ticket = { x: w * split + pad * 0.5, y: bar + pad, w: w * (1 - split) - pad * 1.5, h: h - bar - pad * 2 };
  paintCatalog(ctx, catalog, s, screen, t, tl);
  paintTicket(ctx, ticket, s, screen, t, tl);
}

export function posPainter(screen, dur) {
  const tl = posTimeline(screen, dur);
  return Object.assign((ctx, w, h, t) => paintPos(ctx, w, h, screen, t, dur), { switches: [0, tl.publish] });
}

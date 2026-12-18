import { capturaPainter } from './world3d-captura.js';
import { ACCENT, HIGHLIGHT, clamp01, clockText, easeInOut, easeOut, easeOutBack, font, hoursOf, lerp, tone, window01 } from './world3d-kit.js';
import { drawFood, foodFor } from './world3d-food.js';
import { changeMoment, paintBeforeAfter, paintPriceEdit, paintPrices, paintStale, priceEditTimeline } from './world3d-prices.js';
import { circle, fitFont, roundRect, shine, sparkle, spotlight, starburst, texture, withAlpha, wrapText } from './world3d-draw.js';
import { fichaTimeline, paintFicha } from './world3d-ficha.js';
import { DEV_SCREENS, devScreenPainter } from './world3d-devflow.js';
import { posPainter } from './world3d-pos.js';


function paintMenuPage(ctx, w, h, page, t) {
  const color = tone(page.tone, '#c9a24a');
  const wide = w >= h;
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#2a1d15');
  bg.addColorStop(1, '#120c09');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  texture(ctx, w, h, 0.03);
  const header = wide ? h * 0.19 : h * 0.1;
  const band = ctx.createLinearGradient(0, 0, w, 0);
  band.addColorStop(0, color);
  band.addColorStop(1, withAlpha(color, 0.75));
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, w, header);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, header - 4, w, 4);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const name = page.name.toUpperCase();
  ctx.font = font(900, header * 0.56);
  ctx.fillText(name, w * 0.045, header / 2);
  const nameWidth = ctx.measureText(name).width;
  if (page.hours) {
    ctx.font = font(500, header * 0.24);
    ctx.fillText(page.hours, w * 0.07 + nameWidth, header / 2 + header * 0.05);
  }
  const featured = page.feature || foodFor(page.rows[0]?.text, page.name) || 'coffee';
  const panel = wide ? { x: w * 0.6, y: header, w: w * 0.4, h: h - header } : { x: 0, y: header, w, h: (h - header) * 0.42 };
  const list = wide ? { x: 0, y: header, w: w * 0.6, h: h - header } : { x: 0, y: header + panel.h, w, h: h - header - panel.h };
  const cx = panel.x + panel.w / 2;
  const cy = panel.y + panel.h * 0.46;
  const size = Math.min(panel.w, panel.h) * 0.62;
  spotlight(ctx, cx, cy, size * 0.95, withAlpha(color, 0.45));
  drawFood(ctx, featured, cx, cy + Math.sin(t * 1.6) * size * 0.02, size, t);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  fitFont(ctx, page.rows[0]?.text || page.name, 700, panel.h * 0.075, panel.w * 0.9);
  ctx.fillText(page.rows[0]?.text || page.name, cx, panel.y + panel.h * 0.9);
  ctx.textAlign = 'left';
  const rows = page.rows;
  const rowH = Math.min(list.h / (rows.length + 0.6), wide ? h * 0.2 : h * 0.1);
  rows.forEach((row, i) => {
    const y = list.y + rowH * (i + 0.8);
    const icon = row.icon || foodFor(row.text) || featured;
    circle(ctx, list.x + list.w * 0.1, y, rowH * 0.34, withAlpha(color, 0.22));
    drawFood(ctx, icon, list.x + list.w * 0.1, y + rowH * 0.02, rowH * 0.5, t);
    const textX = list.x + list.w * 0.1 + rowH * 0.5;
    ctx.fillStyle = '#f8fafc';
    ctx.font = font(600, rowH * 0.3);
    ctx.fillText(row.text, textX, y);
    const itemW = ctx.measureText(row.text).width;
    const detail = row.detail || '';
    ctx.font = font(800, rowH * 0.32);
    const detailW = ctx.measureText(detail).width;
    ctx.fillStyle = 'rgba(248,250,252,0.3)';
    for (let x = textX + itemW + 16; x < list.x + list.w * 0.94 - detailW - 16; x += 18) ctx.fillRect(x, y + rowH * 0.08, 5, 5);
    if (detail) {
      ctx.fillStyle = HIGHLIGHT;
      ctx.textAlign = 'right';
      ctx.fillText(detail, list.x + list.w * 0.94, y);
      ctx.textAlign = 'left';
    }
  });
}


function paintMenu(ctx, w, h, screen, t, plan) {
  const pages = screen.pages;
  const index = plan.pageAt(t);
  const slide = easeInOut(plan.slideAt(t));
  const drawAt = (page, offsetX) => {
    ctx.save();
    ctx.translate(offsetX, 0);
    paintMenuPage(ctx, w, h, page, t);
    ctx.restore();
  };
  if (slide < 1 && index > 0) {
    drawAt(pages[index - 1], -slide * w);
    drawAt(pages[index], (1 - slide) * w);
  } else {
    drawAt(pages[index], 0);
  }
  if (plan.clock) {
    const pop = plan.popAt(t);
    const header = w >= h ? h * 0.19 : h * 0.1;
    const ch = header * 0.62 * pop;
    ctx.font = font(800, ch * 0.66);
    const cw = Math.max(ch * 2.4, ctx.measureText('00:00').width + ch * 0.7);
    const x = w - w * 0.03 - cw;
    const y = header / 2 - ch / 2;
    roundRect(ctx, x, y, cw, ch, ch * 0.3, '#16a34a');
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plan.clockAt(t), x + cw / 2, y + ch / 2 + 2);
    ctx.textAlign = 'left';
  }
}

function paintIdle(ctx, w, h, t) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#1b1f2a');
  bg.addColorStop(1, '#0c0e14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const s = Math.min(w, h);
  const pulse = 0.55 + 0.45 * Math.sin(t * 4);
  circle(ctx, w * 0.08, h * 0.12, s * 0.025, `rgba(239,68,68,${pulse.toFixed(3)})`);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = font(700, s * 0.05);
  ctx.textBaseline = 'middle';
  ctx.fillText('EN VIVO · Pantalla del mostrador', w * 0.08 + s * 0.05, h * 0.12);
  [0, 1, 2].forEach((i) => {
    const shimmer = 0.06 + 0.05 * Math.sin(t * 3 - i);
    roundRect(ctx, w * 0.08, h * (0.34 + i * 0.18), w * (0.84 - i * 0.18), h * 0.09, h * 0.03, `rgba(255,255,255,${shimmer.toFixed(3)})`);
  });
}

function paintPromo(ctx, w, h, screen, t, appearAt = 0) {
  const local = t - appearAt;
  if (local < 0) {
    paintIdle(ctx, w, h, t);
    return;
  }
  const color = tone(screen.tone, ACCENT);
  const wide = w >= h;
  ctx.save();
  if (appearAt > 0 && local < 0.4) {
    paintIdle(ctx, w, h, t);
    ctx.beginPath();
    ctx.rect(0, 0, w * easeOut(local / 0.4), h);
    ctx.clip();
  }
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, color);
  bg.addColorStop(1, '#14091f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = Math.min(w, h) * 0.03;
  const drift = (local * 30) % (Math.min(w, h) * 0.12);
  for (let x = -h; x < w + h; x += Math.min(w, h) * 0.12) {
    ctx.beginPath();
    ctx.moveTo(x + drift, 0);
    ctx.lineTo(x + drift - h, h);
    ctx.stroke();
  }
  ctx.restore();
  const food = screen.icon || foodFor(screen.headline, screen.detail) || 'coffee';
  const fx = wide ? w * 0.28 : w * 0.5;
  const fy = wide ? h * 0.55 : h * 0.34;
  const fsize = wide ? h * 0.66 : w * 0.66;
  const enter = easeOutBack(window01(local, 0.05, 0.6));
  spotlight(ctx, fx, fy, fsize * 0.8, 'rgba(255,240,200,0.4)');
  ctx.save();
  ctx.translate(fx, fy);
  ctx.scale(Math.max(0.01, enter), Math.max(0.01, enter));
  drawFood(ctx, food, 0, Math.sin(local * 1.6) * fsize * 0.015, fsize, local);
  ctx.restore();
  const textX = wide ? w * 0.54 : w * 0.08;
  const textW = wide ? w * 0.42 : w * 0.84;
  const textTop = wide ? h * 0.3 : h * 0.62;
  const reveal = easeOut(window01(local, 0.2, 0.45));
  ctx.save();
  ctx.globalAlpha = reveal;
  ctx.translate((1 - reveal) * w * 0.06, 0);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'alphabetic';
  const headSize = fitFont(ctx, screen.headline.toUpperCase(), 900, wide ? h * 0.2 : w * 0.17, textW);
  ctx.fillText(screen.headline.toUpperCase(), textX, textTop + headSize);
  const underline = ctx.measureText(screen.headline.toUpperCase()).width * easeOut(window01(local, 0.45, 0.4));
  roundRect(ctx, textX, textTop + headSize * 1.18, underline, headSize * 0.1, headSize * 0.05, HIGHLIGHT);
  if (screen.detail) {
    const pillSize = fitFont(ctx, screen.detail, 800, headSize * 0.42, textW - headSize * 0.6);
    const pillW = ctx.measureText(screen.detail).width + pillSize * 1.2;
    const pillY = textTop + headSize * 1.55;
    roundRect(ctx, textX, pillY, pillW, pillSize * 1.6, pillSize * 0.8, HIGHLIGHT);
    ctx.fillStyle = '#1a1206';
    ctx.textBaseline = 'middle';
    ctx.fillText(screen.detail, textX + pillSize * 0.6, pillY + pillSize * 0.82);
  }
  ctx.restore();
  if (screen.badge) {
    const pop = easeOutBack(window01(local, 0.5, 0.45));
    const r = (wide ? h * 0.14 : w * 0.13) * pop;
    const bx = wide ? w * 0.86 : w * 0.8;
    const by = wide ? h * 0.2 : h * 0.1;
    if (r > 1) {
      starburst(ctx, bx, by, r, local * 0.4, '#e11d48');
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-0.2);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const words = screen.badge.toUpperCase().split(' ');
      fitFont(ctx, words.reduce((a, b) => (a.length > b.length ? a : b)), 900, r * 0.42, r * 1.3);
      words.forEach((word, i) => ctx.fillText(word, 0, (i - (words.length - 1) / 2) * r * 0.42));
      ctx.restore();
      ctx.textAlign = 'left';
    }
  }
  shine(ctx, w, h, local + 0.8);
  if (appearAt > 0 && local < 0.5) {
    ctx.fillStyle = `rgba(255,255,255,${(0.55 * (1 - local / 0.5)).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

export function aiTimeline(dur) {
  const k = Math.max(0.75, Math.min(1.3, dur / 6));
  const typeStart = 0.35 * k;
  const typeEnd = typeStart + 1.3 * k;
  const think = typeEnd + 0.15;
  const reveal = think + 0.9 * k;
  const button = reveal + 0.8 * k;
  const press = button + 0.45;
  return { typeStart, typeEnd, think, reveal, button, press, publish: press + 0.2 };
}

function paintAiPromo(ctx, w, h, screen, t, dur) {
  const tl = aiTimeline(dur);
  const wide = w > h;
  const s = Math.min(w, h);
  ctx.fillStyle = '#f4f5fa';
  ctx.fillRect(0, 0, w, h);
  const pad = s * 0.06;
  const col = wide ? { x: pad, w: w * 0.38 } : { x: pad, w: w - pad * 2 };
  const top = wide ? pad : h * 0.05;
  const logoR = s * 0.07;
  const glow = ctx.createLinearGradient(col.x, top, col.x + logoR * 2, top + logoR * 2);
  glow.addColorStop(0, ACCENT);
  glow.addColorStop(1, '#a855f7');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(col.x + logoR, top + logoR, logoR, 0, Math.PI * 2);
  ctx.fill();
  sparkle(ctx, col.x + logoR, top + logoR, logoR * 0.62, '#fff');
  ctx.fillStyle = '#0f172a';
  ctx.textBaseline = 'middle';
  ctx.font = font(800, s * 0.068);
  ctx.fillText('Asistente IA', col.x + logoR * 2.5, top + logoR * 0.7);
  ctx.fillStyle = '#64748b';
  ctx.font = font(500, s * 0.042);
  ctx.fillText('Promos para tus pantallas', col.x + logoR * 2.5, top + logoR * 1.45);
  const inputY = top + logoR * 2 + s * 0.05;
  const inputH = wide ? h * 0.36 : h * 0.15;
  roundRect(ctx, col.x, inputY, col.w, inputH, s * 0.03, '#ffffff');
  ctx.strokeStyle = t >= tl.typeStart && t < tl.think ? ACCENT : '#e2e8f0';
  ctx.lineWidth = s * 0.006;
  ctx.beginPath();
  ctx.roundRect(col.x, inputY, col.w, inputH, s * 0.03);
  ctx.stroke();
  const prompt = screen.prompt;
  const typed = prompt.slice(0, Math.round(prompt.length * window01(t, tl.typeStart, tl.typeEnd - tl.typeStart)));
  ctx.font = font(700, s * 0.058);
  ctx.fillStyle = typed ? '#0f172a' : '#94a3b8';
  const lines = wrapText(ctx, typed || 'Pedile una promo…', col.w - s * 0.1);
  lines.forEach((line, i) => ctx.fillText(line, col.x + s * 0.04, inputY + s * 0.075 + i * s * 0.072));
  if (t < tl.think && Math.floor(t * 2.5) % 2 === 0 && typed) {
    const last = lines[lines.length - 1] || '';
    ctx.fillStyle = ACCENT;
    ctx.fillRect(col.x + s * 0.045 + ctx.measureText(last).width, inputY + s * 0.042 + (lines.length - 1) * s * 0.072, s * 0.008, s * 0.065);
  }
  const sendR = s * 0.035;
  const sendOn = t >= tl.typeEnd;
  circle(ctx, col.x + col.w - sendR * 1.6, inputY + inputH - sendR * 1.6, sendR * (sendOn ? 1 + 0.2 * Math.sin(window01(t, tl.typeEnd, 0.3) * Math.PI) : 1), sendOn ? ACCENT : '#cbd5e1');
  sparkle(ctx, col.x + col.w - sendR * 1.6, inputY + inputH - sendR * 1.6, sendR * 0.55, '#fff');
  const card = wide ? { x: w * 0.47, y: pad, w: w * 0.5 - pad, h: h - pad * 2 } : { x: pad, y: inputY + inputH + s * 0.06, w: w - pad * 2, h: h * 0.5 };
  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,0.18)';
  ctx.shadowBlur = s * 0.04;
  ctx.shadowOffsetY = s * 0.015;
  roundRect(ctx, card.x, card.y, card.w, card.h, s * 0.035, '#ffffff');
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(card.x, card.y, card.w, card.h, s * 0.035);
  ctx.clip();
  if (t < tl.think) {
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.font = font(600, s * 0.05);
    ctx.fillText('Tu promo aparece acá', card.x + card.w / 2, card.y + card.h / 2);
    ctx.textAlign = 'left';
  } else if (t < tl.reveal) {
    const sweep = ((t - tl.think) * 0.9) % 1;
    [0.12, 0.3, 0.48, 0.62].forEach((y, i) => roundRect(ctx, card.x + card.w * 0.08, card.y + card.h * y, card.w * (0.84 - i * 0.15), card.h * 0.1, s * 0.02, '#e2e8f0'));
    const g = ctx.createLinearGradient(card.x + card.w * (sweep * 1.6 - 0.4), 0, card.x + card.w * (sweep * 1.6 - 0.1), 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(card.x, card.y, card.w, card.h);
    [[0.75, 0.25, 0], [0.2, 0.8, 1.3], [0.85, 0.75, 2.1]].forEach(([fx, fy, phase]) => {
      const r = s * 0.035 * (0.6 + 0.4 * Math.sin(t * 6 + phase));
      sparkle(ctx, card.x + card.w * fx, card.y + card.h * fy, r, phase === 1.3 ? '#a855f7' : ACCENT);
    });
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.font = font(700, s * 0.055);
    ctx.fillText('Creando tu promo…', card.x + card.w / 2, card.y + card.h * 0.86);
    ctx.textAlign = 'left';
  } else {
    ctx.translate(card.x, card.y);
    paintPromo(ctx, card.w, card.h, screen, t, tl.reveal);
  }
  ctx.restore();
  const shown = easeOut(window01(t, tl.button, 0.3));
  if (shown > 0) {
    const done = t >= tl.publish;
    const bw = wide ? col.w : w - pad * 2;
    const bh = s * 0.13;
    const bx = col.x;
    const by = wide ? h - pad - bh : h - h * 0.05 - bh;
    const press = 1 - 0.07 * Math.sin(window01(t, tl.press, 0.22) * Math.PI);
    ctx.save();
    ctx.globalAlpha = shown;
    ctx.translate(bx + bw / 2, by + bh / 2 + (1 - shown) * s * 0.04);
    ctx.scale(press, press);
    roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2, done ? '#16a34a' : ACCENT);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFont(ctx, done ? '✓ Publicada en la pantalla' : 'Publicar en pantallas', 800, bh * 0.38, bw * 0.86);
    ctx.fillText(done ? '✓ Publicada en la pantalla' : 'Publicar en pantallas', 0, 2);
    ctx.restore();
    ctx.textAlign = 'left';
  }
}

function menuPlan(screen, dur) {
  const pages = screen.pages;
  const n = pages.length;
  const switches = pages.map((_, i) => (i === 0 ? -Infinity : dur * (0.18 + (0.62 * i) / n)));
  const starts = pages.map((page, i) => hoursOf(page.hours)[0] ?? 7 + i * 4);
  const pageAt = (t) => switches.reduce((acc, at, i) => (t >= at ? i : acc), 0);
  return {
    switches,
    clock: screen.clock ?? n > 1,
    pageAt,
    slideAt: (t) => clamp01((t - switches[pageAt(t)]) / 0.6),
    clockAt: (t) => {
      const i = pageAt(t);
      const next = i + 1 < n ? i + 1 : i;
      if (i + 1 < n) return clockText(starts[next] - 1, 59);
      return clockText(starts[i], 0);
    },
    popAt: (t) => {
      const since = t - switches[pageAt(t)];
      return since >= 0 && since < 0.3 ? 1 + 0.18 * Math.sin((since / 0.3) * Math.PI) : 1;
    },
  };
}

function paintSchedule(ctx, w, h, screen, t, dur) {
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);
  const pad = w * 0.07;
  const tall = h > w;
  ctx.fillStyle = '#0f172a';
  ctx.textBaseline = 'alphabetic';
  const titleSize = tall ? w * 0.09 : h * 0.1;
  ctx.font = font(800, titleSize);
  ctx.fillText(screen.title || 'Programación', pad, pad + titleSize);
  if (screen.subtitle) {
    ctx.fillStyle = '#64748b';
    ctx.font = font(500, titleSize * 0.55);
    ctx.fillText(screen.subtitle, pad, pad + titleSize * 1.8);
  }
  const blocks = screen.blocks;
  const hours = blocks.flatMap((b) => hoursOf(b.hours));
  const first = Math.min(...hours, 7);
  const last = Math.max(...hours, 21);
  const top = pad + titleSize * 2.4;
  const bottom = screen.toggle ? h - h * (tall ? 0.13 : 0.22) : h - pad;
  const span = Math.max(1, last - first);
  blocks.forEach((block, i) => {
    const [from = first + i * 4, to = from + 4] = hoursOf(block.hours);
    const p = easeOut(window01(t, dur * 0.15 + i * 0.45, 0.4));
    if (p <= 0) return;
    ctx.fillStyle = tone(block.tone, ['#c9a24a', '#b8582f', '#9b4f86', '#3f7a52', '#3b6ea5'][i % 5]);
    ctx.beginPath();
    if (tall) {
      const y0 = top + ((from - first) / span) * (bottom - top) + 4;
      const full = ((to - from) / span) * (bottom - top) - 8;
      ctx.roundRect(pad * 1.6, y0, w - pad * 2.6, full * p, 18);
      ctx.fill();
      if (p > 0.6) {
        ctx.fillStyle = '#fff';
        ctx.font = font(800, w * 0.065);
        ctx.fillText(block.name, pad * 2.1, y0 + w * 0.1);
        ctx.font = font(500, w * 0.042);
        ctx.fillText(block.hours, pad * 2.1, y0 + w * 0.165);
      }
    } else {
      const x0 = pad + ((from - first) / span) * (w - pad * 2) + 4;
      const full = ((to - from) / span) * (w - pad * 2) - 8;
      ctx.roundRect(x0, top, full * p, bottom - top, 18);
      ctx.fill();
      if (p > 0.6) {
        ctx.fillStyle = '#fff';
        ctx.font = font(800, h * 0.07);
        ctx.fillText(block.name, x0 + 18, top + h * 0.1);
        ctx.font = font(500, h * 0.045);
        ctx.fillText(block.hours, x0 + 18, top + h * 0.17);
      }
    }
  });
  if (screen.toggle) {
    const on = easeOut(window01(t, dur * 0.15 + blocks.length * 0.45 + 0.3, 0.25));
    const rowY = bottom + (h - bottom) * 0.15;
    const rowH = (h - bottom) * 0.7;
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.roundRect(pad * 0.6, rowY, w - pad * 1.2, rowH, 26);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = font(700, rowH * 0.3);
    ctx.textBaseline = 'middle';
    ctx.fillText(screen.toggle, pad, rowY + rowH / 2);
    const sw = rowH * 0.9;
    const sh = rowH * 0.5;
    const sx = w - pad - sw;
    const sy = rowY + rowH / 2 - sh / 2;
    ctx.fillStyle = on > 0.5 ? '#22c55e' : '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, sh / 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(sx + sh / 2 + on * (sw - sh), sy + sh / 2, sh * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.textBaseline = 'alphabetic';
  }
}

const listTurnAt = (i, dur) => dur * 0.15 + i * 0.35;

function listOnline(screen, t, dur) {
  return screen.items.filter((item, i) => item.status === 'ok' || (item.status !== 'off' && window01(t, listTurnAt(i, dur), 0.2) >= 1)).length;
}

function paintListCounter(ctx, w, screen, t, dur, pad, size) {
  const online = Math.round((listOnline(screen, t, dur) / screen.items.length) * screen.total);
  const text = `${online}/${screen.total} en línea`;
  ctx.font = font(700, size * 0.5);
  const pillW = ctx.measureText(text).width + size * 0.6;
  roundRect(ctx, w - pad - pillW, pad + size * 0.1, pillW, size * 0.8, size * 0.4, online === screen.total ? '#16a34a' : '#334155');
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(text, w - pad - pillW / 2, pad + size / 2);
  ctx.textAlign = 'left';
}

function paintListFooter(ctx, w, h, screen, t, dur, pad, size) {
  const shown = window01(t, listTurnAt(screen.items.length, dur), 0.3);
  if (shown <= 0) return;
  const bandH = size * 1.2;
  ctx.save();
  ctx.globalAlpha = shown;
  roundRect(ctx, pad, h - pad - bandH + (1 - shown) * size, w - pad * 2, bandH, size * 0.3, '#0ea5e9');
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  fitFont(ctx, screen.footer, 800, size * 0.62, w - pad * 3);
  ctx.fillText(screen.footer, w / 2, h - pad - bandH / 2 + (1 - shown) * size);
  ctx.restore();
}

function paintList(ctx, w, h, screen, t, dur) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);
  const pad = Math.min(w, h) * 0.07;
  const size = Math.min(w, h) * 0.08;
  ctx.fillStyle = '#fff';
  ctx.font = font(800, size);
  ctx.textBaseline = 'middle';
  ctx.fillText(screen.title, pad, pad + size / 2);
  if (screen.total) paintListCounter(ctx, w, screen, t, dur, pad, size);
  const footerH = screen.footer ? size * 1.5 : 0;
  const rowH = (h - pad * 2 - size * 1.4 - footerH) / screen.items.length;
  screen.items.forEach((item, i) => {
    const y = pad + size * 1.4 + rowH * (i + 0.5);
    const turned = window01(t, listTurnAt(i, dur), 0.2) >= 1;
    const status = item.status === 'off' ? 'off' : turned || item.status === 'ok' ? 'ok' : 'pending';
    ctx.fillStyle = status === 'ok' ? '#22c55e' : status === 'off' ? '#ef4444' : '#64748b';
    ctx.beginPath();
    ctx.arc(pad + size * 0.25, y, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = font(600, size * 0.6);
    ctx.fillText(item.text, pad + size * 0.7, y);
  });
  if (screen.footer) paintListFooter(ctx, w, h, screen, t, dur, pad, size);
}

function chalkLines(ctx, w, h, screen, t, dur) {
  const top = screen.title ? h * 0.24 : w * 0.08;
  const pad = w * 0.08;
  const rowH = (h - top - pad) / screen.rows.length;
  screen.rows.forEach((row, i) => {
    const erased = screen.erase ? window01(t, dur * 0.2 + i * 0.25, 0.4) : 0;
    ctx.save();
    ctx.globalAlpha = 0.9 - erased * 0.85;
    ctx.fillStyle = '#fff';
    ctx.font = `italic ${font(500, Math.min(rowH * 0.42, h * 0.1))}`;
    ctx.textBaseline = 'middle';
    ctx.translate(0, top + rowH * (i + 0.5));
    ctx.rotate(-0.02);
    ctx.fillText(row.text, pad, 0);
    if (row.detail) {
      ctx.textAlign = 'right';
      ctx.fillText(row.detail, w - pad, 0);
      ctx.textAlign = 'left';
    }
    ctx.restore();
  });
}

function chalkTitle(ctx, w, h, screen, t, dur) {
  if (!screen.title) return;
  ctx.save();
  ctx.globalAlpha = 0.92 - (screen.erase ? window01(t, dur * 0.18, 0.4) * 0.85 : 0);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(700, h * 0.1);
  ctx.fillText(screen.title.toUpperCase(), w / 2, h * 0.12);
  ctx.fillRect(w * 0.35, h * 0.19, w * 0.3, h * 0.008);
  ctx.restore();
}

function chalkRewrite(ctx, w, h, screen, t, dur) {
  if (!screen.rewrite) return;
  const p = window01(t, dur * 0.62, 0.6);
  if (p <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w * (0.25 + 0.6 * p), h);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(800, h * 0.3);
  ctx.fillText(screen.rewrite, w / 2, h * 0.55);
  ctx.restore();
}

function chalkDust(ctx, w, h, x, y, t) {
  for (let i = 0; i < 14; i += 1) {
    const a = i * 2.4 + t * 3;
    const r = (0.04 + (i % 5) * 0.02) * w;
    ctx.fillStyle = `rgba(255,255,255,${(0.14 + (i % 3) * 0.06).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, w * (0.006 + (i % 4) * 0.004), 0, Math.PI * 2);
    ctx.fill();
  }
}

function chalkEraser(ctx, w, h, t, dur) {
  const p = window01(t, dur * 0.15, dur * 0.45);
  if (p <= 0 || p >= 1) return;
  const path = [[0.15, 0.2], [0.75, 0.25], [0.2, 0.45], [0.7, 0.55], [0.25, 0.75]];
  const seg = Math.min(path.length - 2, Math.floor(p * (path.length - 1)));
  const local = p * (path.length - 1) - seg;
  const x = lerp(path[seg][0], path[seg + 1][0], local) * w;
  const y = lerp(path[seg][1], path[seg + 1][1], local) * h;
  chalkDust(ctx, w, h, x + w * 0.09, y + h * 0.05, t);
  ctx.fillStyle = '#a16207';
  ctx.beginPath();
  ctx.roundRect(x, y, w * 0.18, h * 0.05, 10);
  ctx.fill();
  ctx.fillStyle = '#e5e7eb';
  ctx.beginPath();
  ctx.roundRect(x, y + h * 0.05, w * 0.18, h * 0.045, 8);
  ctx.fill();
}

function paintChalk(ctx, w, h, screen, t, dur) {
  const grad = ctx.createRadialGradient(w * 0.4, h * 0.35, 10, w * 0.5, h * 0.5, w * 0.8);
  grad.addColorStop(0, '#2f4f3e');
  grad.addColorStop(1, '#1f3529');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  chalkTitle(ctx, w, h, screen, t, dur);
  chalkLines(ctx, w, h, screen, t, dur);
  if (screen.erase) chalkEraser(ctx, w, h, t, dur);
  chalkRewrite(ctx, w, h, screen, t, dur);
}

export function publishTimeline(dur) {
  const k = Math.max(0.75, Math.min(1.3, dur / 6));
  const button = 0.45 * k;
  const press = button + 1.0 * k;
  return { button, press, publish: press + 0.25 };
}

function paintPublish(ctx, w, h, screen, t, dur) {
  const tl = publishTimeline(dur);
  const wide = w > h;
  const s = Math.min(w, h);
  ctx.fillStyle = '#f4f5fa';
  ctx.fillRect(0, 0, w, h);
  const pad = s * 0.06;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f172a';
  ctx.font = font(800, s * 0.068);
  ctx.fillText('Campañas', pad, pad + s * 0.04);
  ctx.fillStyle = '#64748b';
  ctx.font = font(500, s * 0.042);
  ctx.fillText('Tus pantallas', pad, pad + s * 0.11);
  const card = wide ? { x: pad, y: pad + s * 0.2, w: w * 0.56, h: h - pad * 2 - s * 0.2 } : { x: pad, y: h * 0.16, w: w - pad * 2, h: h * 0.56 };
  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,0.18)';
  ctx.shadowBlur = s * 0.04;
  ctx.shadowOffsetY = s * 0.015;
  roundRect(ctx, card.x, card.y, card.w, card.h, s * 0.035, '#ffffff');
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(card.x, card.y, card.w, card.h, s * 0.035);
  ctx.clip();
  ctx.translate(card.x, card.y);
  paintPromo(ctx, card.w, card.h, screen, t, 0);
  ctx.restore();
  const shown = easeOut(window01(t, tl.button, 0.3));
  if (shown <= 0) return;
  const done = t >= tl.publish;
  const bw = wide ? w - card.w - pad * 3 : w - pad * 2;
  const bh = s * 0.13;
  const bx = wide ? card.x + card.w + pad : pad;
  const by = wide ? h / 2 - bh / 2 : h - h * 0.06 - bh;
  const press = 1 - 0.08 * Math.sin(window01(t, tl.press, 0.22) * Math.PI);
  const label = done ? `✓ ${screen.done || 'Publicada'}` : screen.button;
  ctx.save();
  ctx.globalAlpha = shown;
  ctx.translate(bx + bw / 2, by + bh / 2 + (1 - shown) * s * 0.04);
  ctx.scale(press, press);
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2, done ? '#16a34a' : ACCENT);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  fitFont(ctx, label, 800, bh * 0.36, bw * 0.86);
  ctx.fillText(label, 0, 2);
  ctx.restore();
  const ripple = window01(t, tl.press, 0.5);
  if (ripple > 0 && ripple < 1) circle(ctx, bx + bw / 2, by + bh / 2, bh * (0.3 + ripple * 1.4), `rgba(255,255,255,${(0.55 * (1 - ripple)).toFixed(3)})`);
  ctx.textAlign = 'left';
}

function chatTimes(count, dur, start = 0) {
  const span = (dur - start) * 0.78;
  return Array.from({ length: count }, (_, i) => start + (dur - start) * 0.06 + span * Math.pow(i / count, 0.62));
}

function bubbleLines(ctx, message, maxWidth, s) {
  ctx.font = font(600, s * 0.05);
  return wrapText(ctx, message.text, maxWidth);
}

function paintChat(ctx, w, h, screen, t, dur, start = 0) {
  const s = Math.min(w, h) * (screen.large ? 1.4 : 1);
  ctx.fillStyle = '#ece5dd';
  ctx.fillRect(0, 0, w, h);
  const head = h * 0.11;
  roundRect(ctx, 0, 0, w, head, 0, '#1f2937');
  circle(ctx, s * 0.1, head * 0.55, s * 0.055, ACCENT);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  fitFont(ctx, screen.title, 800, s * 0.058, w * 0.55);
  ctx.fillText(screen.title, s * 0.19, head * 0.42);
  const times = chatTimes(screen.messages.length, dur, start);
  const typing = times.some((at) => t > at - 0.35 && t < at);
  ctx.fillStyle = typing ? '#86efac' : '#cbd5e1';
  ctx.font = font(500, s * 0.038);
  ctx.fillText(typing ? 'escribiendo…' : screen.subtitle || '', s * 0.19, head * 0.74);
  if (screen.unread) {
    const target = Number((screen.unread.match(/\d+/u) || ['0'])[0]);
    const prefix = screen.unread.replace(/\d+.*/u, '');
    const value = Math.max(1, Math.round(lerp(1, target, easeInOut(window01(t, dur * 0.1, dur * 0.75)))));
    const r = s * 0.06;
    const bump = 1 + 0.12 * Math.sin(window01(t % 0.6, 0, 0.25) * Math.PI);
    circle(ctx, w - s * 0.1, head * 0.55, r * bump, '#ef4444');
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    fitFont(ctx, `${prefix}${value}`, 800, r * 0.85, r * 1.7);
    ctx.fillText(`${prefix}${value}`, w - s * 0.1, head * 0.57);
    ctx.textAlign = 'left';
  }
  const maxText = w * 0.66;
  const gap = s * 0.03;
  const blocks = screen.messages.map((message, i) => {
    const lines = bubbleLines(ctx, message, maxText, s);
    const height = s * 0.075 + lines.length * s * 0.062 + s * 0.03;
    return { message, lines, height, at: times[i], mine: i % 3 === 0 };
  });
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, head, w, h - head);
  ctx.clip();
  let bottom = h - s * 0.05;
  for (let i = blocks.length - 1; i >= 0; i -= 1) {
    const block = blocks[i];
    const shown = window01(t, block.at, 0.28);
    if (shown <= 0) continue;
    const rise = easeOut(shown);
    const width = Math.max(...block.lines.map((line) => ctx.measureText(line).width), s * 0.3) + s * 0.08;
    const x = block.mine ? w - width - s * 0.05 : s * 0.05;
    const y = bottom - block.height * rise;
    ctx.save();
    ctx.globalAlpha = rise;
    ctx.translate(x + width / 2, y + block.height / 2);
    ctx.scale(lerp(0.85, 1, easeOutBack(shown)), lerp(0.85, 1, easeOutBack(shown)));
    roundRect(ctx, -width / 2, -block.height / 2, width, block.height, s * 0.03, block.mine ? '#d9fdd3' : '#ffffff');
    ctx.fillStyle = block.mine ? '#15803d' : ACCENT;
    ctx.font = font(800, s * 0.04);
    ctx.fillText(block.message.name, -width / 2 + s * 0.04, -block.height / 2 + s * 0.05);
    ctx.fillStyle = '#0f172a';
    ctx.font = font(600, s * 0.05);
    block.lines.forEach((line, j) => ctx.fillText(line, -width / 2 + s * 0.04, -block.height / 2 + s * 0.11 + j * s * 0.062));
    ctx.restore();
    bottom = y - gap;
  }
  ctx.restore();
}

function dustSpecks(ctx, w, h) {
  let seed = 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 260; i += 1) {
    ctx.fillStyle = `rgba(200,200,190,${(0.08 + next() * 0.22).toFixed(3)})`;
    ctx.fillRect(next() * w, next() * h, 1 + next() * 3, 1 + next() * 3);
  }
}

function paintOff(ctx, w, h) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#16181d');
  bg.addColorStop(1, '#08090b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0.25, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.4, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
  dustSpecks(ctx, w, h);
}

export function withPower(painter, at) {
  if (at === null || at === undefined) return painter;
  return (ctx, w, h, t) => {
    if (t < at) {
      paintOff(ctx, w, h);
      return;
    }
    painter(ctx, w, h, t);
    const p = window01(t, at, 0.45);
    if (p >= 1) return;
    const open = easeOut(p);
    const band = (h * (1 - open)) / 2;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, band);
    ctx.fillRect(0, h - band, w, band);
    ctx.fillStyle = `rgba(255,255,255,${(0.9 * (1 - p)).toFixed(3)})`;
    ctx.fillRect(0, band - h * 0.006, w, h * 0.012);
    ctx.fillRect(0, h - band - h * 0.006, w, h * 0.012);
  };
}

export function screenPainter(screen, dur, world = { publishAt: null }) {
  if (!screen) return () => undefined;
  if (screen.kind === 'menu') {
    const plan = menuPlan(screen, dur);
    return Object.assign((ctx, w, h, t) => paintMenu(ctx, w, h, screen, t, plan), { switches: plan.switches });
  }
  if (screen.kind === 'schedule') return (ctx, w, h, t) => paintSchedule(ctx, w, h, screen, t, dur);
  if (screen.kind === 'promo') {
    const appearAt = world.publishAt ?? 0;
    return Object.assign((ctx, w, h, t) => paintPromo(ctx, w, h, screen, t, appearAt), { switches: appearAt > 0 ? [0, appearAt] : [] });
  }
  if (screen.kind === 'ai-promo') return Object.assign((ctx, w, h, t) => paintAiPromo(ctx, w, h, screen, t, dur), { switches: [0, aiTimeline(dur).publish] });
  if (screen.kind === 'publish') return Object.assign((ctx, w, h, t) => paintPublish(ctx, w, h, screen, t, dur), { switches: [0, publishTimeline(dur).publish] });
  if (screen.kind === 'chat') return (ctx, w, h, t) => paintChat(ctx, w, h, screen, t, dur, world.publishAt ?? 0);
  if (screen.kind === 'ficha') {
    const tl = fichaTimeline(screen, dur);
    return Object.assign((ctx, w, h, t) => paintFicha(ctx, w, h, screen, t, dur), { switches: screen.button ? [0, tl.publish] : [] });
  }
  if (DEV_SCREENS.has(screen.kind)) return devScreenPainter(screen, dur, world);
  if (screen.kind === 'pos') return posPainter(screen, dur);
  if (screen.kind === 'captura') return capturaPainter(screen, dur);
  if (screen.kind === 'off') return (ctx, w, h) => paintOff(ctx, w, h);
  if (screen.kind === 'prices') {
    const at = changeMoment(screen, world, dur);
    return Object.assign((ctx, w, h, t) => paintPrices(ctx, w, h, screen, t, at), { switches: at === null ? [] : [0, at] });
  }
  if (screen.kind === 'price-edit') return Object.assign((ctx, w, h, t) => paintPriceEdit(ctx, w, h, screen, t, dur), { switches: [0, priceEditTimeline(dur).publish] });
  if (screen.kind === 'before-after') return (ctx, w, h, t) => paintBeforeAfter(ctx, w, h, screen, t, dur);
  if (screen.kind === 'stale') return (ctx, w, h) => paintStale(ctx, w, h, screen);
  if (screen.kind === 'list') return (ctx, w, h, t) => paintList(ctx, w, h, screen, t, dur);
  return (ctx, w, h, t) => paintChalk(ctx, w, h, screen, t, dur);
}

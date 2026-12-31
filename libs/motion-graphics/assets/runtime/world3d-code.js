import { ACCENT, cssColor, easeOut, easeOutBack, font, lerp, mono, window01 } from './world3d-kit.js';
import { circle, roundRect, withAlpha } from './world3d-draw.js';

export const DEV = {
  bg: '#0a0e16',
  panel: cssColor('--mg-surface', '#0e1420'),
  bar: '#121a2a',
  line: '#1e2d45',
  text: '#e2e8f0',
  muted: '#7b8aa3',
  dim: '#4b5a74',
  ok: cssColor('--mg-ok', '#22c55e'),
  bad: cssColor('--mg-bad', '#ef4444'),
  warn: cssColor('--mg-warn', '#f59e0b'),
  accent: ACCENT,
  accent2: cssColor('--mg-accent-2', '#a5b4fc'),
};

const SYNTAX = { keyword: '#c4b5fd', string: '#86efac', number: '#fcd34d', comment: '#5b6b85', fn: '#7dd3fc', type: '#f9a8d4', plain: DEV.text, punct: '#94a3b8' };
const KEYWORDS = new Set('const let var function return if else for while import from export default async await new class extends type interface def self None True False true false null undefined in of try catch throw yield lambda pass elif with as fn pub struct impl use mut match describe it expect test'.split(' '));
const HASH_COMMENT = /^(py|python|sh|bash|shell|zsh|yaml|yml|toml|ruby|rb|dockerfile)$/iu;
const TOKEN = /(\/\/.*$)|(#.*$)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`[^`]*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(\s+)|(.)/gu;

export function tokenize(line, language) {
  const hashComments = HASH_COMMENT.test(String(language || ''));
  const tokens = [];
  for (const match of String(line).matchAll(TOKEN)) {
    const [text, slash, hash, str, num, word] = match;
    if (slash) tokens.push({ text, color: SYNTAX.comment });
    else if (hash && hashComments) tokens.push({ text, color: SYNTAX.comment });
    else if (str) tokens.push({ text, color: SYNTAX.string });
    else if (num) tokens.push({ text, color: SYNTAX.number });
    else if (word) tokens.push({ text, color: wordColor(word, line, match.index + word.length) });
    else tokens.push({ text, color: /\s/u.test(text) ? SYNTAX.plain : SYNTAX.punct });
  }
  return tokens;
}

function wordColor(word, line, end) {
  if (KEYWORDS.has(word)) return SYNTAX.keyword;
  if (/^\s*\(/u.test(line.slice(end))) return SYNTAX.fn;
  if (/^[A-Z]/u.test(word)) return SYNTAX.type;
  return SYNTAX.plain;
}

export function paintChrome(ctx, w, h, title, s) {
  ctx.fillStyle = DEV.bg;
  ctx.fillRect(0, 0, w, h);
  const bar = s * 0.085;
  ctx.fillStyle = DEV.bar;
  ctx.fillRect(0, 0, w, bar);
  ctx.fillStyle = DEV.line;
  ctx.fillRect(0, bar - Math.max(1, s * 0.003), w, Math.max(1, s * 0.003));
  ['#ef4444', '#f59e0b', '#22c55e'].forEach((color, i) => circle(ctx, s * (0.045 + i * 0.04), bar / 2, s * 0.012, withAlpha(color, 0.85)));
  if (title) {
    ctx.fillStyle = DEV.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = mono(600, s * 0.034);
    const shown = fitText(ctx, title, w - s * 0.36);
    ctx.fillText(shown, w / 2, bar / 2 + 1);
    ctx.textAlign = 'left';
  }
  return bar;
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}

export function monoFit(ctx, maxChars, rows, width, height, cap, lineRatio = 1.5) {
  let size = Math.min(cap, height / (rows * lineRatio));
  ctx.font = mono(500, size);
  const charW = ctx.measureText('0').width;
  if (maxChars * charW > width) size *= width / (maxChars * charW);
  ctx.font = mono(500, size);
  return { size, charW: ctx.measureText('0').width, lineH: size * lineRatio };
}

export function drawTokens(ctx, tokens, x, y, charW, limit) {
  let col = 0;
  for (const token of tokens) {
    if (col >= limit) break;
    const text = token.text.slice(0, Math.max(0, limit - col));
    ctx.fillStyle = token.color;
    ctx.fillText(text, x + col * charW, y);
    col += token.text.length;
  }
}

export function caretAlpha(t) {
  return 0.55 + 0.45 * Math.cos(t * Math.PI * 2.2);
}

export function popPill(ctx, x, y, label, color, size, shown, align = 'right') {
  if (shown <= 0) return;
  ctx.font = font(800, size);
  const pw = ctx.measureText(label).width + size * 1.4;
  const ph = size * 2.1;
  const left = align === 'right' ? x - pw : align === 'center' ? x - pw / 2 : x;
  const scale = lerp(0.82, 1, easeOutBack(Math.min(1, shown)));
  ctx.save();
  ctx.globalAlpha = Math.min(1, shown * 1.4);
  ctx.translate(left + pw / 2, y);
  ctx.scale(scale, scale);
  roundRect(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2, color);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, size * 0.06);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function codeTimeline(screen, dur, start = 0) {
  const span = Math.max(1, dur - start);
  if (screen.typing === false) return { from: start, to: start, mark: start + span * 0.25 };
  const from = start + Math.min(0.4, span * 0.06);
  const to = start + span * 0.66;
  return { from, to, mark: to + 0.2 };
}

function typedCount(total, t, tl) {
  if (tl.to <= tl.from) return total;
  return Math.floor(total * window01(t, tl.from, tl.to - tl.from));
}

function paintStatusBar(ctx, w, h, s, screen, cursorLine) {
  const bar = s * 0.06;
  roundRect(ctx, 0, h - bar, w, bar, 0, DEV.accent);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.font = mono(600, s * 0.03);
  ctx.fillText(`⎇ main   ${screen.language || 'TypeScript'}`, s * 0.04, h - bar / 2 + 1);
  ctx.textAlign = 'right';
  ctx.fillText(`Ln ${cursorLine + 1}`, w - s * 0.04, h - bar / 2 + 1);
  ctx.textAlign = 'left';
  return bar;
}

function paintTab(ctx, s, bar, screen) {
  const label = screen.file || 'index.ts';
  ctx.font = mono(600, s * 0.034);
  const tw = ctx.measureText(label).width + s * 0.09;
  roundRect(ctx, s * 0.17, bar * 0.18, tw, bar * 0.82, s * 0.012, DEV.bg);
  ctx.fillStyle = DEV.text;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, s * 0.17 + s * 0.045, bar * 0.6);
  roundRect(ctx, s * 0.17, bar * 0.18, tw, Math.max(2, s * 0.005), 1, DEV.accent);
}

export function paintCode(ctx, w, h, screen, t, dur, start = 0) {
  const s = Math.min(w, h);
  const tl = codeTimeline(screen, dur, start);
  const bar = paintChrome(ctx, w, h, '', s);
  paintTab(ctx, s, bar, screen);
  const lines = screen.lines;
  const total = lines.reduce((sum, line) => sum + line.length, 0);
  let budget = typedCount(total, t, tl);
  const counts = lines.map((line) => {
    const shown = Math.min(line.length, budget);
    budget -= shown;
    return shown;
  });
  const cursorLine = Math.max(0, counts.findIndex((count, i) => count < lines[i].length));
  const typing = tl.to > tl.from && t < tl.to;
  const activeLine = typing ? cursorLine : lines.length - 1;
  const status = paintStatusBar(ctx, w, h, s, screen, activeLine);
  const padY = s * 0.04;
  const gutterChars = String(lines.length).length + 2;
  const maxChars = Math.max(...lines.map((line) => line.length), 12) + gutterChars + 1;
  const { charW, lineH } = monoFit(ctx, maxChars, Math.max(lines.length, 6), w - s * 0.08, h - bar - status - padY * 2, s * 0.064);
  const x0 = s * 0.04;
  const codeX = x0 + gutterChars * charW;
  const top = bar + padY;
  const mark = screen.highlight;
  const glow = mark === undefined ? 0 : easeOut(window01(t, tl.mark, 0.6));
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    const y = top + lineH * (i + 0.5);
    if (i === mark && glow > 0) {
      ctx.fillStyle = withAlpha(DEV.accent, 0.2 * glow);
      ctx.fillRect(0, y - lineH / 2, w, lineH);
      ctx.fillStyle = withAlpha(DEV.accent, glow);
      ctx.fillRect(0, y - lineH / 2, Math.max(3, s * 0.008), lineH);
    }
    ctx.fillStyle = i === activeLine ? DEV.muted : DEV.dim;
    ctx.textAlign = 'right';
    ctx.fillText(String(i + 1), codeX - charW * 1.4, y);
    ctx.textAlign = 'left';
    drawTokens(ctx, tokenize(line, screen.language), codeX, y, charW, counts[i]);
  });
  if (typing && t >= tl.from) {
    const y = top + lineH * (cursorLine + 0.5);
    ctx.fillStyle = withAlpha(DEV.accent2, caretAlpha(t));
    ctx.fillRect(codeX + counts[cursorLine] * charW, y - lineH * 0.36, Math.max(2, charW * 0.14), lineH * 0.72);
  }
}

export function terminalRows(screen, dur, start = 0) {
  const span = Math.max(1, dur - start);
  const natural = screen.commands.reduce((sum, command) => sum + Math.min(1.1, command.run.length * 0.05) + 0.25 + (command.output || []).length * 0.22, 0);
  const k = Math.min(1.2, (span * 0.8) / Math.max(0.1, natural));
  let at = start + Math.min(0.35, span * 0.05);
  const rows = [];
  screen.commands.forEach((command) => {
    const typeDur = Math.min(1.1, command.run.length * 0.05) * k;
    rows.push({ kind: 'cmd', text: command.run, at, typeEnd: at + typeDur });
    at += typeDur + 0.25 * k;
    (command.output || []).forEach((text) => {
      rows.push({ kind: 'out', text, at });
      at += 0.22 * k;
    });
  });
  return { rows, done: at + 0.15 };
}

function outputColor(text) {
  if (/✗|✕|\bfail|\berror|falló/iu.test(text)) return DEV.bad;
  if (/✓|✔|\bpass|\bok\b|success|listo|verde/iu.test(text)) return DEV.ok;
  if (/warn|⚠/iu.test(text)) return DEV.warn;
  return DEV.muted;
}

export function terminalTimeline(screen, dur, start = 0) {
  return { publish: terminalRows(screen, dur, start).done };
}

export function paintTerminal(ctx, w, h, screen, t, dur, start = 0) {
  const s = Math.min(w, h);
  const bar = paintChrome(ctx, w, h, screen.title || 'zsh — proyecto', s);
  const { rows, done } = terminalRows(screen, dur, start);
  const prompt = '❯ ';
  const maxChars = Math.max(...rows.map((row) => row.text.length + (row.kind === 'cmd' ? prompt.length : 0)), 16);
  const pad = s * 0.045;
  const pill = screen.done ? s * 0.12 : 0;
  const viewH = h - bar - pad * 2 - pill;
  const { charW, lineH } = monoFit(ctx, maxChars, 8, w - pad * 2, viewH, s * 0.06, 1.55);
  const reveal = rows.map((row) => easeOut(window01(t, row.at, 0.25)));
  const filled = reveal.reduce((sum, value) => sum + value, 0);
  const offset = Math.max(0, filled * lineH - viewH);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, bar + pad * 0.5, w, viewH + pad);
  ctx.clip();
  ctx.textBaseline = 'middle';
  let cursor = null;
  rows.forEach((row, i) => {
    if (reveal[i] <= 0) return;
    const y = bar + pad + lineH * (i + 0.5) - offset;
    ctx.globalAlpha = reveal[i];
    if (row.kind === 'cmd') {
      ctx.fillStyle = DEV.accent2;
      ctx.fillText(prompt, pad, y);
      const count = Math.floor(row.text.length * window01(t, row.at, row.typeEnd - row.at));
      ctx.fillStyle = DEV.text;
      ctx.fillText(row.text.slice(0, count), pad + prompt.length * charW, y);
      if (t < row.typeEnd + 0.2) cursor = { x: pad + (prompt.length + count) * charW, y };
    } else {
      ctx.fillStyle = outputColor(row.text);
      ctx.fillText(row.text, pad + charW * 2, y);
    }
  });
  ctx.globalAlpha = 1;
  if (cursor) {
    ctx.fillStyle = withAlpha(DEV.text, caretAlpha(t));
    ctx.fillRect(cursor.x, cursor.y - lineH * 0.34, charW * 0.6, lineH * 0.68);
  }
  ctx.restore();
  if (screen.done) popPill(ctx, w - pad, h - pad - pill * 0.4, `✓ ${screen.done}`, DEV.ok, s * 0.04, window01(t, done, 0.4));
}

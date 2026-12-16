import { easeInOut, easeOut, easeOutBack, font, lerp, mono, window01 } from './world3d-kit.js';
import { circle, fitFont, roundRect, sparkle, withAlpha, wrapText } from './world3d-draw.js';
import { DEV, monoFit, paintChrome, paintCode, paintTerminal, popPill, terminalTimeline } from './world3d-code.js';

const TOOLS = { read: 'leer', edit: 'editar', test: 'tests', run: 'terminal', search: 'buscar', pr: 'git', deploy: 'deploy' };
const TOOL_HINTS = [
  ['pr', /\bPR\b|pull request|merge|commit|rama/iu],
  ['test', /test|prueba/iu],
  ['deploy', /deploy|publica|producción/iu],
  ['edit', /edit|escrib|modific|crea|agrega|suma|refactor/iu],
  ['search', /busca|search|grep/iu],
  ['read', /lee|leer|read|archivo|revisa/iu],
];

export function toolOf(step) {
  if (step.tool) return step.tool;
  const hit = TOOL_HINTS.find(([, pattern]) => pattern.test(step.text));
  return hit ? hit[0] : 'run';
}

const rgbCache = new Map();
const colorProbe = document.createElement('canvas').getContext('2d');

function rgbOf(color) {
  if (!rgbCache.has(color)) {
    colorProbe.fillStyle = '#000000';
    colorProbe.fillStyle = color;
    const n = parseInt(colorProbe.fillStyle.slice(1), 16);
    rgbCache.set(color, [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  }
  return rgbCache.get(color);
}

function mixColor(a, b, p) {
  const [ca, cb] = [rgbOf(a), rgbOf(b)];
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], p))).join(',')})`;
}

function spinner(ctx, x, y, r, t, color) {
  ctx.strokeStyle = withAlpha(color, 0.25);
  ctx.lineWidth = r * 0.32;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, r, t * 5, t * 5 + Math.PI * 0.65);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function checkMark(ctx, x, y, r, pop, color) {
  const scale = lerp(0.6, 1, easeOutBack(pop));
  circle(ctx, x, y, r * scale, color);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = r * 0.28;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42 * scale, y + r * 0.02 * scale);
  ctx.lineTo(x - r * 0.1 * scale, y + r * 0.34 * scale);
  ctx.lineTo(x + r * 0.45 * scale, y - r * 0.32 * scale);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function crossMark(ctx, x, y, r, pop) {
  const scale = lerp(0.6, 1, easeOutBack(pop));
  circle(ctx, x, y, r * scale, DEV.bad);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = r * 0.26;
  ctx.lineCap = 'round';
  const k = r * 0.34 * scale;
  ctx.beginPath();
  ctx.moveTo(x - k, y - k);
  ctx.lineTo(x + k, y + k);
  ctx.moveTo(x + k, y - k);
  ctx.lineTo(x - k, y + k);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

export function agentTimeline(screen, dur) {
  const typeFrom = dur * 0.03;
  const typeTo = Math.min(typeFrom + screen.prompt.length * 0.04, dur * 0.2);
  const stepsFrom = typeTo + 0.35;
  const stepsTo = Math.max(stepsFrom + screen.steps.length * 0.35, dur * 0.62);
  const each = (stepsTo - stepsFrom) / screen.steps.length;
  const steps = screen.steps.map((_, i) => ({ from: stepsFrom + i * each, to: stepsFrom + (i + 1) * each - each * 0.12 }));
  const publish = stepsTo + 0.1;
  return { typeFrom, typeTo, steps, publish };
}

function paintAgentHeader(ctx, w, s, top, screen, t, tl) {
  const y = top + s * 0.075;
  const r = s * 0.04;
  circle(ctx, s * 0.075, y, r, DEV.accent);
  sparkle(ctx, s * 0.075, y, r * 0.6, '#ffffff');
  ctx.textBaseline = 'middle';
  ctx.fillStyle = DEV.text;
  ctx.font = font(800, s * 0.046);
  ctx.fillText(screen.name || 'Agente', s * 0.135, y - s * 0.017);
  const working = t >= tl.typeTo && t < tl.publish;
  ctx.fillStyle = t >= tl.publish ? DEV.ok : working ? DEV.accent2 : DEV.muted;
  ctx.font = mono(500, s * 0.03);
  const dots = '.'.repeat(1 + (Math.floor(t * 2.5) % 3));
  ctx.fillText(t >= tl.publish ? 'listo' : working ? `trabajando${dots}` : 'en línea', s * 0.135, y + s * 0.025);
  return top + s * 0.15;
}

function paintPrompt(ctx, w, s, top, screen, t, tl) {
  const maxW = w * 0.78;
  ctx.font = font(600, s * 0.044);
  const lines = wrapText(ctx, screen.prompt, maxW - s * 0.08);
  const lineH = s * 0.058;
  const bh = lines.length * lineH + s * 0.05;
  const bw = Math.min(maxW, Math.max(...lines.map((line) => ctx.measureText(line).width)) + s * 0.08);
  const shown = easeOut(window01(t, tl.typeFrom - 0.2, 0.3));
  if (shown <= 0) return top + bh + s * 0.04;
  const x = w - s * 0.05 - bw;
  ctx.save();
  ctx.globalAlpha = shown;
  roundRect(ctx, x, top, bw, bh, s * 0.03, DEV.accent);
  const typed = Math.floor(screen.prompt.length * window01(t, tl.typeFrom, tl.typeTo - tl.typeFrom));
  let budget = typed;
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    const part = line.slice(0, Math.max(0, budget));
    budget -= line.length + 1;
    ctx.fillText(part, x + s * 0.04, top + s * 0.025 + lineH * (i + 0.5));
  });
  ctx.restore();
  return top + bh + s * 0.04;
}

function paintStep(ctx, x, y, width, rowH, s, step, t, window) {
  const shown = easeOut(window01(t, window.from - 0.15, 0.3));
  if (shown <= 0) return;
  const done = t >= window.to;
  ctx.save();
  ctx.globalAlpha = shown;
  ctx.translate(0, (1 - shown) * s * 0.03);
  roundRect(ctx, x, y, width, rowH, s * 0.022, done ? withAlpha(DEV.ok, 0.08) : DEV.panel);
  ctx.strokeStyle = done ? withAlpha(DEV.ok, 0.35) : DEV.line;
  ctx.lineWidth = Math.max(1, s * 0.003);
  ctx.beginPath();
  ctx.roundRect(x, y, width, rowH, s * 0.022);
  ctx.stroke();
  const cy = y + rowH / 2;
  const r = rowH * 0.24;
  if (done) checkMark(ctx, x + rowH * 0.5, cy, r, window01(t, window.to, 0.35), DEV.ok);
  else spinner(ctx, x + rowH * 0.5, cy, r * 0.85, t, DEV.accent2);
  const tag = TOOLS[toolOf(step)] || 'terminal';
  ctx.font = mono(600, rowH * 0.26);
  const tagW = ctx.measureText(tag).width + rowH * 0.36;
  roundRect(ctx, x + rowH, cy - rowH * 0.22, tagW, rowH * 0.44, rowH * 0.12, withAlpha(DEV.accent, 0.22));
  ctx.fillStyle = DEV.accent2;
  ctx.textBaseline = 'middle';
  ctx.fillText(tag, x + rowH + rowH * 0.18, cy + 1);
  const textX = x + rowH + tagW + rowH * 0.22;
  const detailW = step.detail ? Math.min(width * 0.3, rowH * 3.2) : 0;
  ctx.fillStyle = DEV.text;
  fitFont(ctx, step.text, 600, rowH * 0.34, x + width - textX - detailW - rowH * 0.3);
  ctx.fillText(step.text, textX, cy + 1);
  if (step.detail && done) {
    ctx.fillStyle = DEV.ok;
    ctx.textAlign = 'right';
    fitFont(ctx, step.detail, 700, rowH * 0.3, detailW);
    ctx.fillText(step.detail, x + width - rowH * 0.3, cy + 1);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

export function paintAgent(ctx, w, h, screen, t, dur) {
  const s = Math.min(w, h);
  const tl = agentTimeline(screen, dur);
  const bar = paintChrome(ctx, w, h, screen.title || 'agente · proyecto', s);
  const afterHeader = paintAgentHeader(ctx, w, s, bar, screen, t, tl);
  const afterPrompt = paintPrompt(ctx, w, s, afterHeader, screen, t, tl);
  const pad = s * 0.05;
  const doneSpace = screen.done ? s * 0.13 : s * 0.03;
  const gap = s * 0.018;
  const rowH = Math.min(s * 0.115, (h - afterPrompt - doneSpace - gap * (screen.steps.length - 1)) / screen.steps.length);
  screen.steps.forEach((step, i) => paintStep(ctx, pad, afterPrompt + i * (rowH + gap), w - pad * 2, rowH, s, step, t, tl.steps[i]));
  const thinking = t >= tl.typeTo && t < tl.steps[0].from;
  if (thinking) {
    [0, 1, 2].forEach((k) => circle(ctx, pad + s * 0.03 + k * s * 0.03, afterPrompt + s * 0.03, s * 0.009, withAlpha(DEV.accent2, 0.4 + 0.6 * Math.abs(Math.sin(t * 5 - k * 0.7)))));
  }
  if (screen.done) popPill(ctx, w / 2, h - doneSpace / 2 - s * 0.01, `✓ ${screen.done}`, DEV.ok, s * 0.042, window01(t, tl.publish, 0.4), 'center');
}

export function diffTimeline(screen, dur) {
  const linesFrom = dur * 0.06;
  const linesTo = dur * 0.42;
  const checks = dur * 0.48;
  const button = dur * 0.56;
  const press = dur * 0.7;
  return { linesFrom, linesTo, checks, button, press, publish: press + 0.22 };
}

function diffStats(lines) {
  return { add: lines.filter((line) => line.change === 'add').length, remove: lines.filter((line) => line.change === 'remove').length };
}

function paintDiffHeader(ctx, w, s, top, screen, t, tl) {
  const pad = s * 0.05;
  const merged = t >= tl.publish;
  const label = merged ? 'Mergeado' : 'Abierto';
  const color = merged ? DEV.accent : DEV.ok;
  ctx.font = font(800, s * 0.034);
  const pw = ctx.measureText(label).width + s * 0.06;
  roundRect(ctx, pad, top + s * 0.025, pw, s * 0.06, s * 0.03, color);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, pad + s * 0.03, top + s * 0.056);
  const title = screen.number ? `${screen.title} ${screen.number}` : screen.title;
  ctx.fillStyle = DEV.text;
  fitFont(ctx, title, 800, s * 0.05, w - pad * 3 - pw);
  ctx.fillText(title, pad + pw + s * 0.025, top + s * 0.056);
  const { add, remove } = diffStats(screen.lines);
  ctx.font = mono(500, s * 0.03);
  const branch = `${screen.branch || 'feat/cambio'} → main`;
  ctx.fillStyle = DEV.muted;
  ctx.fillText(branch, pad, top + s * 0.125);
  const bx = pad + ctx.measureText(branch).width + s * 0.03;
  ctx.fillStyle = DEV.ok;
  ctx.fillText(`+${add}`, bx, top + s * 0.125);
  ctx.fillStyle = DEV.bad;
  ctx.fillText(`−${remove}`, bx + ctx.measureText(`+${add} `).width, top + s * 0.125);
  return top + s * 0.17;
}

function paintDiffLines(ctx, w, s, top, bottom, screen, t, tl) {
  const pad = s * 0.05;
  const fileH = s * 0.065;
  roundRect(ctx, pad, top, w - pad * 2, fileH, s * 0.015, DEV.bar);
  ctx.fillStyle = DEV.text;
  ctx.font = mono(600, s * 0.032);
  ctx.textBaseline = 'middle';
  ctx.fillText(screen.file || 'src/index.ts', pad + s * 0.025, top + fileH / 2 + 1);
  const lines = screen.lines;
  const maxChars = Math.max(...lines.map((line) => line.text.length), 16) + 3;
  const areaTop = top + fileH + s * 0.01;
  const { charW, lineH } = monoFit(ctx, maxChars, Math.max(lines.length, 5), w - pad * 2 - s * 0.03, bottom - areaTop, s * 0.05, 1.45);
  lines.forEach((line, i) => {
    const at = lerp(tl.linesFrom, tl.linesTo, i / Math.max(1, lines.length));
    const shown = easeOut(window01(t, at, 0.3));
    if (shown <= 0) return;
    const y = areaTop + lineH * i;
    const tint = line.change === 'add' ? DEV.ok : line.change === 'remove' ? DEV.bad : null;
    ctx.save();
    ctx.globalAlpha = shown;
    if (tint) {
      ctx.fillStyle = withAlpha(tint, 0.14);
      ctx.fillRect(pad, y, w - pad * 2, lineH);
    }
    ctx.fillStyle = tint || DEV.dim;
    ctx.fillText(line.change === 'add' ? '+' : line.change === 'remove' ? '−' : ' ', pad + s * 0.015, y + lineH / 2);
    ctx.fillStyle = line.change === 'remove' ? withAlpha(DEV.text, 0.6) : DEV.text;
    ctx.fillText(line.text, pad + s * 0.015 + charW * 2, y + lineH / 2);
    ctx.restore();
  });
}

function paintMergeButton(ctx, w, h, s, screen, t, tl) {
  const wide = w > h * 1.15;
  const pad = s * 0.05;
  const checksShown = easeOut(window01(t, tl.checks, 0.35));
  const rowY = h - pad - s * 0.12;
  if (checksShown > 0) {
    ctx.save();
    ctx.globalAlpha = checksShown;
    checkMark(ctx, pad + s * 0.025, rowY + s * 0.06, s * 0.022, window01(t, tl.checks, 0.35), DEV.ok);
    ctx.fillStyle = DEV.ok;
    ctx.textBaseline = 'middle';
    fitFont(ctx, screen.checks || 'Todos los checks pasaron', 700, s * 0.036, wide ? w * 0.45 : w - pad * 2);
    ctx.fillText(screen.checks || 'Todos los checks pasaron', pad + s * 0.065, rowY + s * 0.062);
    ctx.restore();
  }
  const shown = easeOut(window01(t, tl.button, 0.3));
  if (shown <= 0) return;
  const done = t >= tl.publish;
  const bw = wide ? w * 0.38 : w - pad * 2;
  const bh = s * 0.11;
  const bx = wide ? w - pad - bw : pad;
  const by = wide ? rowY : rowY - bh - s * 0.02;
  const press = 1 - 0.07 * Math.sin(window01(t, tl.press, 0.22) * Math.PI);
  const label = done ? `✓ ${screen.done || 'Mergeado'}` : screen.button || 'Aprobar y mergear';
  ctx.save();
  ctx.globalAlpha = shown;
  ctx.translate(bx + bw / 2, by + bh / 2);
  ctx.scale(press, press);
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh * 0.28, done ? DEV.accent : '#16a34a');
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  fitFont(ctx, label, 800, bh * 0.38, bw * 0.86);
  ctx.fillText(label, 0, 2);
  ctx.restore();
  ctx.textAlign = 'left';
  const ripple = window01(t, tl.press, 0.5);
  if (ripple > 0 && ripple < 1) circle(ctx, bx + bw / 2, by + bh / 2, bh * (0.3 + ripple * 1.3), `rgba(255,255,255,${(0.45 * (1 - ripple)).toFixed(3)})`);
}

export function paintDiff(ctx, w, h, screen, t, dur) {
  const s = Math.min(w, h);
  const tl = diffTimeline(screen, dur);
  const bar = paintChrome(ctx, w, h, screen.repo || 'Pull request', s);
  const afterHeader = paintDiffHeader(ctx, w, s, bar, screen, t, tl);
  const wide = w > h * 1.15;
  const reserved = wide ? s * 0.2 : s * 0.33;
  paintDiffLines(ctx, w, s, afterHeader, h - reserved, screen, t, tl);
  paintMergeButton(ctx, w, h, s, screen, t, tl);
}

export function pipelineTimeline(screen, dur, start = 0) {
  const span = Math.max(1, dur - start);
  const from = start + Math.min(0.3, span * 0.05);
  const to = start + span * (start > 0 ? 0.7 : 0.78);
  const each = (to - from) / screen.stages.length;
  const stages = screen.stages.map((_, i) => ({ from: from + i * each, to: from + (i + 1) * each - each * 0.08 }));
  const failed = Number.isInteger(screen.fail) && screen.fail < screen.stages.length ? screen.fail : null;
  const end = failed === null ? stages[stages.length - 1].to : stages[failed].to;
  return { stages, failed, end, publish: end };
}

function stageState(i, t, tl) {
  const window = tl.stages[i];
  if (tl.failed !== null && i > tl.failed) return { state: 'skipped', p: 0 };
  if (t < window.from) return { state: 'queued', p: 0 };
  if (t < window.to) return { state: 'running', p: (t - window.from) / (window.to - window.from) };
  return { state: i === tl.failed ? 'failed' : 'passed', p: window01(t, window.to, 0.35) };
}

function stageColor({ state, p }) {
  if (state === 'running') return DEV.warn;
  if (state === 'passed') return mixColor(DEV.warn, DEV.ok, easeInOut(p));
  if (state === 'failed') return mixColor(DEV.warn, DEV.bad, easeInOut(p));
  return DEV.dim;
}

function paintStageMark(ctx, x, y, r, status, t) {
  if (status.state === 'running') spinner(ctx, x, y, r * 0.85, t, DEV.warn);
  else if (status.state === 'passed') checkMark(ctx, x, y, r, status.p, stageColor(status));
  else if (status.state === 'failed') crossMark(ctx, x, y, r, status.p);
  else {
    ctx.strokeStyle = DEV.dim;
    ctx.lineWidth = r * 0.25;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function overallLabel(tl, t) {
  if (t < tl.end) return { label: 'En curso', color: DEV.warn };
  if (tl.failed !== null) return { label: 'Falló', color: DEV.bad };
  return { label: 'Pasó', color: DEV.ok };
}

function paintStageCard(ctx, x, y, cw, ch, s, stage, status, t, vertical) {
  const color = stageColor(status);
  roundRect(ctx, x, y, cw, ch, s * 0.025, status.state === 'queued' || status.state === 'skipped' ? DEV.panel : withAlpha(color, 0.12));
  ctx.strokeStyle = status.state === 'queued' || status.state === 'skipped' ? DEV.line : withAlpha(color, 0.6);
  ctx.lineWidth = Math.max(1.5, s * 0.004);
  ctx.beginPath();
  ctx.roundRect(x, y, cw, ch, s * 0.025);
  ctx.stroke();
  const r = Math.min(ch, cw) * (vertical ? 0.24 : 0.16);
  const markX = vertical ? x + ch * 0.5 : x + cw / 2;
  const markY = vertical ? y + ch / 2 : y + ch * 0.32;
  paintStageMark(ctx, markX, markY, r, status, t);
  ctx.fillStyle = status.state === 'skipped' ? DEV.dim : DEV.text;
  ctx.textBaseline = 'middle';
  ctx.textAlign = vertical ? 'left' : 'center';
  const nameX = vertical ? x + ch : x + cw / 2;
  const nameW = vertical ? cw - ch * 1.2 : cw * 0.88;
  fitFont(ctx, stage.name, 700, vertical ? ch * 0.32 : Math.min(ch * 0.17, s * 0.06), nameW);
  ctx.fillText(stage.name, nameX, vertical ? y + ch * (stage.detail ? 0.38 : 0.5) : y + ch * 0.64);
  if (stage.detail) {
    ctx.fillStyle = DEV.muted;
    ctx.font = mono(500, vertical ? ch * 0.22 : Math.min(ch * 0.12, s * 0.042));
    ctx.fillText(stage.detail, nameX, vertical ? y + ch * 0.7 : y + ch * 0.83);
  }
  ctx.textAlign = 'left';
  if (status.state === 'running') {
    const barW = vertical ? cw - ch * 1.2 : cw * 0.7;
    const bx = vertical ? x + ch : x + cw * 0.15;
    const by = y + ch - Math.max(3, s * 0.012) * 2;
    roundRect(ctx, bx, by, barW, Math.max(3, s * 0.008), s * 0.004, withAlpha(DEV.warn, 0.2));
    roundRect(ctx, bx, by, barW * easeInOut(status.p), Math.max(3, s * 0.008), s * 0.004, DEV.warn);
  }
}

export function paintPipeline(ctx, w, h, screen, t, dur, start = 0) {
  const s = Math.min(w, h);
  const tl = pipelineTimeline(screen, dur, start);
  const bar = paintChrome(ctx, w, h, screen.title || 'CI · main', s);
  const pad = s * 0.055;
  const overall = overallLabel(tl, t);
  ctx.fillStyle = DEV.text;
  ctx.textBaseline = 'middle';
  fitFont(ctx, screen.title || 'Pipeline', 800, s * 0.06, w * 0.55);
  ctx.fillText(screen.title || 'Pipeline', pad, bar + s * 0.08);
  popPill(ctx, w - pad, bar + s * 0.08, overall.label, overall.color, s * 0.036, 1);
  const vertical = h > w * 0.9;
  const top = bar + s * 0.16;
  const doneSpace = screen.done && tl.failed === null ? s * 0.12 : s * 0.02;
  const n = screen.stages.length;
  const areaH = h - top - pad - doneSpace;
  const gap = s * 0.03;
  screen.stages.forEach((stage, i) => {
    const status = stageState(i, t, tl);
    if (vertical) {
      const ch = Math.min(s * 0.15, (areaH - gap * (n - 1)) / n);
      paintStageCard(ctx, pad, top + i * (ch + gap), w - pad * 2, ch, s, stage, status, t, true);
      return;
    }
    const cw = (w - pad * 2 - gap * (n - 1)) / n;
    const ch = Math.min(areaH, cw * 0.95);
    const cy = top + (areaH - ch) / 2;
    if (i > 0) {
      const fill = status.state === 'queued' || status.state === 'skipped' ? 0 : 1;
      roundRect(ctx, pad + i * (cw + gap) - gap, cy + ch * 0.32 - 2, gap, 4, 2, fill ? stageColor(stageState(i - 1, t, tl)) : DEV.line);
    }
    paintStageCard(ctx, pad + i * (cw + gap), cy, cw, ch, s, stage, status, t, false);
  });
  if (screen.done && tl.failed === null) popPill(ctx, w / 2, h - pad - doneSpace * 0.35, `✓ ${screen.done}`, DEV.ok, s * 0.04, window01(t, tl.end + 0.15, 0.4), 'center');
}

export const DEV_SCREENS = new Set(['code', 'terminal', 'agent', 'diff', 'pipeline']);

const withSwitch = (painter, at) => Object.assign(painter, { switches: at === null ? [] : [0, at] });

export function devScreenPainter(screen, dur, world) {
  const start = world.publishAt ?? 0;
  if (screen.kind === 'code') return (ctx, w, h, t) => paintCode(ctx, w, h, screen, t, dur, start);
  if (screen.kind === 'terminal') return withSwitch((ctx, w, h, t) => paintTerminal(ctx, w, h, screen, t, dur, start), screen.done ? terminalTimeline(screen, dur, start).publish : null);
  if (screen.kind === 'agent') return withSwitch((ctx, w, h, t) => paintAgent(ctx, w, h, screen, t, dur), agentTimeline(screen, dur).publish);
  if (screen.kind === 'diff') return withSwitch((ctx, w, h, t) => paintDiff(ctx, w, h, screen, t, dur), diffTimeline(screen, dur).publish);
  return withSwitch((ctx, w, h, t) => paintPipeline(ctx, w, h, screen, t, dur, start), pipelineTimeline(screen, dur, start).end);
}

export function devPublishMoment(specs, dur) {
  const agent = specs.find((screen) => screen && screen.kind === 'agent');
  if (agent) return agentTimeline(agent, dur).publish;
  const diff = specs.find((screen) => screen && screen.kind === 'diff');
  return diff ? diffTimeline(diff, dur).publish : null;
}

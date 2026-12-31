import type { AnimationItemTone } from '../storyboard/motion-storyboard.schema';
import { animAttrs, esc } from './scene-html';
import type { Anim } from './scene-html';

export interface AnimationItem {
  readonly text: string;
  readonly detail?: string | undefined;
  readonly tone?: AnimationItemTone | undefined;
  readonly rows?: readonly AnimationRow[] | undefined;
}

export interface AnimationRow {
  readonly text: string;
  readonly detail?: string | undefined;
}

export interface NetworkLabels {
  readonly kicker?: string | undefined;
  readonly headline?: string | undefined;
  readonly detail?: string | undefined;
  readonly offText?: string | undefined;
  readonly prompt?: string | undefined;
  readonly sticker?: string | undefined;
}

export interface NetworkOptions {
  readonly labels?: NetworkLabels | undefined;
  readonly items?: readonly AnimationItem[] | undefined;
}

export type NetworkSfxKind = 'click' | 'shimmer' | 'impact' | 'typing' | 'whoosh';

export interface NetworkSfxEvent {
  readonly kind: NetworkSfxKind;
  readonly after: number;
}

export type Timing = (after: number, anim: string) => Anim;

const WALL_TONES: readonly AnimationItemTone[] = ['red', 'dark', 'green', 'paper', 'purple', 'blue', 'gold', 'stripes', 'brown'];

const WALL_DEFAULT: readonly AnimationItem[] = [
  { text: '-20%', detail: 'promo vencida', tone: 'red' },
  { text: 'Apagada', tone: 'dark' },
  { text: '3x2', detail: 'del mes pasado', tone: 'green' },
  { text: 'OFERTA', detail: 'logo estirado', tone: 'paper' },
  { text: 'NAVIDAD', detail: 'todavía', tone: 'purple' },
  { text: 'LIQUIDACIÓN', detail: '¿cuál?', tone: 'blue' },
  { text: '¡¡PROMO!!', detail: 'hecha a mano', tone: 'gold' },
  { text: 'SIN SEÑAL', tone: 'stripes' },
  { text: '2x1', detail: 'en otro color', tone: 'brown' },
];

const CHAT_DEFAULT: readonly AnimationItem[] = [
  { text: '¿Ya cambiaste el cartel?' },
  { text: '¿Cuál promo? Acá sigue la de Navidad', detail: 'Local 7' },
  { text: '¿Ya cambiaste el cartel?' },
  { text: 'No me llegó el archivo', detail: 'Local 22' },
  { text: '¿Ya cambiaste el cartel?' },
];

const STORES_DEFAULT: readonly AnimationItem[] = ['Centro', 'Palermo', 'Belgrano', 'Rosario', 'Córdoba', 'Mendoza'].map((name) => ({ text: `Sucursal ${name}`, detail: 'Promo nacional' }));

const MAP_HQ: readonly [number, number] = [300, 215];

const MAP_PINS: readonly (readonly [number, number])[] = [
  [62, 40], [118, 28], [176, 66], [238, 34], [300, 82], [356, 48], [420, 30], [478, 74], [536, 42],
  [84, 134], [150, 166], [214, 120], [282, 176], [344, 142], [404, 188], [470, 146], [530, 184],
  [58, 246], [126, 288], [190, 232], [256, 270], [322, 304], [390, 260], [452, 300], [522, 266],
  [96, 370], [168, 414], [246, 382], [318, 426], [400, 390],
];

const TILE_STEP = 0.11;
const WALL_STAMP = 1.55;
const MESSAGE_STEP = 0.62;
const TYPING_LEAD = 0.34;
const PUBLISH_CLICK = 1.35;
const PUBLISH_DONE = PUBLISH_CLICK + 0.55;
const SCREEN_STEP = 0.09;
const ROW_STEP = 0.12;
const ROW_UPDATE = 0.75;
const MONITOR_PERMISSION = 2.05;
const MAP_PULSE = 0.95;
const PIN_LIGHT_SPEED = 520;
const MAP_PIN_FALL = 0.035;

export interface Orientation {
  readonly rx0?: number;
  readonly ry0?: number;
  readonly rz0?: number;
  readonly s0?: number;
  readonly rx1?: number;
  readonly ry1?: number;
  readonly rz1?: number;
}

export function orient(at: Timing, after: number, pose: Orientation): string {
  return animAttrs({ ...at(after, 'orient'), parallel: true, extra: { ...pose } });
}

function itemsOr(items: readonly AnimationItem[] | undefined, fallback: readonly AnimationItem[]): readonly AnimationItem[] {
  return items && items.length > 0 ? items : fallback;
}

interface CounterParts {
  readonly prefix: string;
  readonly value: number;
  readonly suffix: string;
}

export function counterParts(text: string): CounterParts | null {
  const match = /^(\D*)(\d+)(.*)$/u.exec(text);
  return match ? { prefix: match[1] ?? '', value: Number(match[2]), suffix: match[3] ?? '' } : null;
}

function countingText(text: string, from: number, timing: Anim): string {
  const parts = counterParts(text);
  if (!parts) return esc(text);
  return `<span${animAttrs({ ...timing, extra: { ...timing.extra, from, to: parts.value, prefix: parts.prefix, suffix: parts.suffix } })}>${esc(text)}</span>`;
}

function tileMotion(tone: AnimationItemTone): string {
  if (tone === 'dark') return ' flicker';
  if (tone === 'stripes') return ' jitter';
  return '';
}

function tile(item: AnimationItem, index: number, at: Timing): string {
  const tone = item.tone ?? WALL_TONES[index % WALL_TONES.length] ?? 'dark';
  const detail = item.detail ? `<small>${esc(item.detail)}</small>` : '';
  const motion = tileMotion(tone);
  const glitch = motion ? `<span class="glitch"${animAttrs({ ...at(index * TILE_STEP + 0.5, motion.trim()), parallel: true })}></span>` : '';
  return `<div class="tile tone-${tone}"><span class="edge"></span><div class="face"${animAttrs({ ...at(index * TILE_STEP, 'power-on'), parallel: true })}><b>${esc(item.text)}</b>${detail}${glitch}</div></div>`;
}

export function screenWall(at: Timing, options: NetworkOptions): string {
  const tiles = itemsOr(options.items, WALL_DEFAULT).slice(0, 9).map((item, index) => tile(item, index, at)).join('');
  const sticker = options.labels?.sticker ? `<div class="wall-stamp"${animAttrs({ ...at(WALL_STAMP, 'stamp'), parallel: true })}>${esc(options.labels.sticker)}</div>` : '';
  const wall = `<div class="wall3d"${orient(at, 0, { ry0: -30, rx0: 12, s0: 0.84, ry1: -9, rx1: 4 })}>${tiles}</div>`;
  return `<div class="mg-anim-wall"><div class="stage3d">${wall}</div>${sticker}</div>`;
}

function chatMessage(item: AnimationItem, index: number, at: Timing): string {
  const start = 0.2 + index * MESSAGE_STEP;
  if (item.detail) {
    const typing = `<div class="msg in typing"${animAttrs({ ...at(start - TYPING_LEAD, 'typing-dots'), dur: TYPING_LEAD, parallel: true })}><i></i><i></i><i></i></div>`;
    return `${typing}<div class="msg in"${animAttrs({ ...at(start, 'bubble'), parallel: true })}><small>${esc(item.detail)}</small><span>${esc(item.text)}</span></div>`;
  }
  const ticks = `<b class="ticks"${animAttrs({ ...at(start + 0.35, 'read'), parallel: true })}></b>`;
  return `<div class="msg out"${animAttrs({ ...at(start, 'bubble'), parallel: true })}><span>${esc(item.text)}</span>${ticks}</div>`;
}

function chatCounter(sticker: string | undefined, at: Timing, messages: number): string {
  if (!sticker) return '';
  const duration = Math.max(1, messages * MESSAGE_STEP);
  const value = countingText(sticker, 2, { ...at(0.3, 'count'), dur: duration, parallel: true });
  return `<span class="chat-count"${animAttrs({ ...at(0.3, 'pop'), parallel: true })}><span class="pulse"${animAttrs({ ...at(0.6, 'pulse'), dur: duration, parallel: true })}>${value}</span></span>`;
}

export function groupChat(at: Timing, options: NetworkOptions): string {
  const messages = itemsOr(options.items, CHAT_DEFAULT);
  const header = `<div class="chat-head"><span class="avatar"></span><span class="who"><b>${esc(options.labels?.headline ?? 'Franquiciados (30)')}</b><small>${esc(options.labels?.detail ?? 'en línea')}</small></span></div>`;
  const body = `<div class="chat-body">${messages.map((item, index) => chatMessage(item, index, at)).join('')}</div>`;
  const phone = `<div class="phone3d"${orient(at, 0, { ry0: 32, rx0: 10, s0: 0.86, ry1: 7, rx1: 3 })}><span class="phone-back"></span><div class="phone">${header}${body}</div></div>`;
  return `<div class="mg-anim-chat"><div class="stage3d">${phone}</div>${chatCounter(options.labels?.sticker, at, messages.length)}</div>`;
}

function storeScreens(stores: readonly AnimationItem[], headline: string, at: Timing): string {
  return stores
    .map((item, index) => {
      const fresh = `<span class="fresh"${animAttrs({ ...at(PUBLISH_DONE + 0.2 + index * SCREEN_STEP, 'power-on'), parallel: true })}>${esc(headline)}</span>`;
      return `<div class="mini"><span class="old"></span>${fresh}<small>${esc(item.text)}</small></div>`;
    })
    .join('');
}

export function campaignPublish(at: Timing, options: NetworkOptions): string {
  const labels = options.labels ?? {};
  const stores = itemsOr(options.items, STORES_DEFAULT.slice(0, 5)).slice(0, 6);
  const headline = labels.headline ?? '2x1';
  const card = `<div class="promo-card"><span class="art"${animAttrs({ ...at(0.25, 'wipe'), parallel: true })}>${esc(headline)}</span><span class="copy"><b>${esc(labels.detail ?? 'Promo nacional')}</b><small>${esc(labels.kicker ?? 'Campañas')}</small></span></div>`;
  const progress = `<span class="progress"${animAttrs({ ...at(PUBLISH_CLICK + 0.05, 'fill'), dur: 0.45, parallel: true })}></span>`;
  const done = `<span class="done"${animAttrs({ ...at(PUBLISH_DONE, 'swap'), parallel: true })}><i class="check"></i>${esc(labels.sticker ?? 'Publicada')}</span>`;
  const button = `<span class="publish"${animAttrs({ ...at(PUBLISH_CLICK, 'press'), parallel: true })}>${progress}<span class="label">${esc(labels.prompt ?? 'Publicar en todos los locales')}</span>${done}</span>`;
  const ripple = `<span class="ripple"${animAttrs({ ...at(PUBLISH_CLICK, 'tap'), parallel: true })}></span>`;
  const cursor = `<span class="cursor"${animAttrs({ ...at(0.45, 'aim'), parallel: true })}></span>`;
  const sidebar = '<div class="side"><i class="on"></i><i></i><i></i><i></i></div>';
  const main = `<div class="main"><span class="title">${esc(labels.kicker ?? 'Campañas')}</span>${card}<div class="action">${button}${ripple}${cursor}</div></div>`;
  const keys = '<span class="keys"></span><span class="pad"></span>';
  const lid = `<div class="lid"${animAttrs({ ...at(0, 'open-lid'), parallel: true })}><span class="lid-back"></span><div class="screen">${sidebar}${main}</div></div>`;
  const laptop = `<div class="laptop3d"${orient(at, 0, { ry0: -28, rx0: 22, s0: 0.82, ry1: -7, rx1: 8 })}>${lid}<div class="deck">${keys}</div></div>`;
  const minis = `<div class="minis3d"${orient(at, 0.3, { rx0: 48, s0: 0.8, rx1: 16 })}>${storeScreens(stores, headline, at)}</div>`;
  return `<div class="mg-anim-laptop"><div class="stage3d">${laptop}</div><div class="stage3d minis-stage">${minis}</div></div>`;
}

function monitorRow(item: AnimationItem, index: number, labels: NetworkLabels, at: Timing): string {
  const detail = item.detail ? `<small>${esc(item.detail)}</small>` : '';
  const updateAt = ROW_UPDATE + index * ROW_STEP;
  const thumb = `<span class="thumb"><span class="was">${esc(labels.offText ?? 'Vieja')}</span><span class="now"${animAttrs({ ...at(updateAt, 'wipe'), parallel: true })}>${esc(labels.kicker ?? '2x1')}</span></span>`;
  const check = `<i class="check"${animAttrs({ ...at(updateAt + 0.2, 'pop'), parallel: true })}></i>`;
  const mine = index === 0 ? ` own"${animAttrs({ ...at(MONITOR_PERMISSION, 'own'), parallel: true })}` : `"${animAttrs({ ...at(MONITOR_PERMISSION, 'dim'), parallel: true })}`;
  return `<div class="row${mine}><div class="in"${animAttrs({ ...at(0.1 + index * ROW_STEP, 'left'), parallel: true })}>${thumb}<span class="name"><b>${esc(item.text)}</b>${detail}</span>${check}</div></div>`;
}

export function screenMonitor(at: Timing, options: NetworkOptions): string {
  const labels = options.labels ?? {};
  const stores = itemsOr(options.items, STORES_DEFAULT);
  const rows = stores.map((item, index) => monitorRow(item, index, labels, at)).join('');
  const countDur = ROW_UPDATE + stores.length * ROW_STEP;
  const badge = labels.sticker ? `<span class="badge"${animAttrs({ ...at(0.2, 'pop'), parallel: true })}>${countingText(labels.sticker, 0, { ...at(0.5, 'count'), dur: countDur, parallel: true })}</span>` : '';
  const pill = labels.detail ? `<div class="pill"${animAttrs({ ...at(MONITOR_PERMISSION, 'pop'), parallel: true })}><i class="lock"></i>${esc(labels.detail)}</div>` : '';
  return `<div class="mg-anim-monitor"${animAttrs({ ...at(0, 'rise'), parallel: true })}><div class="head"><b>${esc(labels.headline ?? 'Monitoreo de pantallas')}</b>${badge}</div><div class="rows">${rows}</div>${pill}</div>`;
}

function pinDistance([x, y]: readonly [number, number]): number {
  return Math.hypot(x - MAP_HQ[0], y + 19 - MAP_HQ[1]);
}

const PIN_SHAPE = 'M20 0C9 0 0 9 0 20c0 15 20 34 20 34s20-19 20-34C40 9 31 0 20 0z';

function percent(value: number, total: number): string {
  return `${String(Math.round((value / total) * 10000) / 100)}%`;
}

function mapPin(pin: readonly [number, number], index: number, at: Timing): string {
  const [x, y] = pin;
  const lightAt = MAP_PULSE + pinDistance(pin) / PIN_LIGHT_SPEED;
  const svg = `<svg viewBox="0 0 40 56"><path class="pin-body" d="${PIN_SHAPE}" /><path class="pin-body on" d="${PIN_SHAPE}"${animAttrs({ ...at(lightAt, 'swap'), parallel: true })} /><circle class="pin-hole" cx="20" cy="20" r="7" /></svg>`;
  return `<div class="spot" style="left:${percent(x, 600)};top:${percent(y + 50, 480)}"${animAttrs({ ...at(index * MAP_PIN_FALL, 'pin-fall'), parallel: true })}><span class="shadow"></span><div class="pin">${svg}</div></div>`;
}

function mapBadgeAt(): number {
  return MAP_PULSE + Math.max(...MAP_PINS.map(pinDistance)) / PIN_LIGHT_SPEED + 0.15;
}

export function storeMap(at: Timing, options: NetworkOptions): string {
  const grid = Array.from({ length: 9 }, (_, i) => `<path class="street" d="M${i * 75} 0 v480 M0 ${i * 60} h600" />`).join('');
  const blocks = MAP_PINS.filter((_, i) => i % 3 === 1).map(([x, y]) => `<rect class="block" x="${x + 14}" y="${y + 6}" width="34" height="26" rx="4" />`).join('');
  const avenues = '<path class="avenue" d="M0 330 L600 120" /><path class="avenue" d="M210 0 L280 480" />';
  const streets = `<svg class="streets" viewBox="0 0 600 480">${grid}${blocks}${avenues}</svg>`;
  const pins = MAP_PINS.map((pin, index) => mapPin(pin, index, at)).join('');
  const hqPlace = `left:${percent(MAP_HQ[0], 600)};top:${percent(MAP_HQ[1], 480)}`;
  const rings = [0, 0.28].map((delay) => `<span class="ring" style="${hqPlace}"${animAttrs({ ...at(MAP_PULSE + delay, 'ripple'), parallel: true })}></span>`).join('');
  const hq = `<div class="hq" style="${hqPlace}"${animAttrs({ ...at(MAP_PULSE - 0.3, 'pin-fall'), parallel: true })}><span class="tower"><i></i></span></div>`;
  const total = `${MAP_PINS.length}/${MAP_PINS.length} locales`;
  const badge = `<div class="map-badge"${animAttrs({ ...at(mapBadgeAt(), 'pop'), parallel: true })}>${countingText(options.labels?.headline ?? total, 0, { ...at(mapBadgeAt(), 'count'), dur: 0.6, parallel: true })}<i class="check"></i></div>`;
  const plane = `<div class="plane"${orient(at, 0, { rx0: 18, rz0: -26, s0: 0.82, rx1: 54, rz1: -10 })}>${streets}${rings}${hq}${pins}</div>`;
  return `<div class="mg-anim-map"><div class="stage3d">${plane}</div>${badge}</div>`;
}

export function networkSfx(name: string, options: NetworkOptions): readonly NetworkSfxEvent[] {
  switch (name) {
    case 'screen-wall':
      return [{ kind: 'click', after: 0 }, { kind: 'click', after: 4 * TILE_STEP }, ...(options.labels?.sticker ? [{ kind: 'impact' as const, after: WALL_STAMP }] : [])];
    case 'group-chat':
      return itemsOr(options.items, CHAT_DEFAULT).map((_, index) => ({ kind: 'click' as const, after: 0.2 + index * MESSAGE_STEP }));
    case 'campaign-publish':
      return [{ kind: 'click', after: PUBLISH_CLICK }, { kind: 'shimmer', after: PUBLISH_DONE }];
    case 'screen-monitor':
      return [{ kind: 'shimmer', after: ROW_UPDATE + 0.2 }, ...(options.labels?.detail ? [{ kind: 'click' as const, after: MONITOR_PERMISSION }] : [])];
    case 'store-map':
      return [{ kind: 'shimmer', after: MAP_PULSE }, { kind: 'impact', after: mapBadgeAt() }];
    default:
      return [];
  }
}

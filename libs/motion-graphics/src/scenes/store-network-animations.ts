import type { AnimationItemTone } from '../storyboard/motion-storyboard.schema';
import { animAttrs, esc } from './scene-html';
import type { Anim } from './scene-html';

export interface AnimationItem {
  readonly text: string;
  readonly detail?: string | undefined;
  readonly tone?: AnimationItemTone | undefined;
}

export interface NetworkLabels {
  readonly kicker?: string | undefined;
  readonly headline?: string | undefined;
  readonly detail?: string | undefined;
  readonly prompt?: string | undefined;
  readonly sticker?: string | undefined;
}

export interface NetworkOptions {
  readonly labels?: NetworkLabels | undefined;
  readonly items?: readonly AnimationItem[] | undefined;
}

type Timing = (after: number, anim: string) => Anim;

const WALL_TONES: readonly AnimationItemTone[] = ['red', 'dark', 'green', 'paper', 'purple', 'blue', 'gold', 'stripes', 'brown'];

const WALL_DEFAULT: readonly AnimationItem[] = [
  { text: '-20%', detail: 'promo vencida', tone: 'red' },
  { text: '', tone: 'dark' },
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

const MAP_PINS: readonly (readonly [number, number])[] = [
  [62, 40], [118, 28], [176, 66], [238, 34], [300, 82], [356, 48], [420, 30], [478, 74], [536, 42],
  [84, 134], [150, 166], [214, 120], [282, 176], [344, 142], [404, 188], [470, 146], [530, 184],
  [58, 246], [126, 288], [190, 232], [256, 270], [322, 304], [390, 260], [452, 300], [522, 266],
  [96, 370], [168, 414], [246, 382], [318, 426], [400, 390],
];

const ITEM_STEP = 0.14;
const MESSAGE_STEP = 0.55;
const PIN_STEP = 0.06;
const PUBLISH_CLICK = 1.5;

function itemsOr(items: readonly AnimationItem[] | undefined, fallback: readonly AnimationItem[]): readonly AnimationItem[] {
  return items && items.length > 0 ? items : fallback;
}

function tile(item: AnimationItem, index: number, at: Timing): string {
  const tone = item.tone ?? WALL_TONES[index % WALL_TONES.length];
  const detail = item.detail ? `<small>${esc(item.detail)}</small>` : '';
  return `<div class="tile tone-${tone}"${animAttrs(at(index * ITEM_STEP, 'pop'))}><b>${esc(item.text)}</b>${detail}</div>`;
}

export function screenWall(at: Timing, options: NetworkOptions): string {
  const tiles = itemsOr(options.items, WALL_DEFAULT).slice(0, 9).map((item, index) => tile(item, index, at)).join('');
  return `<div class="mg-anim-wall">${tiles}</div>`;
}

function counterParts(sticker: string): { readonly prefix: string; readonly value: number } | null {
  const match = /^(\D*)(\d+)/u.exec(sticker);
  return match ? { prefix: match[1] ?? '', value: Number(match[2]) } : null;
}

function chatCounter(sticker: string | undefined, at: Timing, messages: number): string {
  if (!sticker) return '';
  const parts = counterParts(sticker);
  const duration = Math.max(1, messages * MESSAGE_STEP);
  const value = parts ? `<span${animAttrs({ ...at(0.4, 'count'), dur: duration, extra: { from: 2, to: parts.value, prefix: parts.prefix } })}>${esc(sticker)}</span>` : esc(sticker);
  return `<span class="chat-count"${animAttrs(at(0.4, 'pop'))}>${value}</span>`;
}

function chatMessage(item: AnimationItem, index: number, at: Timing): string {
  const side = item.detail ? 'in' : 'out';
  const author = item.detail ? `<small>${esc(item.detail)}</small>` : '';
  return `<div class="msg ${side}"${animAttrs(at(0.2 + index * MESSAGE_STEP, 'rise'))}>${author}<span>${esc(item.text)}</span></div>`;
}

export function groupChat(at: Timing, options: NetworkOptions): string {
  const messages = itemsOr(options.items, CHAT_DEFAULT);
  const header = `<div class="chat-head"><span class="avatar"></span><b>${esc(options.labels?.headline ?? 'Franquiciados (30)')}</b></div>`;
  const body = `<div class="chat-body">${messages.map((item, index) => chatMessage(item, index, at)).join('')}</div>`;
  return `<div class="mg-anim-chat"><div class="phone">${header}${body}</div>${chatCounter(options.labels?.sticker, at, messages.length)}</div>`;
}

export function campaignPublish(at: Timing, options: NetworkOptions): string {
  const labels = options.labels ?? {};
  const stores = itemsOr(options.items, STORES_DEFAULT.slice(0, 5));
  const chips = stores.map((item, index) => `<span class="store"${animAttrs({ ...at(PUBLISH_CLICK + 0.25 + index * 0.08, 'select'), parallel: true })}>${esc(item.text)}</span>`).join('');
  const card = `<div class="promo-card"><span class="art">${esc(labels.headline ?? '2x1')}</span><span class="copy"><b>${esc(labels.detail ?? 'Promo nacional')}</b></span></div>`;
  const button = `<span class="publish"${animAttrs(at(PUBLISH_CLICK, 'press'))}>${esc(labels.prompt ?? 'Publicar en todos los locales')}<span class="done"${animAttrs({ ...at(PUBLISH_CLICK + 0.15, 'swap'), parallel: true })}>${esc(labels.sticker ?? 'Publicada')}</span></span>`;
  const cursor = `<span class="cursor"${animAttrs({ ...at(0.6, 'aim'), parallel: true })}></span>`;
  const sidebar = '<div class="side"><i class="on"></i><i></i><i></i><i></i></div>';
  const main = `<div class="main"><span class="title">${esc(labels.kicker ?? 'Campañas')}</span>${card}<div class="stores">${chips}</div><div class="action">${button}${cursor}</div></div>`;
  return `<div class="mg-anim-laptop"><div class="lid"><div class="screen">${sidebar}${main}</div></div><div class="base"></div></div>`;
}

function monitorRow(item: AnimationItem, index: number, thumb: string, at: Timing): string {
  const detail = item.detail ? `<small>${esc(item.detail)}</small>` : '';
  const check = `<i class="check"${animAttrs({ ...at(0.9 + index * ITEM_STEP, 'pop'), parallel: true })}></i>`;
  return `<div class="row"${animAttrs(at(0.1 + index * ITEM_STEP, 'left'))}><span class="thumb">${esc(thumb)}</span><span class="name"><b>${esc(item.text)}</b>${detail}</span>${check}</div>`;
}

export function screenMonitor(at: Timing, options: NetworkOptions): string {
  const labels = options.labels ?? {};
  const rows = itemsOr(options.items, STORES_DEFAULT).map((item, index) => monitorRow(item, index, labels.kicker ?? '2x1', at)).join('');
  const badge = labels.sticker ? `<span class="badge"${animAttrs(at(0.9, 'pop'))}>${esc(labels.sticker)}</span>` : '';
  const pill = labels.detail ? `<div class="pill"${animAttrs(at(2.1, 'pop'))}>${esc(labels.detail)}</div>` : '';
  return `<div class="mg-anim-monitor"><div class="head"><b>${esc(labels.headline ?? 'Monitoreo de pantallas')}</b>${badge}</div><div class="rows">${rows}</div>${pill}</div>`;
}

function mapPin(x: number, y: number, index: number, at: Timing): string {
  const shape = `M${x} ${y}c-11 0-19 8-19 19 0 14 19 31 19 31s19-17 19-31c0-11-8-19-19-19z`;
  const lit = `<path class="pin on" d="${shape}"${animAttrs({ ...at(0.5 + index * PIN_STEP, 'swap'), parallel: true })} />`;
  return `<g><path class="pin" d="${shape}" /><circle class="pin-hole" cx="${x}" cy="${y + 19}" r="6" />${lit}</g>`;
}

export function storeMap(at: Timing, options: NetworkOptions): string {
  const grid = Array.from({ length: 9 }, (_, i) => `<path class="street" d="M${i * 75} 0 v480 M0 ${i * 60} h600" />`).join('');
  const avenues = '<path class="avenue" d="M0 330 L600 120" /><path class="avenue" d="M210 0 L280 480" />';
  const pins = MAP_PINS.map(([x, y], index) => mapPin(x, y, index, at)).join('');
  const badgeAt = 0.5 + MAP_PINS.length * PIN_STEP + 0.2;
  const badge = `<div class="map-badge"${animAttrs(at(badgeAt, 'pop'))}>${esc(options.labels?.headline ?? `${MAP_PINS.length}/${MAP_PINS.length} locales`)}<i class="check"></i></div>`;
  return `<div class="mg-anim-map"><svg viewBox="0 0 600 480">${grid}${avenues}${pins}</svg>${badge}</div>`;
}

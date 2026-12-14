import { esc, animAttrs } from './scene-html';
import { orient } from './store-network-animations';
import type { AnimationItem, AnimationRow, NetworkOptions, NetworkSfxEvent, Timing } from './store-network-animations';

const MENU_STEP = 1.35;
const CHALK_ERASE = 0.7;
const CHALK_WRITE = 2.2;
const SCHEDULE_STEP = 0.45;
const SCHEDULE_FIRST_HOUR = 7;
const SCHEDULE_LAST_HOUR = 21;
const PROMPT_AT = 0.5;
const GENERATE_AT = 1.75;
const RESULT_AT = 2.15;
const SCHEDULED_AT = 2.75;

const MENUS_DEFAULT: readonly AnimationItem[] = [
  { text: 'Desayuno', detail: '07 a 12 h', tone: 'gold', rows: [{ text: 'Café con leche', detail: '$2.400' }, { text: 'Medialunas x3', detail: '$2.100' }, { text: 'Tostado', detail: '$4.300' }] },
  { text: 'Almuerzo', detail: '12 a 16 h', tone: 'brown', rows: [{ text: 'Milanesa con puré', detail: '$9.800' }, { text: 'Ensalada César', detail: '$7.900' }, { text: 'Menú del día', detail: '$8.500' }] },
  { text: 'Merienda', detail: '16 a 20 h', tone: 'purple', rows: [{ text: 'Café + 2 medialunas', detail: '$3.200' }, { text: 'Licuado', detail: '$3.900' }, { text: 'Torta del día', detail: '$4.500' }] },
];

const CHALK_DEFAULT: readonly AnimationItem[] = [
  { text: 'Café con leche', detail: '$2.400' },
  { text: 'Medialunas x3', detail: '$2.100' },
  { text: 'Tostado', detail: '$4.300' },
  { text: 'Exprimido', detail: '$2.900' },
];

function menusOr(items: readonly AnimationItem[] | undefined): readonly AnimationItem[] {
  return items && items.length > 0 ? items : MENUS_DEFAULT;
}

function startHour(item: AnimationItem | undefined, fallback: number): number {
  const match = /\d{1,2}/u.exec(item?.detail ?? '');
  return match ? Number(match[0]) : fallback;
}

function endHour(item: AnimationItem, fallback: number): number {
  const numbers = (item.detail ?? '').match(/\d{1,2}/gu);
  return numbers && numbers.length > 1 ? Number(numbers[1]) : fallback;
}

function clockText(hour: number, minute = 0): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function menuRows(rows: readonly AnimationRow[] | undefined): string {
  return (rows ?? []).slice(0, 4).map((row) => `<li><span>${esc(row.text)}</span><i></i><b>${esc(row.detail ?? '')}</b></li>`).join('');
}

function menuPanel(item: AnimationItem, index: number, at: Timing, badge = ''): string {
  const motion = index === 0 ? '' : animAttrs({ ...at(index * MENU_STEP, 'slide-in'), parallel: true });
  return `<div class="menu tone-${item.tone ?? 'gold'}"${motion}><header><b>${esc(item.text)}</b>${badge}<small>${esc(item.detail ?? '')}</small></header><ul>${menuRows(item.rows)}</ul></div>`;
}

function menuClock(menus: readonly AnimationItem[], at: Timing): string {
  const first = clockText(startHour(menus[1], 12) - 1, 59);
  const times = [first, ...menus.slice(1).map((item, i) => clockText(startHour(item, 12 + i * 4)))];
  const steps = times.map((_, i) => (i * MENU_STEP).toFixed(2));
  return `<div class="clock"${animAttrs({ ...at(0, 'clock'), parallel: true, extra: { times: times.join('|'), steps: steps.join('|') } })}>${first}</div>`;
}

function tvShell(screen: string, at: Timing): string {
  return `<div class="stage3d"><div class="tv3d"${orient(at, 0, { ry0: -26, rx0: 10, s0: 0.86, ry1: -6, rx1: 2 })}><span class="tv-back"></span><div class="tv-screen">${screen}</div><span class="tv-neck"></span><span class="tv-foot"></span></div></div>`;
}

export function menuBoard(at: Timing, options: NetworkOptions): string {
  const menus = menusOr(options.items).slice(0, 4);
  const panels = menus.map((item, index) => menuPanel(item, index, at)).join('');
  return `<div class="mg-anim-menuboard">${menuClock(menus, at)}${tvShell(`<div class="menus">${panels}</div>`, at)}</div>`;
}

function chalkLine(item: AnimationItem, index: number, at: Timing): string {
  return `<li${animAttrs({ ...at(CHALK_ERASE + index * 0.22, 'rub'), parallel: true })}><span>${esc(item.text)}</span><b>${esc(item.detail ?? '')}</b></li>`;
}

interface Customer {
  readonly width: number;
  readonly height: number;
  readonly shirt: string;
  readonly hair: string;
  readonly look: 'still' | 'turn' | 'phone' | 'long';
}

const CUSTOMERS: readonly Customer[] = [
  { width: 230, height: 190, shirt: '#1e3a5f', hair: '#2b1d14', look: 'phone' },
  { width: 196, height: 236, shirt: '#3f6212', hair: '#8b5a2b', look: 'long' },
  { width: 250, height: 176, shirt: '#334155', hair: '#111827', look: 'turn' },
  { width: 210, height: 214, shirt: '#7c2d12', hair: '#9ca3af', look: 'still' },
];

function headMotion(look: Customer['look'], at: Timing): string {
  if (look === 'turn') return animAttrs({ ...at(1.1, 'turn-head'), parallel: true });
  if (look === 'phone') return animAttrs({ ...at(0.8, 'look-down'), parallel: true });
  return '';
}

function customer(person: Customer, index: number, at: Timing): string {
  const style = `--w:${String(person.width)}px;--h:${String(person.height)}px;--shirt:${person.shirt};--hair:${person.hair}`;
  const head = headMotion(person.look, at);
  const glow = person.look === 'phone' ? `<span class="glow"${animAttrs({ ...at(0.8, 'glow-on'), parallel: true })}></span>` : '';
  return `<div class="customer ${person.look}" style="${style}"${animAttrs({ ...at(index * 0.17, 'sway'), parallel: true })}><span class="body"></span>${glow}<span class="head"${head}><i></i></span></div>`;
}

function crowd(at: Timing, line: string): string {
  const say = `<div class="say"${animAttrs({ ...at(1.6, 'pop'), parallel: true })}>${esc(line)}</div>`;
  return `<div class="crowd">${CUSTOMERS.map((person, index) => customer(person, index, at)).join('')}${say}</div>`;
}

export function chalkMenu(at: Timing, options: NetworkOptions): string {
  const lines = (options.items && options.items.length > 0 ? options.items : CHALK_DEFAULT).slice(0, 5);
  const written = options.labels?.headline ?? 'Almuerzo';
  const clock = options.labels?.kicker ? `<div class="clock alert"${animAttrs({ ...at(0, 'pop'), parallel: true })}>${esc(options.labels.kicker)}</div>` : '';
  const eraser = `<span class="eraser"${animAttrs({ ...at(CHALK_ERASE - 0.2, 'erase'), parallel: true })}></span>`;
  const rewrite = `<p class="rewrite"${animAttrs({ ...at(CHALK_WRITE, 'wipe'), dur: 0.9, parallel: true })}>${esc(written)}…</p>`;
  const board = `<div class="board3d"${orient(at, 0, { ry0: 24, rx0: 6, s0: 0.88, ry1: 6, rx1: 2 })}><div class="slate"><ul>${lines.map((item, i) => chalkLine(item, i, at)).join('')}</ul>${rewrite}${eraser}</div></div>`;
  return `<div class="mg-anim-chalk">${clock}<div class="stage3d">${board}</div>${crowd(at, options.labels?.detail ?? '¿Y el almuerzo?')}</div>`;
}

function scheduleBlock(item: AnimationItem, index: number, at: Timing): string {
  const span = SCHEDULE_LAST_HOUR - SCHEDULE_FIRST_HOUR;
  const from = startHour(item, SCHEDULE_FIRST_HOUR + index * 4);
  const to = endHour(item, from + 4);
  const top = ((from - SCHEDULE_FIRST_HOUR) / span) * 100;
  const height = ((to - from) / span) * 100;
  return `<div class="block tone-${item.tone ?? 'gold'}" style="top:${top.toFixed(2)}%;height:${height.toFixed(2)}%"${animAttrs({ ...at(0.6 + index * SCHEDULE_STEP, 'grow-down'), parallel: true })}><b>${esc(item.text)}</b><small>${esc(item.detail ?? '')}</small><span class="mini-menu"><i></i><i></i><i></i></span></div>`;
}

function phoneShell(content: string, at: Timing): string {
  return `<div class="stage3d"><div class="phone3d"${orient(at, 0, { ry0: 30, rx0: 8, s0: 0.86, ry1: 6, rx1: 2 })}><span class="phone-back"></span><div class="phone"><span class="notch"></span>${content}</div></div></div>`;
}

function scheduleHours(): string {
  return Array.from({ length: (SCHEDULE_LAST_HOUR - SCHEDULE_FIRST_HOUR) / 3 + 1 }, (_, i) => `<span style="top:${((i * 3) / (SCHEDULE_LAST_HOUR - SCHEDULE_FIRST_HOUR)) * 100}%">${String(SCHEDULE_FIRST_HOUR + i * 3)} h</span>`).join('');
}

export function scheduleToggleAt(options: NetworkOptions): number {
  return 0.6 + menusOr(options.items).slice(0, 4).length * SCHEDULE_STEP + 0.35;
}

export function daySchedule(at: Timing, options: NetworkOptions): string {
  const blocks = menusOr(options.items).slice(0, 4).map((item, index) => scheduleBlock(item, index, at)).join('');
  const labels = options.labels;
  const head = `<div class="app-head"><b>${esc(labels?.headline ?? 'Programación')}</b><small>${esc(labels?.detail ?? 'Pantalla del mostrador')}</small></div>`;
  const toggle = `<div class="repeat"><span>${esc(labels?.prompt ?? 'Repetir todos los días')}</span><span class="switch"${animAttrs({ ...at(scheduleToggleAt(options), 'toggle-on'), parallel: true })}><i></i></span></div>`;
  return `<div class="mg-anim-phoneapp schedule">${phoneShell(`${head}<div class="day"><div class="hours">${scheduleHours()}</div><div class="blocks">${blocks}</div></div>${toggle}`, at)}</div>`;
}

export function aiMenuPromo(at: Timing, options: NetworkOptions): string {
  const labels = options.labels;
  const menu: AnimationItem = options.items?.[0] ?? MENUS_DEFAULT[2] ?? { text: 'Merienda' };
  const prompt = labels?.prompt ?? 'Promo de medialunas para la merienda';
  const badge = `<em class="ai-badge">${esc(labels?.sticker ?? 'Promo IA')}</em>`;
  const field = `<div class="prompt"><span${animAttrs({ ...at(PROMPT_AT, 'type'), dur: 1.2, parallel: true, extra: { text: prompt } })}>${esc(prompt)}</span></div>`;
  const button = `<div class="generate"${animAttrs({ ...at(GENERATE_AT, 'press'), parallel: true })}>${esc(labels?.detail ?? 'Generar')}<span class="spark"${animAttrs({ ...at(GENERATE_AT, 'tap'), parallel: true })}></span></div>`;
  const result = `<div class="result"${animAttrs({ ...at(RESULT_AT, 'power-on'), parallel: true })}>${menuPanel(menu, 0, at, badge)}</div>`;
  const done = `<div class="done"${animAttrs({ ...at(SCHEDULED_AT, 'pop'), parallel: true })}><span class="check"></span>${esc(labels?.headline ?? 'Programada a las 16 h')}</div>`;
  const head = `<div class="app-head"><b>${esc(labels?.kicker ?? 'Crear con IA')}</b></div>`;
  return `<div class="mg-anim-phoneapp ai">${phoneShell(`${head}${field}${button}${result}${done}`, at)}</div>`;
}

export function foodServiceSfx(name: string, options: NetworkOptions): readonly NetworkSfxEvent[] {
  switch (name) {
    case 'chalk-menu':
      return [{ kind: 'whoosh', after: CHALK_ERASE - 0.1 }, { kind: 'whoosh', after: CHALK_ERASE + 0.6 }];
    case 'menu-board':
      return menusOr(options.items).slice(1, 4).flatMap((_, i) => [{ kind: 'click' as const, after: (i + 1) * MENU_STEP - 0.05 }, { kind: 'shimmer' as const, after: (i + 1) * MENU_STEP + 0.1 }]);
    case 'day-schedule':
      return [...menusOr(options.items).slice(0, 4).map((_, i) => ({ kind: 'click' as const, after: 0.6 + i * SCHEDULE_STEP })), { kind: 'shimmer', after: scheduleToggleAt(options) }];
    case 'ai-menu-promo':
      return [{ kind: 'typing', after: PROMPT_AT }, { kind: 'click', after: GENERATE_AT }, { kind: 'shimmer', after: RESULT_AT }, { kind: 'impact', after: SCHEDULED_AT }];
    default:
      return [];
  }
}

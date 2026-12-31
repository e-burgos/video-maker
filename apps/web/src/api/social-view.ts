import type { Language } from '../i18n/language';

import type { CalendarEntry } from './social-types';

export const SOCIAL_TIME_ZONE = 'America/Argentina/Buenos_Aires';

const BUENOS_AIRES_OFFSET = '-03:00';
const DAY_MS = 24 * 60 * 60 * 1000;

export type CalendarView = 'week' | 'month';

export type CalendarRange = { from: string; to: string; days: string[] };

export function socialFileUrl(pieceId: string, file: string): string {
  const relative = file.replace(`social/${pieceId}/`, '');
  const encoded = relative
    .split('/')
    .filter((segment) => segment.length > 0)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `/api/social/pieces/${encodeURIComponent(pieceId)}/files/${encoded}`;
}

export function isPdfFile(file: string): boolean {
  return file.toLowerCase().endsWith('.pdf');
}

export function pieceImageFiles(files: readonly string[]): string[] {
  return files.filter((file) => !isPdfFile(file));
}

export function pieceDocumentFile(files: readonly string[]): string | null {
  return files.find(isPdfFile) ?? null;
}

function partsIn(iso: string, options: Intl.DateTimeFormatOptions): Record<string, string> {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SOCIAL_TIME_ZONE,
    hourCycle: 'h23',
    ...options,
  }).formatToParts(new Date(iso));
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

export function buenosAiresDateKey(iso: string): string {
  const parts = partsIn(iso, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${parts['year']}-${parts['month']}-${parts['day']}`;
}

export function buenosAiresTime(iso: string): string {
  const parts = partsIn(iso, { hour: '2-digit', minute: '2-digit' });
  return `${parts['hour']}:${parts['minute']}`;
}

export function toLocalInputValue(iso: string): string {
  return `${buenosAiresDateKey(iso)}T${buenosAiresTime(iso)}`;
}

export function fromLocalInputValue(value: string): string {
  return new Date(`${value}:00${BUENOS_AIRES_OFFSET}`).toISOString();
}

function keyToDate(key: string): Date {
  return new Date(`${key}T00:00:00Z`);
}

function dateToKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(key: string, days: number): string {
  return dateToKey(new Date(keyToDate(key).getTime() + days * DAY_MS));
}

export function mondayOf(key: string): string {
  const weekday = keyToDate(key).getUTCDay();
  return addDays(key, -((weekday + 6) % 7));
}

function daysBetween(first: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => addDays(first, index));
}

function monthGridDays(key: string): string[] {
  const firstOfMonth = `${key.slice(0, 7)}-01`;
  const start = mondayOf(firstOfMonth);
  const nextMonth = new Date(Date.UTC(keyToDate(firstOfMonth).getUTCFullYear(), keyToDate(firstOfMonth).getUTCMonth() + 1, 1));
  const lastOfMonth = addDays(dateToKey(nextMonth), -1);
  const end = addDays(mondayOf(lastOfMonth), 6);
  const count = Math.round((keyToDate(end).getTime() - keyToDate(start).getTime()) / DAY_MS) + 1;
  return daysBetween(start, count);
}

export function calendarRange(view: CalendarView, anchor: string): CalendarRange {
  const days = view === 'week' ? daysBetween(mondayOf(anchor), 7) : monthGridDays(anchor);
  const first = days[0] as string;
  const last = days[days.length - 1] as string;
  return {
    from: new Date(`${first}T00:00:00${BUENOS_AIRES_OFFSET}`).toISOString(),
    to: new Date(`${addDays(last, 1)}T00:00:00${BUENOS_AIRES_OFFSET}`).toISOString(),
    days,
  };
}

export function shiftAnchor(view: CalendarView, anchor: string, direction: 1 | -1): string {
  if (view === 'week') {
    return addDays(anchor, 7 * direction);
  }
  const date = keyToDate(anchor);
  return dateToKey(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + direction, 1)));
}

export function todayKey(now: Date = new Date()): string {
  return buenosAiresDateKey(now.toISOString());
}

export function entriesByDay(entries: readonly CalendarEntry[]): Map<string, CalendarEntry[]> {
  const grouped = new Map<string, CalendarEntry[]>();
  const sorted = [...entries].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  for (const entry of sorted) {
    const key = buenosAiresDateKey(entry.scheduledAt);
    grouped.set(key, [...(grouped.get(key) ?? []), entry]);
  }
  return grouped;
}

function localeOf(language: Language): string {
  return language === 'es' ? 'es-AR' : 'en-US';
}

export function formatDayHeader(key: string, language: Language): string {
  return new Intl.DateTimeFormat(localeOf(language), { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(keyToDate(key));
}

export function formatWeekday(key: string, language: Language): string {
  return new Intl.DateTimeFormat(localeOf(language), { weekday: 'short', timeZone: 'UTC' }).format(keyToDate(key));
}

export function formatRangeTitle(view: CalendarView, anchor: string, language: Language): string {
  const options: Intl.DateTimeFormatOptions =
    view === 'month'
      ? { month: 'long', year: 'numeric', timeZone: 'UTC' }
      : { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' };
  const key = view === 'week' ? mondayOf(anchor) : anchor;
  const title = new Intl.DateTimeFormat(localeOf(language), options).format(keyToDate(key));
  return title.charAt(0).toUpperCase() + title.slice(1);
}

export function formatDateTimeInBuenosAires(iso: string, language: Language): string {
  return new Intl.DateTimeFormat(localeOf(language), {
    timeZone: SOCIAL_TIME_ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso));
}

const HASHTAG_LINE = /^(#[\p{L}\p{N}_]+\s*)+$/u;

export function splitComposedCaption(composed: string): { caption: string; hashtags: string[] } {
  const paragraphs = composed.trim().split(/\n\s*\n/u);
  const last = (paragraphs[paragraphs.length - 1] ?? '').trim();
  if (!HASHTAG_LINE.test(last)) {
    return { caption: composed.trim(), hashtags: [] };
  }
  return { caption: paragraphs.slice(0, -1).join('\n\n').trim(), hashtags: last.split(/\s+/u).filter((tag: string) => tag !== '') };
}

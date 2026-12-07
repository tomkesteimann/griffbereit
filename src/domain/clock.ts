/**
 * Zeit-Hilfen. Alle Tagesgrenzen sind lokal (nicht UTC), damit „heute“ zur Uhr auf dem Gerät passt.
 * Der Dev-Modus kann die Zeit vorspulen (offsetDays).
 */

const DAY_MS = 24 * 60 * 60 * 1000;

let offsetDays = 0;

export function setTimeOffsetDays(days: number) {
  offsetDays = days;
}

export function getTimeOffsetDays() {
  return offsetDays;
}

export function now(): Date {
  return new Date(Date.now() + offsetDays * DAY_MS);
}

export function nowIso(): string {
  return now().toISOString();
}

/** Lokaler Tagesschlüssel YYYY-MM-DD. */
export function dayKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(key: string, days: number): string {
  const d = parseDayKey(key);
  d.setDate(d.getDate() + days);
  return dayKey(d);
}

export function daysBetween(fromKey: string, toKey: string): number {
  return Math.round((parseDayKey(toKey).getTime() - parseDayKey(fromKey).getTime()) / DAY_MS);
}

/** Montag der Woche, in der der Tag liegt. */
export function startOfWeek(key: string): string {
  const d = parseDayKey(key);
  const weekday = (d.getDay() + 6) % 7; // Mo = 0
  return addDays(key, -weekday);
}

export const WEEKDAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export function greeting(date: Date): string {
  const h = date.getHours();
  if (h < 5) return 'Noch wach?';
  if (h < 11) return 'Guten Morgen';
  if (h < 17) return 'Hallo';
  if (h < 22) return 'Guten Abend';
  return 'Späte Session?';
}

/**
 * Leitet aus allen gespeicherten Ereignissen den kompletten Fortschritt ab.
 * Reine Funktion: gleiche Ereignisse + gleicher Tag = gleiches Ergebnis.
 */
import { INSTRUMENTS } from '../content';
import type { InstrumentId } from '../content/types';
import { addDays, dayKey } from './clock';
import type { AppData, PracticeEvent } from './events';
import { computeSongMemory, type SongMemory } from './spacedRepetition';
import { computeStreak, minutesByDay, weekProgress, type StreakState } from './streak';
import { completedUnits, learnedChords, nextUnit, unlockedSongIds } from './unlocks';
import { computeXp, cpmKey, levelProgress, type XpSummary } from './xp';

export interface InstrumentProgress {
  instrument: InstrumentId;
  xp: number;
  level: ReturnType<typeof levelProgress>;
  learned: Set<string>;
  completed: Set<string>;
  unlocked: Set<string>;
  nextUnitId: string | null;
  cpm: { at: string; chords: [string, string]; count: number }[];
  cpmBest: Map<string, number>;
  minutesTotal: number;
}

export interface Derived {
  today: string;
  xp: XpSummary;
  minutesByDay: Map<string, number>;
  streak: StreakState;
  week: ReturnType<typeof weekProgress>;
  memory: Map<string, SongMemory>;
  instruments: Record<InstrumentId, InstrumentProgress>;
  totalMinutes: number;
}

function sorted(events: PracticeEvent[]) {
  return [...events].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}

export function deriveProgress(data: AppData, today: string): Derived {
  const events = sorted(data.events);
  const xp = computeXp(events);
  const byDay = minutesByDay(events);
  const streak = computeStreak(byDay, today);
  const week = weekProgress(byDay, streak, today);
  const memory = computeSongMemory(events);

  const instruments = {} as Record<InstrumentId, InstrumentProgress>;
  for (const instrument of INSTRUMENTS) {
    const learned = learnedChords(events, instrument);
    const completed = completedUnits(events, instrument);
    const cpm = events
      .filter((e): e is Extract<PracticeEvent, { type: 'cpm' }> => e.type === 'cpm' && e.instrument === instrument)
      .map((e) => ({ at: e.at, chords: e.chords, count: e.count }));
    const cpmBest = new Map<string, number>();
    for (const c of cpm) {
      const key = cpmKey(instrument, c.chords);
      cpmBest.set(key, Math.max(cpmBest.get(key) ?? 0, c.count));
    }
    const minutesTotal =
      events
        .filter((e) => e.type === 'practice' && e.instrument === instrument)
        .reduce((s, e) => s + (e.type === 'practice' ? e.seconds : 0), 0) / 60;
    instruments[instrument] = {
      instrument,
      xp: xp.byInstrument[instrument],
      level: levelProgress(xp.byInstrument[instrument]),
      learned,
      completed,
      unlocked: unlockedSongIds(instrument, learned),
      nextUnitId: nextUnit(instrument, completed)?.unit.id ?? null,
      cpm,
      cpmBest,
      minutesTotal,
    };
  }
  const totalMinutes = [...byDay.values()].reduce((a, b) => a + b, 0);
  return { today, xp, minutesByDay: byDay, streak, week, memory, instruments, totalMinutes };
}

/** Letzte n Tage (inkl. heute) mit Minuten, für Diagramme. */
export function lastDays(byDay: Map<string, number>, today: string, n: number) {
  const out: { key: string; minutes: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const key = addDays(today, -i);
    out.push({ key, minutes: byDay.get(key) ?? 0 });
  }
  return out;
}

export function todayKey(date: Date) {
  return dayKey(date);
}

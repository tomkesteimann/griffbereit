import { RULES } from '../config/app';
import { addDays, dayKey, startOfWeek } from './clock';
import type { PracticeEvent } from './events';

/** Aktive Spielminuten pro lokalem Tag (alle Instrumente zusammen). */
export function minutesByDay(events: PracticeEvent[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const e of events) {
    if (e.type !== 'practice') continue;
    const day = dayKey(e.at);
    map.set(day, (map.get(day) ?? 0) + e.seconds / 60);
  }
  return map;
}

export interface StreakState {
  current: number;
  best: number;
  freezes: number;
  todayDone: boolean;
  todayMinutes: number;
  /** Tage, die ein Streak-Freeze gerettet hat. */
  frozenDays: Set<string>;
  /** Tage, an denen das Tagesminimum erreicht wurde. */
  metDays: Set<string>;
  /** true, wenn gestern ein Freeze eingesprungen ist (für eine freundliche Meldung). */
  freezeUsedRecently: boolean;
}

export function computeStreak(byDay: Map<string, number>, today: string): StreakState {
  const min = RULES.streakMinMinutes;
  const metDays = new Set([...byDay].filter(([, m]) => m >= min).map(([d]) => d));
  const frozenDays = new Set<string>();
  const todayMinutes = byDay.get(today) ?? 0;
  const todayDone = todayMinutes >= min;

  const allDays = [...byDay.keys()].sort();
  if (allDays.length === 0) {
    return { current: 0, best: 0, freezes: 0, todayDone, todayMinutes, frozenDays, metDays, freezeUsedRecently: false };
  }

  let streak = 0;
  let best = 0;
  let freezes = 0;
  let sinceEarn = 0;
  let lastFrozen = '';
  const first = allDays[0] < today ? allDays[0] : today;

  // Alle Tage bis gestern durchgehen; heute zählt nur, wenn schon geschafft (sonst ist der Tag noch offen).
  for (let day = first; day < today; day = addDays(day, 1)) {
    if (metDays.has(day)) {
      streak++;
      sinceEarn++;
      if (sinceEarn >= RULES.freezeEveryStreakDays) {
        freezes = Math.min(RULES.maxFreezes, freezes + 1);
        sinceEarn = 0;
      }
    } else if (streak > 0 && freezes > 0) {
      freezes--;
      frozenDays.add(day);
      lastFrozen = day;
    } else {
      streak = 0;
      sinceEarn = 0;
    }
    best = Math.max(best, streak);
  }
  if (todayDone) {
    streak++;
    sinceEarn++;
    if (sinceEarn >= RULES.freezeEveryStreakDays) {
      freezes = Math.min(RULES.maxFreezes, freezes + 1);
    }
  }
  best = Math.max(best, streak);
  return {
    current: streak,
    best,
    freezes,
    todayDone,
    todayMinutes,
    frozenDays,
    metDays,
    freezeUsedRecently: lastFrozen === addDays(today, -1),
  };
}

export interface WeekDay {
  key: string;
  minutes: number;
  met: boolean;
  frozen: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export function weekProgress(byDay: Map<string, number>, streak: StreakState, today: string) {
  const monday = startOfWeek(today);
  const days: WeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const key = addDays(monday, i);
    days.push({
      key,
      minutes: byDay.get(key) ?? 0,
      met: streak.metDays.has(key),
      frozen: streak.frozenDays.has(key),
      isToday: key === today,
      isFuture: key > today,
    });
  }
  return { days, metCount: days.filter((d) => d.met).length };
}

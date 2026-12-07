import { RULES } from '../config/app';
import type { InstrumentId } from '../content/types';
import { dayKey } from './clock';
import type { PracticeEvent } from './events';

export function xpForLevel(level: number): number {
  return RULES.levelXpFactor * level * (level - 1);
}

export function levelForXp(xp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  return level;
}

export function levelProgress(xp: number) {
  const level = levelForXp(xp);
  const floor = xpForLevel(level);
  const ceil = xpForLevel(level + 1);
  return { level, current: xp - floor, needed: ceil - floor, ratio: (xp - floor) / (ceil - floor) };
}

export interface XpSummary {
  total: number;
  byInstrument: Record<InstrumentId, number>;
  /** XP pro Ereignis-ID (für „+20 XP“-Anzeigen). */
  byEvent: Map<string, number>;
  byDay: Map<string, number>;
}

export function cpmKey(instrument: InstrumentId, chords: [string, string]) {
  return `${instrument}:${[...chords].sort().join('-')}`;
}

/** Berechnet die XP aus allen Ereignissen. Reihenfolge der Ereignisse = zeitlich. */
export function computeXp(events: PracticeEvent[]): XpSummary {
  const byInstrument: Record<InstrumentId, number> = { guitar: 0, ukulele: 0, piano: 0 };
  const byEvent = new Map<string, number>();
  const byDay = new Map<string, number>();
  const minutesPerDay = new Map<string, number>();
  const cpmBest = new Map<string, number>();
  const unitsRewarded = new Set<string>();
  let total = 0;

  for (const e of events) {
    let xp = 0;
    const day = dayKey(e.at);
    switch (e.type) {
      case 'practice': {
        const before = minutesPerDay.get(day) ?? 0;
        const minutes = e.seconds / 60;
        const after = before + minutes;
        minutesPerDay.set(day, after);
        const cap = RULES.maxXpMinutesPerDay;
        const countable = Math.max(0, Math.min(after, cap) - Math.min(before, cap));
        xp = Math.round(countable * RULES.xpPerActiveMinute);
        break;
      }
      case 'unit_complete': {
        // Nur der erste echte Abschluss gibt Einheiten-XP, Wiederholungen zählen über die Spielminuten.
        const key = `${e.instrument}:${e.unitId}`;
        if (!e.skipped && !unitsRewarded.has(key)) {
          xp = RULES.xpUnitComplete;
          unitsRewarded.add(key);
        }
        break;
      }
      case 'song_review':
        xp = RULES.xpSongReview;
        break;
      case 'cpm': {
        const key = cpmKey(e.instrument, e.chords);
        const best = cpmBest.get(key);
        if (best !== undefined && e.count > best) xp = RULES.xpCpmPersonalBest;
        if (best === undefined || e.count > best) cpmBest.set(key, e.count);
        break;
      }
      case 'xp_grant':
        xp = e.amount;
        break;
      case 'chords_known':
      case 'session_complete':
        xp = 0;
        break;
    }
    if (xp) {
      total += xp;
      byInstrument[e.instrument] += xp;
      byEvent.set(e.id, xp);
      byDay.set(day, (byDay.get(day) ?? 0) + xp);
    }
  }
  return { total, byInstrument, byEvent, byDay };
}

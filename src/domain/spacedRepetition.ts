import { RULES } from '../config/app';
import type { InstrumentId } from '../content/types';
import { addDays, dayKey } from './clock';
import type { PracticeEvent, Rating } from './events';

export interface SongMemory {
  songId: string;
  instrument: InstrumentId;
  /** Index in RULES.srIntervalsDays. */
  step: number;
  lastRating: Rating;
  lastDay: string;
  dueDay: string;
  reviews: number;
}

export function memoryKey(instrument: InstrumentId, songId: string) {
  return `${instrument}:${songId}`;
}

/**
 * Wendet eine Bewertung an.
 * sitzt → nächster, längerer Abstand · wackelig → gleicher Abstand nochmal · weg → zurück auf 1 Tag.
 */
export function applyReview(
  prev: SongMemory | undefined,
  rating: Rating,
  day: string,
  songId: string,
  instrument: InstrumentId,
): SongMemory {
  const intervals = RULES.srIntervalsDays;
  const last = intervals.length - 1;
  let step: number;
  if (!prev) {
    step = rating === 'sitzt' ? 1 : 0;
  } else if (rating === 'sitzt') {
    step = Math.min(prev.step + 1, last);
  } else if (rating === 'wackelig') {
    step = prev.step;
  } else {
    step = 0;
  }
  return {
    songId,
    instrument,
    step,
    lastRating: rating,
    lastDay: day,
    dueDay: addDays(day, intervals[step]),
    reviews: (prev?.reviews ?? 0) + 1,
  };
}

export function computeSongMemory(events: PracticeEvent[]): Map<string, SongMemory> {
  const map = new Map<string, SongMemory>();
  for (const e of events) {
    if (e.type !== 'song_review') continue;
    const key = memoryKey(e.instrument, e.songId);
    map.set(key, applyReview(map.get(key), e.rating, dayKey(e.at), e.songId, e.instrument));
  }
  return map;
}

export function dueSongs(memory: Map<string, SongMemory>, instrument: InstrumentId, today: string) {
  return [...memory.values()]
    .filter((m) => m.instrument === instrument && m.dueDay <= today)
    .sort((a, b) => (a.dueDay < b.dueDay ? -1 : a.dueDay > b.dueDay ? 1 : a.step - b.step));
}

import type { InstrumentId, Song } from '../../content/types';
import type { Derived } from '../../domain/progress';
import { memoryKey } from '../../domain/spacedRepetition';
import { songPlayability } from '../../domain/unlocks';

export type SongStatus = 'locked' | 'incomplete' | 'unlocked' | 'practiced' | 'mastered';

export const STATUS_LABEL: Record<SongStatus, string> = {
  locked: 'Gesperrt',
  incomplete: 'In Arbeit',
  unlocked: 'Freigeschaltet',
  practiced: 'Geübt',
  mastered: 'Sitzt',
};

export const STATUS_BADGE: Record<SongStatus, string> = {
  locked: 'badge--muted',
  incomplete: 'badge--muted',
  unlocked: 'badge--accent',
  practiced: 'badge--sun',
  mastered: 'badge--mint',
};

export function songStatus(song: Song, instrument: InstrumentId, progress: Derived): SongStatus {
  if (song.incomplete) return 'incomplete';
  const p = progress.instruments[instrument];
  if (!p.unlocked.has(song.id)) return 'locked';
  const mem = progress.memory.get(memoryKey(instrument, song.id));
  if (!mem) return 'unlocked';
  return mem.lastRating === 'sitzt' ? 'mastered' : 'practiced';
}

export function missingChords(song: Song, instrument: InstrumentId, progress: Derived) {
  return songPlayability(song, instrument, progress.instruments[instrument].learned).missing;
}

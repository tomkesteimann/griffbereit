/**
 * Speichert das Ergebnis einer Einheit oder eines Songs und berechnet, was sich dadurch geändert hat
 * (XP, Streak, neu freigeschaltete Songs) – für die Erfolgs-Anzeige.
 */
import type { InstrumentId } from '../../content/types';
import { dayKey, now } from '../../domain/clock';
import { emptyAppData, type PracticeEventInput } from '../../domain/events';
import { deriveProgress } from '../../domain/progress';
import { useApp } from '../../state/store';

export interface CompletionResult {
  xpGained: number;
  seconds: number;
  source: 'mic' | 'timer';
  newSongIds: string[];
  newChords: string[];
  streakBefore: number;
  streakAfter: number;
  todayJustDone: boolean;
  levelUp: number | null;
}

export function recordCompletion(
  instrument: InstrumentId,
  practice: { seconds: number; source: 'mic' | 'timer' },
  extra: PracticeEventInput[],
): CompletionResult {
  const state = useApp.getState();
  const today = dayKey(now());
  const before = deriveProgress({ ...emptyAppData(), events: state.data.events }, today);
  const inputs: PracticeEventInput[] = [];
  if (practice.seconds >= 3) inputs.push({ type: 'practice', instrument, seconds: practice.seconds, source: practice.source });
  inputs.push(...extra);
  state.addEvents(inputs);
  const after = deriveProgress({ ...emptyAppData(), events: useApp.getState().data.events }, today);
  const b = before.instruments[instrument];
  const a = after.instruments[instrument];
  return {
    xpGained: after.xp.total - before.xp.total,
    seconds: practice.seconds,
    source: practice.source,
    newSongIds: [...a.unlocked].filter((id) => !b.unlocked.has(id)),
    newChords: [...a.learned].filter((c) => !b.learned.has(c)),
    streakBefore: before.streak.current,
    streakAfter: after.streak.current,
    todayJustDone: !before.streak.todayDone && after.streak.todayDone,
    levelUp: a.level.level > b.level.level ? a.level.level : null,
  };
}

export function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

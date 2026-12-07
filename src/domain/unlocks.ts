/**
 * Was kann man schon? Gelernte Akkorde, erledigte Einheiten und welche Songs damit spielbar sind.
 */
import { chordData, songs, unitsById, unitsInOrder } from '../content';
import type { InstrumentId, Song } from '../content/types';
import type { PracticeEvent } from './events';
import { parseChord, simplifyChord, transposeChord } from './music';

export function completedUnits(events: PracticeEvent[], instrument: InstrumentId): Set<string> {
  const set = new Set<string>();
  for (const e of events) {
    if (e.type === 'unit_complete' && e.instrument === instrument) set.add(e.unitId);
  }
  return set;
}

export function learnedChords(events: PracticeEvent[], instrument: InstrumentId): Set<string> {
  const set = new Set<string>();
  for (const e of events) {
    if (e.instrument !== instrument) continue;
    if (e.type === 'unit_complete') {
      unitsById.get(e.unitId)?.unit.teaches.forEach((c) => set.add(c));
    } else if (e.type === 'chords_known') {
      e.chords.forEach((c) => set.add(c));
    }
  }
  return set;
}

export type UnitState = 'done' | 'current' | 'locked';

export function nextUnit(instrument: InstrumentId, completed: Set<string>) {
  return unitsInOrder[instrument].find((ref) => !completed.has(ref.unit.id)) ?? null;
}

export function unitState(unitId: string, completed: Set<string>): UnitState {
  if (completed.has(unitId)) return 'done';
  const ref = unitsById.get(unitId);
  if (!ref) return 'locked';
  const next = nextUnit(ref.instrument, completed);
  return next?.unit.id === unitId ? 'current' : 'locked';
}

export interface ChordCheck {
  ok: boolean;
  /** Falls vereinfacht oder ersetzt: was man stattdessen spielt. */
  playAs?: string;
}

export function checkChord(chord: string, learned: Set<string>): ChordCheck {
  if (learned.has(chord)) return { ok: true };
  const candidates: string[] = [];
  const p = parseChord(chord);
  if (p?.bass) candidates.push(chord.split('/')[0]);
  const simple = simplifyChord(chord, chordData);
  candidates.push(simple);
  for (const c of [chord, ...candidates]) {
    for (const sub of chordData.substitutes[c] ?? []) candidates.push(sub);
  }
  for (const c of candidates) {
    if (c !== chord && learned.has(c)) return { ok: true, playAs: c };
  }
  return { ok: false };
}

export interface SongPlayability {
  playable: boolean;
  /** Akkorde, die man auf diesem Instrument spielt (Klavier ggf. transponiert). */
  chords: string[];
  missing: string[];
  playAs: Record<string, string>;
  /** Halbtöne, um die die Griffe für dieses Instrument verschoben werden (nur Klavier). */
  transpose: number;
  /** Kapo für dieses Instrument (Klavier: 0). */
  capo: number;
}

function requiredChords(song: Song): string[] {
  return song.chords;
}

function evaluate(chords: string[], learned: Set<string>) {
  const missing: string[] = [];
  const playAs: Record<string, string> = {};
  for (const c of chords) {
    const r = checkChord(c, learned);
    if (!r.ok) missing.push(c);
    else if (r.playAs) playAs[c] = r.playAs;
  }
  return { missing, playAs };
}

export function songPlayability(song: Song, instrument: InstrumentId, learned: Set<string>): SongPlayability {
  const base = requiredChords(song);
  if (song.incomplete || base.length === 0) {
    return { playable: false, chords: [], missing: [], playAs: {}, transpose: 0, capo: 0 };
  }
  if (instrument !== 'piano') {
    const r = evaluate(base, learned);
    return { playable: r.missing.length === 0, chords: base, ...r, transpose: 0, capo: song.capo };
  }
  // Klavier: am liebsten in Originaltonart, sonst in der Gitarren-Tonart (ohne Kapo).
  const original = song.capo ? base.map((c) => transposeChord(c, song.capo)) : base;
  const rOrig = evaluate(original, learned);
  if (rOrig.missing.length === 0 || !song.capo) {
    return { playable: rOrig.missing.length === 0, chords: original, ...rOrig, transpose: song.capo, capo: 0 };
  }
  const rShape = evaluate(base, learned);
  if (rShape.missing.length === 0) {
    return { playable: true, chords: base, ...rShape, transpose: 0, capo: 0 };
  }
  const better = rShape.missing.length < rOrig.missing.length;
  return better
    ? { playable: false, chords: base, ...rShape, transpose: 0, capo: 0 }
    : { playable: false, chords: original, ...rOrig, transpose: song.capo, capo: 0 };
}

export function unlockedSongIds(instrument: InstrumentId, learned: Set<string>): Set<string> {
  return new Set(songs.filter((s) => songPlayability(s, instrument, learned).playable).map((s) => s.id));
}

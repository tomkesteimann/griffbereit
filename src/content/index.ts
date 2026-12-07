import chordsJson from './chords.json';
import patternsJson from './patterns.json';
import songsJson from './songs.json';
import guitarPath from './paths/guitar.json';
import ukulelePath from './paths/ukulele.json';
import pianoPath from './paths/piano.json';
import type {
  ChordData,
  InstrumentId,
  LearningPath,
  PathSection,
  PatternData,
  Song,
  Unit,
} from './types';

export * from './types';

export const chordData = chordsJson as unknown as ChordData;
export const patterns = patternsJson as unknown as PatternData;
export const songs = songsJson as unknown as Song[];

export const paths: Record<InstrumentId, LearningPath> = {
  guitar: guitarPath as unknown as LearningPath,
  ukulele: ukulelePath as unknown as LearningPath,
  piano: pianoPath as unknown as LearningPath,
};

export const INSTRUMENTS: InstrumentId[] = ['guitar', 'ukulele', 'piano'];

export const instrumentLabels: Record<InstrumentId, string> = {
  guitar: 'Gitarre',
  ukulele: 'Ukulele',
  piano: 'Klavier',
};

export const songsById = new Map(songs.map((s) => [s.id, s]));

export interface UnitRef {
  unit: Unit;
  section: PathSection;
  instrument: InstrumentId;
  /** Position im gesamten Pfad des Instruments. */
  index: number;
}

/** Alle Einheiten eines Instruments in Pfad-Reihenfolge. */
export const unitsInOrder: Record<InstrumentId, UnitRef[]> = {
  guitar: [],
  ukulele: [],
  piano: [],
};

export const unitsById = new Map<string, UnitRef>();

for (const instrument of INSTRUMENTS) {
  let index = 0;
  for (const section of paths[instrument].sections) {
    for (const unit of section.units) {
      const ref: UnitRef = { unit, section, instrument, index: index++ };
      unitsInOrder[instrument].push(ref);
      unitsById.set(unit.id, ref);
    }
  }
}

/** Akkorde in der Reihenfolge, in der der Pfad sie beibringt (für die „Welche Akkorde kannst du?“-Abfrage). */
export function chordsInPathOrder(instrument: InstrumentId): string[] {
  const out: string[] = [];
  for (const ref of unitsInOrder[instrument]) {
    for (const c of ref.unit.teaches) if (!out.includes(c)) out.push(c);
  }
  return out;
}

export const ALL_GENRES = [
  'Charts',
  'Pop',
  'Deutschpop',
  'Rock',
  'Indie',
  'Singer-Songwriter',
  'Schlager',
  'Klassiker',
] as const;

export const allArtists = [...new Set(songs.map((s) => s.artist))].sort((a, b) =>
  a.localeCompare(b, 'de'),
);

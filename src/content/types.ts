/**
 * Typen für alle Inhalte (Akkorde, Lernpfade, Songs, Muster).
 * Die Inhalte selbst liegen als JSON-Dateien daneben und lassen sich ohne Code ändern.
 */

export type InstrumentId = 'guitar' | 'ukulele' | 'piano';

export type Genre =
  | 'Charts'
  | 'Pop'
  | 'Deutschpop'
  | 'Rock'
  | 'Indie'
  | 'Singer-Songwriter'
  | 'Schlager'
  | 'Klassiker';

export type Goal = 'lieblingssongs' | 'lagerfeuer' | 'zusammen' | 'entspannung';

export type Experience = 'anfaenger' | 'wiedereinsteiger' | 'fortgeschritten';

// ---------- Akkorde ----------

/** Ein Griffbild für Saiteninstrumente. */
export interface FrettedShape {
  /** Bünde von der tiefsten zur höchsten Saite. x = nicht anschlagen, 0 = leer. Bei Bünden über 9 mit Leerzeichen trennen. */
  frets: string;
  /** Finger pro Saite: 0 = keiner, 1–4 = Zeige- bis kleiner Finger, T = Daumen. */
  fingers: string;
  /** Barré-Bund (der Zeigefinger liegt quer). */
  barre?: number;
  /** Kurzer Hinweis für die Lernkarte. */
  tip?: string;
}

export interface ChordData {
  /** Intervalle (Halbtöne über dem Grundton) je Akkordtyp. Damit wird das Klavier berechnet. */
  qualities: Record<string, number[]>;
  /** Akkordtypen, die sich für Anfänger*innen auf einen einfacheren Akkord reduzieren lassen. */
  simplify: Record<string, string>;
  /** Leichtere Ersatz-Akkorde, die beim Strummen gut funktionieren (z. B. Fmaj7 statt F). */
  substitutes: Record<string, string[]>;
  guitar: Record<string, FrettedShape>;
  ukulele: Record<string, FrettedShape>;
  /** Stimmung der Saiten (tiefste zuerst), als Notennamen mit Oktave. */
  tunings: { guitar: string[]; ukulele: string[] };
}

// ---------- Muster ----------

export interface PatternDef {
  name: string;
  description: string;
  /** Schläge pro Takt. */
  beats: number;
  /** Ein Zeichen pro Slot. Gitarre/Ukulele: D = ab, U = auf, . = Pause. Klavier: L = linke Hand, R = rechte Hand, B = beide, 1/3/5/8 = einzelne Akkordtöne. */
  slots: string;
}

export interface PatternData {
  strum: Record<string, PatternDef>;
  piano: Record<string, PatternDef>;
}

// ---------- Lernpfad ----------

export type Card =
  | { type: 'info'; title: string; body: string; tip?: string; illustration?: string }
  | { type: 'learnChord'; chord: string; tip?: string; inversion?: 0 | 1 | 2 }
  | { type: 'changeDrill'; chords: string[]; bpm: number; beatsPerChord: number; bars: number }
  | { type: 'changesPerMinute'; chords: [string, string] }
  | { type: 'pattern'; pattern: string; chords: string[]; bpm: number; bars: number }
  | { type: 'songSection'; songId?: string; section?: string; bpm?: number };

export interface Unit {
  id: string;
  title: string;
  description: string;
  minutes: number;
  /** Akkorde, die man nach der Einheit kann. */
  teaches: string[];
  cards: Card[];
}

export interface PathSection {
  id: string;
  title: string;
  description: string;
  /** Ab welcher Erfahrung man den Abschnitt typischerweise überspringen kann. */
  skippableFor: Experience[];
  units: Unit[];
}

export interface LearningPath {
  instrument: InstrumentId;
  sections: PathSection[];
}

// ---------- Songs ----------

export interface SongSection {
  label: string;
  /** Eine Zeile = eine gesungene Textzeile. Takte mit „|“ trennen, mehrere Akkorde in einem Takt mit Leerzeichen. */
  lines: string[];
  /** Optionale Abschnitte (z. B. eine Rückung) zählen nicht zu den benötigten Akkorden. */
  optional?: boolean;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  year: number;
  genres: Genre[];
  /** 1 (sehr leicht) bis 5 (anspruchsvoll). */
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** Ungefähres Originaltempo. */
  bpm: number;
  timeSignature: '4/4' | '3/4' | '6/8' | '12/8';
  /** Originaltonart (klingend). */
  key: string;
  /** Kapo-Bund für Gitarre/Ukulele, damit die Griffe nach Original klingen. */
  capo: number;
  /** Benötigte Akkorde als Griffe (bei Kapo: die gegriffenen Formen). */
  chords: string[];
  strum: string;
  pianoPattern: string;
  charts: boolean;
  spotifyUrl?: string;
  youtubeUrl?: string;
  /** false, bis du die Akkorde selbst kontrolliert hast. */
  verified: boolean;
  /** Wie sicher die Akkordangaben sind. */
  confidence: 'hoch' | 'mittel' | 'niedrig';
  note?: string;
  sources?: string[];
  /** true = Akkordblatt noch nicht brauchbar, Song wird noch nicht freigeschaltet. */
  incomplete?: boolean;
  sections: Record<string, SongSection>;
  /** Reihenfolge der Abschnitte im Song. */
  form: string[];
}

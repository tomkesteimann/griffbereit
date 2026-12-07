/**
 * Musik-Grundlagen: Akkordnamen zerlegen, transponieren, vereinfachen,
 * Klavier-Voicings berechnen und Notennamen anzeigen.
 */
import type { ChordData } from '../content/types';

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** Gebräuchliche Schreibweise je Halbton (so stehen Akkorde meist in Songbooks). */
const COMMON_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

const LETTER_INDEX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export interface ParsedChord {
  root: string;
  rootIndex: number;
  quality: string;
  bass?: string;
  bassIndex?: number;
}

export function noteIndex(note: string): number {
  const letter = note[0]?.toUpperCase();
  let idx = LETTER_INDEX[letter];
  if (idx === undefined) return NaN;
  for (const ch of note.slice(1)) {
    if (ch === '#') idx += 1;
    else if (ch === 'b') idx -= 1;
  }
  return ((idx % 12) + 12) % 12;
}

const CHORD_RE = /^([A-G])(#|b)?([^/]*)(?:\/([A-G](?:#|b)?))?$/;

export function parseChord(name: string): ParsedChord | null {
  const m = CHORD_RE.exec(name.trim());
  if (!m) return null;
  const root = m[1] + (m[2] ?? '');
  const parsed: ParsedChord = { root, rootIndex: noteIndex(root), quality: m[3] ?? '' };
  if (m[4]) {
    parsed.bass = m[4];
    parsed.bassIndex = noteIndex(m[4]);
  }
  return parsed;
}

export function isChordToken(token: string): boolean {
  return parseChord(token) !== null;
}

const SHARP_ROOTS = new Set(['G', 'D', 'A', 'E', 'B', 'F#', 'C#']);

export function transposeNote(note: string, semitones: number, preferSharps = false): string {
  const idx = (((noteIndex(note) + semitones) % 12) + 12) % 12;
  return preferSharps ? SHARP_NAMES[idx] : COMMON_NAMES[idx];
}

export function transposeChord(name: string, semitones: number): string {
  if (!semitones) return name;
  const p = parseChord(name);
  if (!p) return name;
  const root = transposeNote(p.root, semitones);
  let out = root + p.quality;
  if (p.bass) out += '/' + transposeNote(p.bass, semitones, SHARP_ROOTS.has(root));
  return out;
}

/** Vereinfacht einen Akkord für Anfänger*innen: Bass weg, Erweiterungen weg (Em7 → Em, Cadd9 → C). */
export function simplifyChord(name: string, data: ChordData): string {
  const p = parseChord(name);
  if (!p) return name;
  const q = p.quality in data.simplify ? data.simplify[p.quality] : p.quality;
  return p.root + q;
}

/** Anzeige in deutscher (H) oder internationaler (B) Schreibweise. */
export function displayChord(name: string, notation: 'intl' | 'de'): string {
  if (notation === 'intl') return name;
  const p = parseChord(name);
  if (!p) return name;
  const conv = (n: string) => (n === 'B' ? 'H' : n === 'Bb' ? 'B' : n);
  let out = conv(p.root) + p.quality;
  if (p.bass) out += '/' + conv(p.bass);
  return out;
}

/** Deutscher Name des Akkords für Lernkarten, z. B. „a-Moll“, „G-Dur“. */
export function chordLongName(name: string, notation: 'intl' | 'de'): string {
  const p = parseChord(name);
  if (!p) return name;
  const rootDisplay = displayChord(p.root, notation)
    .replace('#', 'is')
    .replace(/^([A-H])b$/, '$1es')
    .replace('Ees', 'Es')
    .replace('Aes', 'As');
  const minor = p.quality.startsWith('m') && !p.quality.startsWith('maj');
  const base = minor ? `${rootDisplay.toLowerCase()}-Moll` : `${rootDisplay}-Dur`;
  const rest = minor ? p.quality.slice(1) : p.quality;
  const extras: Record<string, string> = {
    '7': 'mit Septime',
    maj7: 'mit großer Septime',
    sus2: 'sus2',
    '2': 'sus2',
    sus4: 'sus4',
    add9: 'mit None',
    '7sus4': '7sus4',
    '6': 'mit Sexte',
    '9': 'mit None',
  };
  let label = rest ? `${base} ${extras[rest] ?? rest}` : base;
  if (p.bass) label += ` mit ${displayChord(p.bass, notation)} im Bass`;
  return label;
}

export interface PianoVoicing {
  /** MIDI-Noten der rechten Hand (aufsteigend). */
  right: number[];
  /** Fingersatz der rechten Hand, passend zu right. */
  fingers: number[];
  /** MIDI-Note der linken Hand (Grundton oder Bass). */
  left: number;
}

export function pianoVoicing(name: string, data: ChordData, inversion = 0): PianoVoicing | null {
  const p = parseChord(name);
  if (!p) return null;
  const intervals = data.qualities[p.quality];
  if (!intervals) return null;
  let base = 60 + p.rootIndex;
  if (p.rootIndex > 7) base -= 12;
  let notes = intervals.map((i) => base + i);
  // Bei fünfstimmigen Akkorden die Quinte weglassen, damit es greifbar bleibt.
  if (notes.length > 4) notes = notes.filter((_, i) => intervals[i] !== 7);
  // None eine Oktave runter in die Hand holen, wenn möglich.
  notes = notes.map((n) => (n - base > 12 ? n - 12 : n)).sort((a, b) => a - b);
  notes = [...new Set(notes)];
  for (let i = 0; i < inversion; i++) {
    const low = notes.shift()!;
    notes.push(low + 12);
  }
  // In der Mitte der Tastatur halten (tiefster Ton zwischen F3 und G4).
  while (notes[0] > 67) notes = notes.map((x) => x - 12);
  while (notes[0] < 53) notes = notes.map((x) => x + 12);
  const fingers = notes.length === 3 ? [1, 3, 5] : notes.length === 2 ? [1, 5] : [1, 2, 3, 5];
  const bassIdx = p.bassIndex ?? p.rootIndex;
  return { right: notes, fingers, left: 36 + bassIdx };
}

export function midiToName(midi: number): string {
  return SHARP_NAMES[midi % 12];
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function noteNameToMidi(note: string): number {
  // z. B. "E2", "G4", "C#3"
  const m = /^([A-G](?:#|b)?)(-?\d)$/.exec(note);
  if (!m) return NaN;
  return (Number(m[2]) + 1) * 12 + noteIndex(m[1]);
}

/** Zerlegt den Bund-String eines Griffbilds. */
export function parseFrets(frets: string): (number | null)[] {
  const parts = frets.includes(' ') ? frets.split(/\s+/) : frets.split('');
  return parts.map((p) => (p.toLowerCase() === 'x' ? null : Number(p)));
}

/** Zerlegt eine Akkordzeile in Takte und Akkorde: "G D | Am" → [["G","D"],["Am"]]. */
export function parseLine(line: string): string[][] {
  return line
    .split('|')
    .map((bar) => bar.trim().split(/\s+/).filter(Boolean))
    .filter((bar) => bar.length > 0);
}

export function beatsPerBar(timeSignature: string): number {
  switch (timeSignature) {
    case '3/4':
      return 3;
    case '6/8':
      return 2;
    case '12/8':
      return 4;
    default:
      return 4;
  }
}

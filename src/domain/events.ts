/**
 * Alles, was beim Üben passiert, wird als Ereignis gespeichert.
 * XP, Level, Streak, gelernte Akkorde und Song-Wiederholungen werden daraus berechnet.
 * Vorteil: einfach zu synchronisieren (später z. B. mit Supabase) und der Dev-Modus kann Zeit simulieren.
 */
import type { Experience, Genre, Goal, InstrumentId } from '../content/types';

export type Rating = 'sitzt' | 'wackelig' | 'weg';

interface Base {
  id: string;
  /** ISO-Zeitpunkt. */
  at: string;
}

export type PracticeEvent =
  | (Base & { type: 'practice'; instrument: InstrumentId; seconds: number; source: 'mic' | 'timer' })
  | (Base & { type: 'unit_complete'; instrument: InstrumentId; unitId: string; skipped?: boolean })
  | (Base & { type: 'song_review'; instrument: InstrumentId; songId: string; rating: Rating })
  | (Base & { type: 'cpm'; instrument: InstrumentId; chords: [string, string]; count: number })
  | (Base & { type: 'chords_known'; instrument: InstrumentId; chords: string[] })
  | (Base & { type: 'xp_grant'; instrument: InstrumentId; amount: number; reason: string })
  | (Base & { type: 'session_complete'; instrument: InstrumentId });

export type PracticeEventInput = PracticeEvent extends infer E
  ? E extends PracticeEvent
    ? Omit<E, 'id' | 'at'> & { at?: string }
    : never
  : never;

export interface Profile {
  id: string;
  createdAt: string;
  name?: string;
  instruments: InstrumentId[];
  activeInstrument: InstrumentId;
  experience: Partial<Record<InstrumentId, Experience>>;
  goals: Goal[];
  genres: Genre[];
  artists: string[];
  minutesPerDay: 5 | 10 | 15 | 20;
  weeklyGoalDays: number;
}

export interface Settings {
  notation: 'intl' | 'de';
  sounds: boolean;
  micEnabled: boolean;
  /** Schwelle aus der Kalibrierung in dBFS, null = noch nicht kalibriert. */
  micThresholdDb: number | null;
  devMode: boolean;
  timeOffsetDays: number;
}

export interface AppData {
  version: 1;
  profile: Profile | null;
  settings: Settings;
  events: PracticeEvent[];
  /** Eigene Notizen unter Akkordzeilen, nur lokal: Schlüssel songId:sectionKey:lineIndex. */
  lineNotes: Record<string, string>;
}

export const defaultSettings: Settings = {
  notation: 'intl',
  sounds: true,
  micEnabled: false,
  micThresholdDb: null,
  devMode: false,
  timeOffsetDays: 0,
};

export function emptyAppData(): AppData {
  return { version: 1, profile: null, settings: { ...defaultSettings }, events: [], lineNotes: {} };
}

/**
 * Stellt die tägliche Session zusammen und wählt passende Songs aus.
 */
import { SESSION_PLAN, SONG_ITEM_MINUTES } from '../config/app';
import { songs, songsById } from '../content';
import type { InstrumentId, Song } from '../content/types';
import type { Profile } from './events';
import { dueSongs, memoryKey, type SongMemory } from './spacedRepetition';
import { nextUnit, songPlayability } from './unlocks';

export type SessionItem =
  | { kind: 'unit'; unitId: string; minutes: number }
  | { kind: 'review'; songId: string; minutes: number }
  | { kind: 'fun'; songId: string; minutes: number };

/** Deterministischer Zufall, damit die Auswahl an einem Tag stabil bleibt. */
export function seededRandom(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function preferenceScore(song: Song, profile: Pick<Profile, 'genres' | 'artists' | 'goals'>): number {
  let s = 0;
  if (song.genres.some((g) => profile.genres.includes(g))) s += 3;
  if (profile.artists.some((a) => a.toLowerCase() === song.artist.toLowerCase())) s += 5;
  if (song.charts && profile.genres.includes('Charts')) s += 2;
  if (
    profile.goals.includes('lagerfeuer') &&
    song.genres.some((g) => g === 'Klassiker' || g === 'Singer-Songwriter' || g === 'Schlager')
  )
    s += 1;
  s -= (song.difficulty - 1) * 0.5;
  return s;
}

/** Bevorzugter Abschnitt zum Üben: Refrain, sonst der erste Nicht-Intro-Abschnitt. */
export function practiceSectionKey(song: Song): string | null {
  const keys = song.form.filter((k, i, arr) => arr.indexOf(k) === i);
  const chorus = keys.find((k) => /chorus|refrain/i.test(k));
  if (chorus) return chorus;
  return keys.find((k) => k !== 'intro') ?? keys[0] ?? null;
}

export function pickSongForUnit(
  instrument: InstrumentId,
  learned: Set<string>,
  profile: Pick<Profile, 'genres' | 'artists' | 'goals'>,
  seed: string,
  focusChords: string[] = [],
): { song: Song; sectionKey: string } | null {
  const rand = seededRandom(seed);
  let best: { song: Song; score: number } | null = null;
  for (const song of songs) {
    const p = songPlayability(song, instrument, learned);
    if (!p.playable) continue;
    let score = preferenceScore(song, profile) + rand() * 1.5;
    if (focusChords.some((c) => p.chords.includes(c))) score += 4;
    score -= Object.keys(p.playAs).length * 0.5;
    if (!best || score > best.score) best = { song, score };
  }
  if (!best) return null;
  const sectionKey = practiceSectionKey(best.song);
  return sectionKey ? { song: best.song, sectionKey } : null;
}

export interface SessionInput {
  profile: Profile;
  instrument: InstrumentId;
  completed: Set<string>;
  learned: Set<string>;
  memory: Map<string, SongMemory>;
  today: string;
}

export function buildDailySession(input: SessionInput): SessionItem[] {
  const { profile, instrument, completed, learned, memory, today } = input;
  const plan = SESSION_PLAN[profile.minutesPerDay] ?? SESSION_PLAN[10];
  const items: SessionItem[] = [];

  const next = nextUnit(instrument, completed);
  if (next) items.push({ kind: 'unit', unitId: next.unit.id, minutes: next.unit.minutes });

  const used = new Set<string>();
  const due = dueSongs(memory, instrument, today).filter((m) => {
    const song = songsById.get(m.songId);
    return song && songPlayability(song, instrument, learned).playable;
  });
  for (const m of due.slice(0, Math.min(plan.maxReviews, plan.maxSongs))) {
    items.push({ kind: 'review', songId: m.songId, minutes: SONG_ITEM_MINUTES });
    used.add(m.songId);
  }

  const slots = plan.maxSongs - used.size;
  if (slots > 0) {
    const rand = seededRandom(`${today}:${instrument}:fun`);
    const candidates = songs
      .filter((s) => !used.has(s.id) && songPlayability(s, instrument, learned).playable)
      .map((s) => {
        const mem = memory.get(memoryKey(instrument, s.id));
        let score = preferenceScore(s, profile) + rand() * 2;
        // Neue Songs bevorzugen, kürzlich gespielte nach hinten.
        if (!mem) score += 2;
        else if (mem.lastDay === today) score -= 10;
        return { s, score };
      })
      .sort((a, b) => b.score - a.score);
    if (candidates[0]) items.push({ kind: 'fun', songId: candidates[0].s.id, minutes: SONG_ITEM_MINUTES });
  }
  return items;
}

export function sessionMinutes(items: SessionItem[]) {
  return items.reduce((sum, i) => sum + i.minutes, 0);
}

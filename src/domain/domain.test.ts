import { describe, expect, it } from 'vitest';
import { RULES } from '../config/app';
import { addDays, startOfWeek } from './clock';
import type { PracticeEvent, Profile } from './events';
import { checkChord, learnedChords, songPlayability } from './unlocks';
import { applyReview, computeSongMemory } from './spacedRepetition';
import { computeStreak, minutesByDay } from './streak';
import { computeXp, levelForXp, xpForLevel } from './xp';
import { buildDailySession } from './session';
import { displayChord, parseChord, pianoVoicing, transposeChord, simplifyChord } from './music';
import { chordData, songsById } from '../content';

let n = 0;
const at = (day: string, h = 12) => new Date(`${day}T${String(h).padStart(2, '0')}:00:00`).toISOString();
const practice = (day: string, minutes: number): PracticeEvent => ({
  id: `p${n++}`,
  at: at(day),
  type: 'practice',
  instrument: 'guitar',
  seconds: minutes * 60,
  source: 'mic',
});

describe('Musik', () => {
  it('zerlegt Akkorde', () => {
    expect(parseChord('F#m')).toMatchObject({ root: 'F#', rootIndex: 6, quality: 'm' });
    expect(parseChord('D/F#')).toMatchObject({ root: 'D', quality: '', bass: 'F#' });
    expect(parseChord('Bbm7')).toMatchObject({ root: 'Bb', rootIndex: 10, quality: 'm7' });
    expect(parseChord('xyz')).toBeNull();
  });
  it('transponiert für Kapo', () => {
    expect(transposeChord('G', 2)).toBe('A');
    expect(transposeChord('Em', 2)).toBe('F#m');
    expect(transposeChord('C', 1)).toBe('C#');
    expect(transposeChord('D/F#', 2)).toBe('E/G#');
    expect(transposeChord('Em7', 3)).toBe('Gm7');
  });
  it('vereinfacht Farbakkorde', () => {
    expect(simplifyChord('Em7', chordData)).toBe('Em');
    expect(simplifyChord('Cadd9', chordData)).toBe('C');
    expect(simplifyChord('A7sus4', chordData)).toBe('A');
    expect(simplifyChord('D/F#', chordData)).toBe('D');
  });
  it('zeigt deutsche Schreibweise', () => {
    expect(displayChord('Bm', 'de')).toBe('Hm');
    expect(displayChord('Bb', 'de')).toBe('B');
    expect(displayChord('B7', 'de')).toBe('H7');
    expect(displayChord('Bm', 'intl')).toBe('Bm');
  });
  it('berechnet Klavier-Voicings', () => {
    const c = pianoVoicing('C', chordData)!;
    expect(c.right).toEqual([60, 64, 67]);
    expect(c.left).toBe(36);
    const f2 = pianoVoicing('F', chordData, 2)!;
    expect(f2.right).toEqual([60, 65, 69]);
  });
});

describe('XP und Level', () => {
  it('Level-Kurve', () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(xpForLevel(2) - 1)).toBe(1);
    expect(levelForXp(xpForLevel(2))).toBe(2);
    expect(levelForXp(xpForLevel(5) + 10)).toBe(5);
  });
  it('Minuten-XP sind pro Tag gedeckelt', () => {
    const xp = computeXp([practice('2026-01-01', 50), practice('2026-01-01', 50)]);
    expect(xp.total).toBe(RULES.maxXpMinutesPerDay * RULES.xpPerActiveMinute);
  });
  it('Bestwert bei Akkordwechseln gibt Bonus', () => {
    const cpm = (count: number): PracticeEvent => ({
      id: `c${n++}`, at: at('2026-01-02'), type: 'cpm', instrument: 'guitar', chords: ['G', 'D'], count,
    });
    const xp = computeXp([cpm(20), cpm(18), cpm(25)]);
    expect(xp.total).toBe(RULES.xpCpmPersonalBest);
  });
});

describe('Streak', () => {
  const today = '2026-03-10';
  it('zählt aufeinanderfolgende Tage', () => {
    const events = [3, 2, 1].map((d) => practice(addDays(today, -d), 6));
    const s = computeStreak(minutesByDay(events), today);
    expect(s.current).toBe(3);
    expect(s.todayDone).toBe(false);
  });
  it('heute zählt erst ab dem Tagesminimum', () => {
    const events = [practice(addDays(today, -1), 6), practice(today, 2)];
    expect(computeStreak(minutesByDay(events), today).current).toBe(1);
    events.push(practice(today, 4));
    expect(computeStreak(minutesByDay(events), today).current).toBe(2);
  });
  it('bricht nach einem verpassten Tag ohne Freeze ab', () => {
    const events = [practice(addDays(today, -3), 6), practice(addDays(today, -1), 6)];
    expect(computeStreak(minutesByDay(events), today).current).toBe(1);
  });
  it('ein verdienter Freeze rettet einen verpassten Tag', () => {
    const events: PracticeEvent[] = [];
    for (let d = 10; d >= 3; d--) events.push(practice(addDays(today, -d), 6)); // 8 Tage
    events.push(practice(addDays(today, -1), 6)); // Tag -2 fehlt
    const s = computeStreak(minutesByDay(events), today);
    expect(s.frozenDays.has(addDays(today, -2))).toBe(true);
    expect(s.current).toBe(9);
  });
  it('Wochenstart ist Montag', () => {
    expect(startOfWeek('2026-03-12')).toBe('2026-03-09');
  });
});

describe('Spaced Repetition', () => {
  it('sitzt verlängert, weg setzt zurück', () => {
    const d = '2026-04-01';
    let m = applyReview(undefined, 'sitzt', d, 's', 'guitar');
    expect(m.dueDay).toBe(addDays(d, RULES.srIntervalsDays[1]));
    m = applyReview(m, 'sitzt', d, 's', 'guitar');
    expect(m.dueDay).toBe(addDays(d, RULES.srIntervalsDays[2]));
    m = applyReview(m, 'wackelig', d, 's', 'guitar');
    expect(m.dueDay).toBe(addDays(d, RULES.srIntervalsDays[2]));
    m = applyReview(m, 'weg', d, 's', 'guitar');
    expect(m.dueDay).toBe(addDays(d, RULES.srIntervalsDays[0]));
  });
  it('liest Bewertungen aus Ereignissen', () => {
    const events: PracticeEvent[] = [
      { id: 'r1', at: at('2026-04-01'), type: 'song_review', instrument: 'guitar', songId: 'zombie', rating: 'sitzt' },
    ];
    expect(computeSongMemory(events).get('guitar:zombie')?.reviews).toBe(1);
  });
});

describe('Freischaltung', () => {
  const learned = new Set(['G', 'C', 'D', 'Em']);
  it('G, C, D, Em schalten Zombie frei', () => {
    expect(songPlayability(songsById.get('zombie')!, 'guitar', learned).playable).toBe(true);
  });
  it('vereinfacht D/F# zu D und Em7 zu Em', () => {
    expect(checkChord('D/F#', learned)).toEqual({ ok: true, playAs: 'D' });
    expect(checkChord('Em7', learned)).toEqual({ ok: true, playAs: 'Em' });
    expect(checkChord('Am', learned).ok).toBe(false);
  });
  it('Fmaj7 ersetzt F', () => {
    expect(checkChord('F', new Set(['Fmaj7']))).toEqual({ ok: true, playAs: 'Fmaj7' });
  });
  it('Klavier transponiert Kapo-Songs in die Originaltonart, sonst Gitarrentonart', () => {
    const song = songsById.get('stand-by-me')!; // Kapo 2: G Em C D → A F#m D E
    const orig = songPlayability(song, 'piano', new Set(['A', 'F#m', 'D', 'E']));
    expect(orig).toMatchObject({ playable: true, transpose: 2 });
    const shapes = songPlayability(song, 'piano', new Set(['G', 'Em', 'C', 'D']));
    expect(shapes).toMatchObject({ playable: true, transpose: 0 });
  });
  it('unvollständige Songs werden nie freigeschaltet', () => {
    expect(songPlayability(songsById.get('haus-am-see')!, 'guitar', new Set(['C'])).playable).toBe(false);
  });
  it('lernt Akkorde aus Einheiten und der Einstufung', () => {
    const events: PracticeEvent[] = [
      { id: 'u', at: at('2026-01-01'), type: 'unit_complete', instrument: 'guitar', unitId: 'g-em' },
      { id: 'k', at: at('2026-01-01'), type: 'chords_known', instrument: 'guitar', chords: ['A'] },
    ];
    expect([...learnedChords(events, 'guitar')].sort()).toEqual(['A', 'Em']);
  });
});

describe('Tägliche Session', () => {
  const profile: Profile = {
    id: 'x', createdAt: at('2026-01-01'), instruments: ['guitar'], activeInstrument: 'guitar',
    experience: { guitar: 'anfaenger' }, goals: ['lagerfeuer'], genres: ['Rock'], artists: [],
    minutesPerDay: 15, weeklyGoalDays: 4,
  };
  it('beginnt mit der nächsten Einheit', () => {
    const items = buildDailySession({
      profile, instrument: 'guitar', completed: new Set(), learned: new Set(), memory: new Map(), today: '2026-01-02',
    });
    expect(items[0]).toMatchObject({ kind: 'unit', unitId: 'g-hallo' });
  });
  it('nimmt fällige Wiederholungen und einen Song zum Spaß dazu', () => {
    const learned = new Set(['G', 'C', 'D', 'Em', 'Am']);
    const memory = computeSongMemory([
      { id: 'r', at: at('2026-01-01'), type: 'song_review', instrument: 'guitar', songId: 'zombie', rating: 'wackelig' },
    ]);
    const items = buildDailySession({
      profile, instrument: 'guitar', completed: new Set(['g-hallo']), learned, memory, today: '2026-01-05',
    });
    expect(items.map((i) => i.kind)).toEqual(['unit', 'review', 'fun']);
    expect(items[1]).toMatchObject({ songId: 'zombie' });
  });
});

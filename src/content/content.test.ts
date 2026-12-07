/**
 * Prüft die JSON-Inhalte auf Tippfehler und Lücken.
 * Läuft mit `npm test` – praktisch, nachdem du Songs oder Akkorde bearbeitet hast.
 */
import { describe, expect, it } from 'vitest';
import { chordData, INSTRUMENTS, patterns, paths, songs, songsById, unitsInOrder } from './index';
import { parseChord, parseFrets, parseLine, pianoVoicing } from '../domain/music';
import { pickSongForUnit } from '../domain/session';

const profile = { genres: [], artists: [], goals: [] };

describe('Akkorde', () => {
  for (const inst of ['guitar', 'ukulele'] as const) {
    it(`${inst}: Griffbilder sind vollständig`, () => {
      const strings = chordData.tunings[inst].length;
      for (const [name, shape] of Object.entries(chordData[inst])) {
        expect(parseChord(name), name).not.toBeNull();
        expect(parseFrets(shape.frets).length, `${name} frets`).toBe(strings);
        expect(shape.fingers.length, `${name} fingers`).toBe(strings);
      }
    });
  }
});

describe('Lernpfade', () => {
  for (const instrument of INSTRUMENTS) {
    it(`${instrument}: alle Karten verweisen auf existierende Akkorde, Muster und Songs`, () => {
      for (const ref of unitsInOrder[instrument]) {
        const chordsUsed = new Set<string>(ref.unit.teaches);
        for (const card of ref.unit.cards) {
          if (card.type === 'learnChord') chordsUsed.add(card.chord);
          if (card.type === 'changeDrill' || card.type === 'pattern') card.chords.forEach((c) => chordsUsed.add(c));
          if (card.type === 'changesPerMinute') card.chords.forEach((c) => chordsUsed.add(c));
          if (card.type === 'pattern') {
            const pool = instrument === 'piano' ? patterns.piano : patterns.strum;
            expect(pool[card.pattern], `${ref.unit.id}: Muster ${card.pattern}`).toBeDefined();
          }
          if (card.type === 'songSection' && card.songId) {
            const song = songsById.get(card.songId);
            expect(song, `${ref.unit.id}: Song ${card.songId}`).toBeDefined();
            if (card.section) expect(song!.sections[card.section], `${card.songId}.${card.section}`).toBeDefined();
          }
        }
        for (const c of chordsUsed) {
          if (instrument === 'piano') expect(pianoVoicing(c, chordData), `${ref.unit.id}: ${c}`).not.toBeNull();
          else expect(chordData[instrument][c], `${ref.unit.id}: Griff ${c} fehlt`).toBeDefined();
        }
      }
    });

    it(`${instrument}: jede Song-Karte findet einen spielbaren Song`, () => {
      const learned = new Set<string>();
      for (const ref of unitsInOrder[instrument]) {
        ref.unit.teaches.forEach((c) => learned.add(c));
        for (const card of ref.unit.cards) {
          if (card.type === 'songSection' && !card.songId) {
            const pick = pickSongForUnit(instrument, learned, profile, 'test', ref.unit.teaches);
            expect(pick, `${ref.unit.id}: kein Song mit ${[...learned].join(' ')}`).not.toBeNull();
          }
        }
      }
    });

    it(`${instrument}: Einheiten-IDs sind eindeutig`, () => {
      const ids = paths[instrument].sections.flatMap((s) => s.units.map((u) => u.id));
      expect(new Set(ids).size).toBe(ids.length);
    });
  }
});

describe('Songs', () => {
  it('IDs sind eindeutig', () => {
    expect(new Set(songs.map((s) => s.id)).size).toBe(songs.length);
  });
  for (const song of songs) {
    it(`${song.title}: Form, Abschnitte und Akkorde passen zusammen`, () => {
      if (song.incomplete) return;
      expect(song.form.length).toBeGreaterThan(0);
      const used = new Set<string>();
      for (const key of song.form) {
        const section = song.sections[key];
        expect(section, `Abschnitt ${key}`).toBeDefined();
        for (const line of section.lines) {
          for (const bar of parseLine(line)) {
            for (const chord of bar) {
              if (chord === 'N.C.') continue;
              expect(parseChord(chord), `${key}: ${chord}`).not.toBeNull();
              expect(pianoVoicing(chord, chordData), `Klavier: ${chord}`).not.toBeNull();
              if (!section.optional) used.add(chord);
            }
          }
        }
      }
      expect([...used].sort()).toEqual([...song.chords].sort());
      expect(patterns.strum[song.strum], `Schlagmuster ${song.strum}`).toBeDefined();
      expect(patterns.piano[song.pianoPattern], `Klaviermuster ${song.pianoPattern}`).toBeDefined();
      for (const c of song.chords) {
        const base = c.split('/')[0];
        expect(chordData.guitar[c] ?? chordData.guitar[base], `Gitarrengriff ${c}`).toBeDefined();
      }
    });
  }
});

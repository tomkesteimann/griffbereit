/**
 * Akkordblatt: Zeile für Zeile, Takt für Takt. Eine Zeile entspricht einer Textzeile im Song.
 * Liedtexte werden nicht mitgeliefert – darunter kannst du dir eigene Stichworte notieren (nur lokal).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Song } from '../../content/types';
import { displayChord, parseLine, transposeChord } from '../../domain/music';
import { useApp, useSettings } from '../../state/store';

export interface FlatBar {
  /** Position im gesamten Ablauf. */
  index: number;
  lineId: string;
  chords: string[];
}

export interface FlatLine {
  id: string;
  /** Schlüssel für die eigene Notiz (gleiche Zeile = gleiche Notiz, auch wenn der Abschnitt wiederholt wird). */
  noteKey: string;
  bars: FlatBar[];
}

export interface FlatSection {
  id: string;
  key: string;
  label: string;
  optional?: boolean;
  lines: FlatLine[];
}

export function flattenSong(song: Song, sectionKeys: string[]) {
  const sections: FlatSection[] = [];
  const bars: FlatBar[] = [];
  sectionKeys.forEach((key, si) => {
    const sec = song.sections[key];
    if (!sec) return;
    const lines: FlatLine[] = sec.lines.map((line, li) => {
      const id = `${si}-${li}`;
      const lineBars = parseLine(line).map((chords) => {
        const b: FlatBar = { index: bars.length, lineId: id, chords };
        bars.push(b);
        return b;
      });
      return { id, noteKey: `${song.id}:${key}:${li}`, bars: lineBars };
    });
    sections.push({ id: `${si}`, key, label: sec.label, optional: sec.optional, lines });
  });
  return { sections, bars };
}

export function ChordSheet({
  song,
  sectionKeys,
  transpose = 0,
  playAs = {},
  currentBar = -1,
  editableNotes = true,
  autoScroll = false,
}: {
  song: Song;
  sectionKeys: string[];
  transpose?: number;
  playAs?: Record<string, string>;
  currentBar?: number;
  editableNotes?: boolean;
  autoScroll?: boolean;
}) {
  const { notation } = useSettings();
  const notes = useApp((s) => s.data.lineNotes);
  const setLineNote = useApp((s) => s.setLineNote);
  const { sections } = useMemo(() => flattenSong(song, sectionKeys), [song, sectionKeys]);
  const [editing, setEditing] = useState<string | null>(null);
  const activeRef = useRef<HTMLDivElement | null>(null);

  const activeLineId = useMemo(() => {
    for (const s of sections) for (const l of s.lines) if (l.bars.some((b) => b.index === currentBar)) return l.id;
    return null;
  }, [sections, currentBar]);

  useEffect(() => {
    if (autoScroll && activeRef.current) activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeLineId, autoScroll]);

  const show = (chord: string) => {
    if (chord === 'N.C.') return { main: 'N.C.', hint: undefined };
    const t = transposeChord(chord, transpose);
    const as = playAs[t];
    return { main: displayChord(t, notation), hint: as ? `→ ${displayChord(as, notation)}` : undefined };
  };

  return (
    <div className="stack gap-24">
      {sections.map((s) => (
        <div key={s.id} className="sheet-section">
          <div className="row gap-8">
            <span className="sheet-section__label">{s.label}</span>
            {s.optional && <span className="badge badge--muted">optional</span>}
          </div>
          {s.lines.map((line) => {
            const active = line.id === activeLineId;
            const note = notes[line.noteKey];
            return (
              <div key={line.id} className={`sheet-line${active ? ' sheet-line--active' : ''}`} ref={active ? activeRef : undefined}>
                <div className="bars">
                  {line.bars.map((bar) => (
                    <div
                      key={bar.index}
                      className={`bar-box${bar.index === currentBar ? ' bar-box--now' : ''}${currentBar >= 0 && bar.index < currentBar ? ' bar-box--past' : ''}`}
                      style={{ minWidth: bar.chords.length > 1 ? 104 : 64 }}
                    >
                      {bar.chords.map((c, i) => {
                        const d = show(c);
                        return (
                          <span key={i}>
                            {d.main}
                            {d.hint && <small>{d.hint}</small>}
                          </span>
                        );
                      })}
                    </div>
                  ))}
                </div>
                {editableNotes &&
                  (editing === line.noteKey ? (
                    <input
                      className="line-note-input"
                      autoFocus
                      defaultValue={note ?? ''}
                      placeholder="Eigene Stichworte zur Zeile"
                      onBlur={(e) => {
                        setLineNote(line.noteKey, e.target.value);
                        setEditing(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                      }}
                    />
                  ) : (
                    <button type="button" className={`line-note${note ? '' : ' line-note--empty'}`} onClick={() => setEditing(line.noteKey)}>
                      {note ?? '＋ Notiz'}
                    </button>
                  ))}
                {!editableNotes && note && <span className="line-note">{note}</span>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/**
 * Die Kartentypen einer Einheit: Info, Akkord lernen, Wechsel zum Metronom,
 * Akkordwechsel pro Minute, Schlag-/Begleitmuster und Song-Abschnitt.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { unlockAudio } from '../../audio/context';
import { playChord, playTap } from '../../audio/synth';
import { useMetronome } from '../../audio/useMetronome';
import { chordData, patterns, songsById } from '../../content';
import type { Card, InstrumentId } from '../../content/types';
import { chordLongName, displayChord, parseFrets } from '../../domain/music';
import { pickSongForUnit } from '../../domain/session';
import { cpmKey } from '../../domain/xp';
import { useProfile, useProgress, useSettings, useToday } from '../../state/store';
import { ChordDiagram } from '../../ui/ChordDiagram';
import { Icon } from '../../ui/Icon';
import { Mascot } from '../../ui/Mascot';
import { PlayAlong, TempoControl } from '../songbook/PlayAlong';

export interface CardProps<T extends Card['type']> {
  card: Extract<Card, { type: T }>;
  instrument: InstrumentId;
  onNext: () => void;
}

function Footer({ children }: { children: React.ReactNode }) {
  return <div className="player__footer">{children}</div>;
}

// ---------- Info ----------

export function InfoCard({ card, onNext }: CardProps<'info'>) {
  return (
    <>
      <div className="player__body">
        <div className="row gap-12" style={{ alignItems: 'flex-end' }}>
          <Mascot mood="happy" size={70} />
          <h1 className="grow">{card.title}</h1>
        </div>
        <div className="card stack gap-12">
          {card.body.split('\n\n').map((p, i) => (
            <p key={i} style={{ fontSize: 17 }}>
              {p}
            </p>
          ))}
        </div>
        {card.tip && (
          <div className="notice">
            <Icon name="sparkle" size={20} style={{ color: 'var(--sun)', flex: 'none' }} />
            <span>{card.tip}</span>
          </div>
        )}
      </div>
      <Footer>
        <button className="btn btn--primary btn--lg btn--block" onClick={onNext}>
          Verstanden
        </button>
      </Footer>
    </>
  );
}

// ---------- Akkord lernen ----------

const STRING_NAMES: Record<'guitar' | 'ukulele', string[]> = {
  guitar: ['tiefe E-Saite', 'A-Saite', 'D-Saite', 'G-Saite', 'H-Saite', 'hohe E-Saite'],
  ukulele: ['G-Saite', 'C-Saite', 'E-Saite', 'A-Saite'],
};
const FINGER_NAMES: Record<string, string> = { '1': 'Zeigefinger', '2': 'Mittelfinger', '3': 'Ringfinger', '4': 'kleiner Finger', T: 'Daumen' };

function fingerSteps(chord: string, instrument: 'guitar' | 'ukulele'): string[] {
  const shape = chordData[instrument][chord];
  if (!shape) return [];
  const frets = parseFrets(shape.frets);
  const fingers = shape.fingers.split('');
  const steps: string[] = [];
  if (shape.barre) steps.push(`Zeigefinger als Barré quer über den ${shape.barre}. Bund`);
  frets.forEach((f, i) => {
    if (f && f > 0 && !(shape.barre && f === shape.barre && fingers[i] === '1')) {
      steps.push(`${FINGER_NAMES[fingers[i]] ?? 'Finger'}: ${STRING_NAMES[instrument][i]}, ${f}. Bund`);
    }
  });
  const muted = frets.map((f, i) => (f === null ? STRING_NAMES[instrument][i] : null)).filter(Boolean);
  if (muted.length) steps.push(`Nicht anschlagen: ${muted.join(', ')}`);
  return steps;
}

export function LearnChordCard({ card, instrument, onNext }: CardProps<'learnChord'>) {
  const { notation } = useSettings();
  const tip = card.tip ?? (instrument !== 'piano' ? chordData[instrument][card.chord]?.tip : undefined);
  const steps = instrument === 'piano' ? [] : fingerSteps(card.chord, instrument);
  return (
    <>
      <div className="player__body">
        <div className="stack gap-4">
          <span className="eyebrow">Neuer Akkord{card.inversion ? ` · ${card.inversion}. Umkehrung` : ''}</span>
          <h1>
            {displayChord(card.chord, notation)} <span className="muted" style={{ fontSize: 20, fontWeight: 600 }}>{chordLongName(card.chord, notation)}</span>
          </h1>
        </div>
        <div className="card stack gap-16" style={{ alignItems: 'center', paddingTop: 28 }}>
          <ChordDiagram chord={card.chord} instrument={instrument} size="lg" inversion={card.inversion ?? 0} showName={false} />
          <button
            className="btn btn--soft btn--sm"
            onClick={async () => {
              await unlockAudio();
              playChord(card.chord, instrument, card.inversion ?? 0);
            }}
          >
            <Icon name="volume" size={18} /> Anhören
          </button>
        </div>
        {steps.length > 0 && (
          <ol className="card card--tint stack gap-8" style={{ margin: 0, paddingLeft: 36 }}>
            {steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        )}
        {tip && (
          <div className="notice">
            <Icon name="sparkle" size={20} style={{ color: 'var(--sun)', flex: 'none' }} />
            <span>{tip}</span>
          </div>
        )}
      </div>
      <Footer>
        <button className="btn btn--primary btn--lg btn--block" onClick={onNext}>
          <Icon name="check" /> Ich kann ihn greifen
        </button>
      </Footer>
    </>
  );
}

// ---------- Wechsel zum Metronom ----------

export function ChangeDrillCard({ card, instrument, onNext }: CardProps<'changeDrill'>) {
  const { notation } = useSettings();
  const [bpm, setBpm] = useState(card.bpm);
  const [finished, setFinished] = useState(false);
  const metro = useMetronome({
    bpm,
    beatsPerBar: 4,
    countInBars: 1,
    onTick: (t) => {
      if (!t.countIn && t.bar >= card.bars) {
        metro.stop();
        setFinished(true);
      }
    },
  });
  const t = metro.tick;
  const beatsSince = t && !t.countIn ? t.beat - 4 : -1;
  const idx = beatsSince >= 0 ? Math.floor(beatsSince / card.beatsPerChord) % card.chords.length : 0;
  const current = card.chords[idx];
  const next = card.chords[(idx + 1) % card.chords.length];
  const beatInChord = beatsSince >= 0 ? beatsSince % card.beatsPerChord : -1;
  const barsLeft = t && !t.countIn ? Math.max(0, card.bars - t.bar) : card.bars;

  return (
    <>
      <div className="player__body">
        <div className="stack gap-4">
          <span className="eyebrow">Akkordwechsel</span>
          <h1>{card.chords.map((c) => displayChord(c, notation)).join(' – ')}</h1>
          <p className="muted">
            Wechsle alle {card.beatsPerChord} Schläge. Lieber sauber im Takt als perfekt gegriffen.
          </p>
        </div>
        <div className="card stack gap-16" style={{ alignItems: 'center' }}>
          {t?.countIn && metro.running ? (
            <div className="big-chord" style={{ color: 'var(--xp)' }}>
              {t.beatInBar + 1}
            </div>
          ) : (
            <div className="row gap-24" style={{ alignItems: 'center' }}>
              <ChordDiagram chord={current} instrument={instrument} size="md" />
              <div className="stack gap-4 center">
                <span className="tiny faint">als Nächstes</span>
                <span className="display" style={{ fontSize: 26, fontWeight: 800, color: 'var(--ink-3)' }}>
                  {displayChord(next, notation)}
                </span>
              </div>
            </div>
          )}
          <div className="beat-dots">
            {Array.from({ length: card.beatsPerChord }, (_, i) => (
              <i key={i} className={metro.running && beatInChord === i ? 'on' : metro.running && t?.countIn ? 'count' : ''} />
            ))}
          </div>
          <span className="small muted">{metro.running ? `Noch ${barsLeft} Takte` : finished ? 'Geschafft!' : `${card.bars} Takte`}</span>
        </div>
        <div className="row between">
          <span className="small muted">Tempo</span>
          <TempoControl bpm={bpm} onChange={setBpm} />
        </div>
      </div>
      <Footer>
        {metro.running ? (
          <button className="btn btn--block btn--lg" onClick={() => metro.stop()}>
            <Icon name="pause" /> Anhalten
          </button>
        ) : finished ? (
          <>
            <button className="btn btn--primary btn--lg btn--block" onClick={onNext}>
              Weiter
            </button>
            <button className="btn btn--ghost btn--block" onClick={() => { setFinished(false); void metro.start(); }}>
              Nochmal (gern schneller)
            </button>
          </>
        ) : (
          <>
            <button className="btn btn--primary btn--lg btn--block" onClick={() => void metro.start()}>
              <Icon name="play" /> Start
            </button>
            <button className="btn btn--ghost btn--block" onClick={onNext}>
              Überspringen
            </button>
          </>
        )}
      </Footer>
    </>
  );
}

// ---------- Akkordwechsel pro Minute ----------

export function CpmCard({
  card,
  instrument,
  onNext,
  onResult,
}: CardProps<'changesPerMinute'> & { onResult: (count: number) => void }) {
  const { notation } = useSettings();
  const progress = useProgress();
  const best = progress.instruments[instrument].cpmBest.get(cpmKey(instrument, card.chords));
  const [phase, setPhase] = useState<'intro' | 'run' | 'done'>('intro');
  const [count, setCount] = useState(0);
  const [left, setLeft] = useState(60);
  const endAt = useRef(0);
  const { sounds } = useSettings();

  useEffect(() => {
    if (phase !== 'run') return;
    const id = window.setInterval(() => {
      const l = Math.max(0, Math.ceil((endAt.current - performance.now()) / 1000));
      setLeft(l);
      if (l <= 0) {
        setPhase('done');
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'done') onResult(count);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const [a, b] = card.chords;
  const isBest = phase === 'done' && (best === undefined || count > best);

  return (
    <>
      <div className="player__body">
        <div className="stack gap-4">
          <span className="eyebrow">Eine Minute</span>
          <h1>Wie oft schaffst du {displayChord(a, notation)} ↔ {displayChord(b, notation)}?</h1>
          {phase === 'intro' && (
            <p className="muted">
              Wechsle so oft du kannst zwischen den beiden Akkorden und schlag jedes Mal einmal an. Tippe nach jedem Wechsel auf die große
              Fläche.
            </p>
          )}
        </div>
        {phase === 'intro' && (
          <div className="card row gap-24" style={{ justifyContent: 'center' }}>
            <ChordDiagram chord={a} instrument={instrument} size="md" />
            <ChordDiagram chord={b} instrument={instrument} size="md" />
          </div>
        )}
        {phase === 'run' && (
          <button
            className="tap-pad"
            onPointerDown={(e) => {
              e.preventDefault();
              setCount((c) => c + 1);
              if (sounds) playTap();
            }}
          >
            <div className="stack center gap-8">
              <span className="big-chord">{count}</span>
              <span style={{ fontWeight: 700, opacity: 0.9 }}>Wechsel – noch {left} s</span>
            </div>
          </button>
        )}
        {phase === 'done' && (
          <div className="card stack gap-12 center pop-in" style={{ alignItems: 'center' }}>
            <Mascot mood={isBest ? 'cheer' : 'happy'} size={90} />
            <span className="big-chord">{count}</span>
            <p className="muted">Wechsel in einer Minute</p>
            {isBest && best !== undefined && <span className="badge badge--xp">Neuer Bestwert! Vorher {best}</span>}
            {best === undefined && <span className="badge badge--accent">Dein erster Wert – ab jetzt geht’s nur bergauf</span>}
            {!isBest && best !== undefined && <span className="badge badge--muted">Bestwert: {best}</span>}
          </div>
        )}
        {phase === 'intro' && best !== undefined && <p className="center muted">Dein Bestwert: {best}</p>}
      </div>
      <Footer>
        {phase === 'intro' && (
          <>
            <button
              className="btn btn--primary btn--lg btn--block"
              onClick={async () => {
                await unlockAudio();
                endAt.current = performance.now() + 60000;
                setCount(0);
                setLeft(60);
                setPhase('run');
              }}
            >
              <Icon name="timer" /> Minute starten
            </button>
            <button className="btn btn--ghost btn--block" onClick={onNext}>
              Überspringen
            </button>
          </>
        )}
        {phase === 'run' && (
          <button className="btn btn--ghost btn--block" onClick={() => setPhase('done')}>
            Früher beenden
          </button>
        )}
        {phase === 'done' && (
          <button className="btn btn--primary btn--lg btn--block" onClick={onNext}>
            Weiter
          </button>
        )}
      </Footer>
    </>
  );
}

// ---------- Schlag- und Begleitmuster ----------

const PIANO_LABEL: Record<string, string> = { L: 'Links', R: 'Rechts', B: 'Beide', '1': 'Grund', '3': 'Terz', '5': 'Quinte', '8': 'Oktave' };

export function PatternCard({ card, instrument, onNext }: CardProps<'pattern'>) {
  const { notation } = useSettings();
  const pool = instrument === 'piano' ? patterns.piano : patterns.strum;
  const pattern = pool[card.pattern];
  const slots = pattern.slots.split('');
  const subdivisions = slots.length / pattern.beats;
  const [bpm, setBpm] = useState(card.bpm);
  const [finished, setFinished] = useState(false);
  const metro = useMetronome({
    bpm,
    beatsPerBar: pattern.beats,
    subdivisions,
    countInBars: 1,
    onTick: (t) => {
      if (!t.countIn && t.bar >= card.bars) {
        metro.stop();
        setFinished(true);
      }
    },
  });
  const t = metro.tick;
  const slot = t && !t.countIn ? t.slot % slots.length : -1;
  const bar = t && !t.countIn ? t.bar : 0;
  const chord = card.chords.length ? card.chords[bar % card.chords.length] : null;

  const label = (s: string) => {
    if (instrument === 'piano') return s === '.' ? '' : PIANO_LABEL[s] ?? s;
    return s === 'D' ? '↓' : s === 'U' ? '↑' : '';
  };
  const counts = slots.map((_, i) => (i % subdivisions === 0 ? String(i / subdivisions + 1) : subdivisions === 2 ? 'und' : '·'));

  return (
    <>
      <div className="player__body">
        <div className="stack gap-4">
          <span className="eyebrow">{instrument === 'piano' ? 'Begleitmuster' : 'Schlagmuster'}</span>
          <h1>{pattern.name}</h1>
          <p className="muted">{pattern.description}</p>
        </div>
        <div className="card stack gap-16">
          <div className="row between">
            <span className="display" style={{ fontSize: 34, fontWeight: 800 }}>
              {chord ? displayChord(chord, notation) : instrument === 'piano' ? 'C' : 'Leere Saiten'}
            </span>
            {t?.countIn && metro.running && (
              <span className="display" style={{ fontSize: 34, fontWeight: 800, color: 'var(--xp)' }}>
                {t.beatInBar + 1}
              </span>
            )}
          </div>
          <div className="strum-grid" style={{ gridTemplateColumns: `repeat(${slots.length}, 1fr)` }}>
            {slots.map((s, i) => (
              <div key={i} className="stack gap-4 center">
                <div
                  className={`strum-slot${s !== '.' ? ' strum-slot--hit' : ''}${i === slot ? ' strum-slot--now' : ''}`}
                  style={{ fontSize: instrument === 'piano' ? 11 : 26 }}
                >
                  {label(s)}
                </div>
                <span className="tiny faint" style={{ fontWeight: 700 }}>
                  {counts[i]}
                </span>
              </div>
            ))}
          </div>
          {chord && card.chords.length > 1 && (
            <div className="row gap-8 wrap">
              {card.chords.map((c, i) => (
                <span key={i} className={`chord-chip${c === chord && metro.running ? ' chord-chip--learned' : ''}`}>
                  {displayChord(c, notation)}
                </span>
              ))}
              <span className="tiny faint">je ein Takt</span>
            </div>
          )}
        </div>
        <div className="row between">
          <span className="small muted">Tempo</span>
          <TempoControl bpm={bpm} onChange={setBpm} />
        </div>
      </div>
      <Footer>
        {metro.running ? (
          <button className="btn btn--block btn--lg" onClick={() => metro.stop()}>
            <Icon name="pause" /> Anhalten
          </button>
        ) : finished ? (
          <>
            <button className="btn btn--primary btn--lg btn--block" onClick={onNext}>
              Weiter
            </button>
            <button className="btn btn--ghost btn--block" onClick={() => { setFinished(false); void metro.start(); }}>
              Nochmal
            </button>
          </>
        ) : (
          <>
            <button className="btn btn--primary btn--lg btn--block" onClick={() => void metro.start()}>
              <Icon name="play" /> Start
            </button>
            <button className="btn btn--ghost btn--block" onClick={onNext}>
              Überspringen
            </button>
          </>
        )}
      </Footer>
    </>
  );
}

// ---------- Song-Abschnitt ----------

export function SongSectionCard({
  card,
  instrument,
  onNext,
  focusChords,
  seed,
}: CardProps<'songSection'> & { focusChords: string[]; seed: string }) {
  const profile = useProfile();
  const progress = useProgress();
  const today = useToday();
  const learned = progress.instruments[instrument].learned;
  // Auswahl einmal festhalten, damit sie sich während der Karte nicht ändert.
  const [pick] = useState(() => {
    if (card.songId) {
      const song = songsById.get(card.songId);
      return song ? { song, sectionKey: card.section ?? song.form[0] } : null;
    }
    return pickSongForUnit(
      instrument,
      learned,
      profile ?? { genres: [], artists: [], goals: [] },
      `${seed}:${today}`,
      focusChords,
    );
  });
  const [played, setPlayed] = useState(false);
  const sectionKeys = useMemo(() => (pick ? [pick.sectionKey, pick.sectionKey] : []), [pick]);

  if (!pick) {
    return (
      <>
        <div className="player__body">
          <h1>Gleich gibt’s Songs</h1>
          <p className="muted">Mit deinen Akkorden ist noch kein Song freigeschaltet. Nach den nächsten Einheiten geht’s los.</p>
        </div>
        <Footer>
          <button className="btn btn--primary btn--lg btn--block" onClick={onNext}>
            Weiter
          </button>
        </Footer>
      </>
    );
  }
  const section = pick.song.sections[pick.sectionKey];
  return (
    <>
      <div className="player__body">
        <div className="stack gap-4">
          <span className="eyebrow">Echter Song · {section.label} 2×</span>
          <h1>{pick.song.title}</h1>
          <p className="muted">
            {pick.song.artist} · {pick.song.year}
          </p>
        </div>
        <PlayAlong song={pick.song} instrument={instrument} sectionKeys={sectionKeys} onFinished={() => setPlayed(true)} autoScroll={false} />
      </div>
      <Footer>
        <button className={`btn btn--lg btn--block${played ? ' btn--primary' : ''}`} onClick={onNext}>
          {played ? 'Weiter' : 'Weiter ohne Mitspielen'}
        </button>
      </Footer>
    </>
  );
}

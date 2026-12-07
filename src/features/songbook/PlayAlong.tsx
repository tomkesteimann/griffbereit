/**
 * Mitspielen: Metronom läuft, der aktuelle Takt leuchtet, das Blatt scrollt mit.
 */
import { useMemo, useState } from 'react';
import { useMetronome } from '../../audio/useMetronome';
import type { InstrumentId, Song } from '../../content/types';
import { beatsPerBar } from '../../domain/music';
import { songPlayability } from '../../domain/unlocks';
import { useProgress } from '../../state/store';
import { Icon } from '../../ui/Icon';
import { ChordSheet, flattenSong } from './ChordSheet';

export function practiceBpm(song: Song) {
  const base = song.bpm > 140 ? song.bpm / 2 : song.bpm;
  return Math.max(50, Math.min(110, Math.round((base * 0.85) / 5) * 5));
}

export function TempoControl({ bpm, onChange, compact }: { bpm: number; onChange: (v: number) => void; compact?: boolean }) {
  const size = compact ? { width: 38, height: 38 } : undefined;
  return (
    <div className={`row ${compact ? 'gap-4' : 'gap-8'}`}>
      <button className="icon-btn" style={size} aria-label="Langsamer" onClick={() => onChange(Math.max(40, bpm - 5))}>
        <Icon name="minus" size={compact ? 20 : 24} />
      </button>
      <div className="stack center" style={{ minWidth: compact ? 40 : 64 }}>
        <strong className="display" style={{ fontSize: compact ? 18 : 22 }}>
          {bpm}
        </strong>
        <span className="tiny faint">BPM</span>
      </div>
      <button className="icon-btn" style={size} aria-label="Schneller" onClick={() => onChange(Math.min(220, bpm + 5))}>
        <Icon name="plus" size={compact ? 20 : 24} />
      </button>
    </div>
  );
}

export function PlayAlong({
  song,
  instrument,
  sectionKeys,
  onFinished,
  autoScroll = true,
}: {
  song: Song;
  instrument: InstrumentId;
  sectionKeys: string[];
  onFinished?: () => void;
  autoScroll?: boolean;
}) {
  const progress = useProgress();
  const learned = progress.instruments[instrument].learned;
  const play = useMemo(() => songPlayability(song, instrument, learned), [song, instrument, learned]);
  const { bars } = useMemo(() => flattenSong(song, sectionKeys), [song, sectionKeys]);
  const [bpm, setBpm] = useState(() => practiceBpm(song));
  const [currentBar, setCurrentBar] = useState(-1);
  const [done, setDone] = useState(false);
  const bpb = beatsPerBar(song.timeSignature);

  const metro = useMetronome({
    bpm,
    beatsPerBar: bpb,
    countInBars: 1,
    onTick: (t) => {
      if (t.countIn) return;
      if (t.bar >= bars.length) {
        metro.stop();
        setCurrentBar(-1);
        setDone(true);
        onFinished?.();
        return;
      }
      setCurrentBar(t.bar);
    },
  });

  const countIn = metro.running && metro.tick?.countIn;

  return (
    <div className="stack gap-16">
      <div className="card row between gap-8" style={{ position: 'sticky', top: 'calc(8px + var(--safe-top))', zIndex: 5, padding: 10 }}>
        <button
          className="btn btn--primary grow"
          style={{ padding: '0 14px' }}
          onClick={() => {
            if (metro.running) {
              metro.stop();
            } else {
              setDone(false);
              setCurrentBar(-1);
              void metro.start();
            }
          }}
        >
          <Icon name={metro.running ? 'pause' : 'play'} size={20} />
          {metro.running ? 'Stopp' : done ? 'Nochmal' : 'Mitspielen'}
        </button>
        {metro.running && (
          <div className="stack center" style={{ minWidth: 28 }}>
            {countIn ? (
              <strong className="display" style={{ fontSize: 26, color: 'var(--xp)' }}>
                {(metro.tick?.beatInBar ?? 0) + 1}
              </strong>
            ) : (
              <strong className="display" style={{ fontSize: 26, color: 'var(--accent)' }}>
                {(metro.tick?.beatInBar ?? 0) + 1}
              </strong>
            )}
          </div>
        )}
        <TempoControl bpm={bpm} onChange={setBpm} compact />
      </div>
      <ChordSheet
        song={song}
        sectionKeys={sectionKeys}
        transpose={play.transpose}
        playAs={play.playAs}
        currentBar={currentBar}
        autoScroll={autoScroll && metro.running}
      />
    </div>
  );
}

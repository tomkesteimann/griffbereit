import { useCallback, useEffect, useRef, useState } from 'react';
import { unlockAudio } from './context';
import { Metronome, type Tick } from './metronome';

export function useMetronome(opts: {
  bpm: number;
  beatsPerBar: number;
  subdivisions?: number;
  countInBars?: number;
  onTick?: (t: Tick) => void;
}) {
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState<Tick | null>(null);
  const met = useRef<Metronome | null>(null);
  const onTickRef = useRef(opts.onTick);
  onTickRef.current = opts.onTick;

  const stop = useCallback(() => {
    met.current?.stop();
    met.current = null;
    setRunning(false);
  }, []);

  const start = useCallback(async () => {
    await unlockAudio();
    met.current?.stop();
    const m = new Metronome({
      bpm: opts.bpm,
      beatsPerBar: opts.beatsPerBar,
      subdivisions: opts.subdivisions ?? 1,
      countInBars: opts.countInBars ?? 1,
      onTick: (t) => {
        setTick(t);
        onTickRef.current?.(t);
      },
    });
    met.current = m;
    m.start();
    setTick(null);
    setRunning(true);
  }, [opts.bpm, opts.beatsPerBar, opts.subdivisions, opts.countInBars]);

  useEffect(() => {
    met.current?.setBpm(opts.bpm);
  }, [opts.bpm]);

  useEffect(() => () => met.current?.stop(), []);

  return { running, tick, start, stop };
}

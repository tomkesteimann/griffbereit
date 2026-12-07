/**
 * Zählt aktive Spielminuten während einer Einheit oder Session.
 * Mit Mikrofon: nur Zeit, in der wirklich Klang da ist. Ohne: Timer mit Selbstauskunft.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSettings } from '../state/store';
import { MicActivityDetector } from './activity';

export type TrackerMode = 'mic' | 'timer';

export interface PracticeTracker {
  mode: TrackerMode;
  activeSeconds: number;
  /** Gerade wird gespielt (nur Mikrofon). */
  isPlaying: boolean;
  /** Lautstärke 0..1 für die Anzeige. */
  level: number;
  micError: string | null;
  /** Liefert die gezählten Sekunden und setzt den Zähler zurück. */
  flush(): { seconds: number; source: TrackerMode };
}

export function usePracticeTracker(running: boolean): PracticeTracker {
  const settings = useSettings();
  const wantMic = settings.micEnabled && settings.micThresholdDb !== null;
  const [mode, setMode] = useState<TrackerMode>(wantMic ? 'mic' : 'timer');
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [level, setLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const detector = useRef<MicActivityDetector | null>(null);
  const timerMs = useRef(0);

  // Mikrofon starten
  useEffect(() => {
    if (!wantMic) {
      setMode('timer');
      return;
    }
    const d = new MicActivityDetector(settings.micThresholdDb ?? undefined);
    detector.current = d;
    let cancelled = false;
    d.onFrame = ({ db, active, activeMs }) => {
      setLevel(Math.max(0, Math.min(1, (db + 70) / 60)));
      setIsPlaying(active);
      setActiveSeconds(Math.floor(activeMs / 1000));
    };
    d.start()
      .then(() => {
        if (cancelled) d.stop();
        else setMode('mic');
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setMicError(e.message);
        setMode('timer');
      });
    return () => {
      cancelled = true;
      d.stop();
      detector.current = null;
    };
  }, [wantMic, settings.micThresholdDb]);

  // Zählen nur, solange running und die Seite sichtbar ist
  useEffect(() => {
    const d = detector.current;
    if (d) d.counting = running;
    if (mode !== 'timer' || !running) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const t = performance.now();
      if (document.visibilityState === 'visible') timerMs.current += t - last;
      last = t;
      setActiveSeconds(Math.floor(timerMs.current / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [running, mode]);

  const flush = useCallback(() => {
    let seconds: number;
    if (mode === 'mic' && detector.current) {
      seconds = Math.round(detector.current.activeMs / 1000);
      detector.current.activeMs = 0;
    } else {
      seconds = Math.round(timerMs.current / 1000);
      timerMs.current = 0;
    }
    setActiveSeconds(0);
    return { seconds, source: mode };
  }, [mode]);

  return { mode, activeSeconds, isPlaying, level, micError, flush };
}

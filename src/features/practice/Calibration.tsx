/**
 * Mikrofon-Kalibrierung: einmal Stille, einmal spielen, daraus die Schwelle ableiten.
 * Wird im Onboarding und in den Einstellungen verwendet.
 */
import { useEffect, useRef, useState } from 'react';
import { deriveThreshold, MicActivityDetector, MicError } from '../../audio/activity';
import { unlockAudio } from '../../audio/context';
import { Icon } from '../../ui/Icon';
import { Ring } from '../../ui/kit';
import { Mascot } from '../../ui/Mascot';

type Phase = 'intro' | 'starting' | 'silence' | 'playing' | 'result' | 'error';

export function PrivacyNote() {
  return (
    <div className="card card--tint stack gap-8">
      <div className="row gap-8">
        <Icon name="lock" size={18} style={{ color: 'var(--mint)' }} />
        <strong>Dein Mikrofon bleibt privat</strong>
      </div>
      <p className="small muted">
        Die App misst nur, <em>ob</em> gerade Klang da ist – wie ein Lautstärke-Zeiger. Sie erkennt keine Töne, nimmt nichts auf
        und schickt nichts ins Internet. Alles passiert hier auf deinem Gerät.
      </p>
    </div>
  );
}

export function Calibration({
  onDone,
  onSkip,
  skipLabel = 'Ohne Mikrofon weiter',
}: {
  onDone: (thresholdDb: number) => void;
  onSkip: () => void;
  skipLabel?: string;
}) {
  const [phase, setPhase] = useState<Phase>('intro');
  const [progress, setProgress] = useState(0);
  const [level, setLevel] = useState(0);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<ReturnType<typeof deriveThreshold> | null>(null);
  const det = useRef<MicActivityDetector | null>(null);
  const silence = useRef<number[]>([]);

  useEffect(() => () => det.current?.stop(), []);

  const toPct = (db: number) => Math.max(0, Math.min(1, (db + 80) / 70));

  async function start() {
    setPhase('starting');
    await unlockAudio();
    const d = new MicActivityDetector();
    det.current = d;
    try {
      await d.start();
    } catch (e) {
      const kind = e instanceof MicError ? e.kind : 'unknown';
      setError(
        kind === 'denied'
          ? 'Der Zugriff wurde nicht erlaubt. Kein Problem: Du kannst auch ohne Mikrofon üben, dann läuft ein Timer mit.'
          : kind === 'insecure'
            ? 'Das Mikrofon funktioniert nur, wenn die App über HTTPS geöffnet ist.'
            : 'Das Mikrofon konnte nicht gestartet werden.',
      );
      setPhase('error');
      return;
    }
    setPhase('silence');
    silence.current = await d.measure(3000, (r, db) => {
      setProgress(r);
      setLevel(toPct(db));
    });
    setPhase('playing');
    setProgress(0);
    const playing = await d.measure(4000, (r, db) => {
      setProgress(r);
      setLevel(toPct(db));
    });
    const res = deriveThreshold(silence.current, playing);
    setResult(res);
    d.threshold = res.threshold;
    d.onFrame = ({ db, active: a }) => {
      setLevel(toPct(db));
      setActive(a);
    };
    setPhase('result');
  }

  function retry() {
    det.current?.stop();
    det.current = null;
    setResult(null);
    setProgress(0);
    void start();
  }

  if (phase === 'intro') {
    return (
      <div className="stack gap-16">
        <PrivacyNote />
        <p className="muted">
          Damit die App deine Spielminuten zählen kann, lernt sie kurz, wie still es bei dir ist und wie laut dein Instrument klingt.
          Dauert 10 Sekunden.
        </p>
        <button className="btn btn--primary btn--lg btn--block" onClick={start}>
          <Icon name="mic" /> Mikrofon einrichten
        </button>
        <button className="btn btn--ghost btn--block" onClick={onSkip}>
          {skipLabel}
        </button>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="stack gap-16">
        <div className="notice">
          <Icon name="info" size={20} />
          <span>{error}</span>
        </div>
        <p className="small muted">
          Auf dem iPhone erlaubst du das Mikrofon unter Einstellungen › Safari › Mikrofon. Als installierte App fragt iOS beim nächsten
          Üben erneut.
        </p>
        <button className="btn btn--primary btn--block" onClick={onSkip}>
          Mit Timer weiter
        </button>
        <button className="btn btn--ghost btn--block" onClick={retry}>
          Nochmal versuchen
        </button>
      </div>
    );
  }

  if (phase === 'starting' || phase === 'silence' || phase === 'playing') {
    const isPlay = phase === 'playing';
    return (
      <div className="stack gap-24" style={{ alignItems: 'center', paddingTop: 12 }}>
        <Ring value={progress} size={150} stroke={12} color={isPlay ? 'var(--accent)' : 'var(--xp)'}>
          <Mascot mood={isPlay ? 'cheer' : 'calm'} size={78} />
        </Ring>
        <div className="stack gap-8 center">
          <h2>{phase === 'starting' ? 'Einen Moment …' : isPlay ? 'Jetzt spielen!' : 'Kurz ganz still sein'}</h2>
          <p className="muted">
            {isPlay
              ? 'Schlag einen Akkord an und lass ihn klingen – gern ein paar Mal hintereinander.'
              : 'Ich höre mir an, wie leise es bei dir ist.'}
          </p>
        </div>
        <div className="level-meter" style={{ width: '100%' }}>
          <span style={{ width: `${level * 100}%` }} />
        </div>
      </div>
    );
  }

  // Ergebnis mit Live-Test
  const thresholdPct = result ? Math.max(0, Math.min(1, (result.threshold + 80) / 70)) : 0.5;
  return (
    <div className="stack gap-16">
      <div className="row gap-12">
        <Mascot mood={active ? 'cheer' : 'happy'} size={64} />
        <div className="stack gap-4">
          <h3>{active ? 'Ich höre dich!' : 'Fertig eingestellt'}</h3>
          <p className="small muted">Spiel kurz zum Test: Der Balken wird orange, wenn ich dich höre.</p>
        </div>
      </div>
      <div className={`level-meter${active ? ' level-meter--active' : ''}`}>
        <span style={{ width: `${level * 100}%` }} />
        <b style={{ left: `${thresholdPct * 100}%` }} />
      </div>
      {result && !result.reliable && (
        <div className="notice">
          <Icon name="info" size={20} />
          <span>Spiel und Stille lagen nah beieinander. Wenn das Zählen später nicht klappt, kalibriere in einer ruhigeren Ecke neu.</span>
        </div>
      )}
      <button
        className="btn btn--primary btn--lg btn--block"
        onClick={() => {
          det.current?.stop();
          if (result) onDone(Math.round(result.threshold * 10) / 10);
        }}
      >
        Passt so
      </button>
      <button className="btn btn--ghost btn--block" onClick={retry}>
        <Icon name="refresh" size={20} /> Nochmal messen
      </button>
    </div>
  );
}

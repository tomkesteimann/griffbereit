/**
 * Erfolgs-Bildschirm nach einer Einheit oder Session – mit Freischalt-Animation für neue Songs.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { playSuccess } from '../../audio/synth';
import { RULES } from '../../config/app';
import { songsById } from '../../content';
import type { InstrumentId } from '../../content/types';
import { displayChord } from '../../domain/music';
import { useSettings } from '../../state/store';
import { Icon } from '../../ui/Icon';
import { Confetti, SongCover } from '../../ui/kit';
import { Mascot } from '../../ui/Mascot';
import type { CompletionResult } from '../practice/record';

const PRAISE = ['Stark gespielt!', 'Läuft bei dir!', 'Das klingt schon richtig gut.', 'Schön dranbleiben!', 'Wieder ein Stück weiter.'];

export function CompletionScreen({
  title,
  result,
  instrument,
  onContinue,
  continueLabel = 'Weiter',
}: {
  title?: string;
  result: CompletionResult;
  instrument: InstrumentId;
  onContinue: () => void;
  continueLabel?: string;
}) {
  const { notation, sounds } = useSettings();
  const [phase, setPhase] = useState<'summary' | 'unlock'>('summary');
  const [praise] = useState(() => PRAISE[Math.floor(Math.random() * PRAISE.length)]);

  useEffect(() => {
    if (sounds) playSuccess(phase === 'unlock' ? 'big' : 'small');
  }, [phase, sounds]);

  const minutes = Math.round(result.seconds / 60);

  if (phase === 'unlock') {
    return <UnlockCelebration songIds={result.newSongIds} instrument={instrument} onContinue={onContinue} />;
  }

  return (
    <div className="celebrate">
      <Confetti pieces={50} />
      <div className="pop-in">
        <Mascot mood="cheer" size={130} />
      </div>
      <div className="stack gap-8 center">
        <h1>{title ?? praise}</h1>
        {result.todayJustDone && (
          <p className="muted" style={{ fontSize: 17 }}>
            Tagesziel geschafft – {result.streakAfter} {result.streakAfter === 1 ? 'Tag' : 'Tage'} am Stück!
          </p>
        )}
      </div>
      <div className="stat-tiles" style={{ width: '100%', maxWidth: 420 }}>
        <div className="stat-tile pop-in" style={{ animationDelay: '0.1s' }}>
          <span className="small muted">XP</span>
          <span className="stat-tile__value" style={{ color: 'var(--xp)' }}>
            +{result.xpGained}
          </span>
        </div>
        <div className="stat-tile pop-in" style={{ animationDelay: '0.2s' }}>
          <span className="small muted">{result.source === 'mic' ? 'Aktiv gespielt' : 'Geübt (Timer)'}</span>
          <span className="stat-tile__value">{minutes < 1 ? '<1' : minutes} Min</span>
        </div>
        <div className="stat-tile pop-in" style={{ animationDelay: '0.3s' }}>
          <span className="small muted">Streak</span>
          <span className="stat-tile__value row gap-4" style={{ color: 'var(--accent)' }}>
            <Icon name="flame" size={26} /> {result.streakAfter}
          </span>
        </div>
        <div className="stat-tile pop-in" style={{ animationDelay: '0.4s' }}>
          <span className="small muted">{result.levelUp ? 'Level-Up!' : 'Neue Akkorde'}</span>
          <span className="stat-tile__value">
            {result.levelUp ? `Level ${result.levelUp}` : result.newChords.length ? result.newChords.map((c) => displayChord(c, notation)).join(' ') : '–'}
          </span>
        </div>
      </div>
      {!result.todayJustDone && result.streakAfter === result.streakBefore && result.seconds / 60 < RULES.streakMinMinutes && (
        <p className="small muted center" style={{ maxWidth: 360 }}>
          Für den Tages-Streak zählen {RULES.streakMinMinutes} aktive Minuten – alles, was du heute spielst, wird zusammengezählt.
        </p>
      )}
      <div style={{ width: '100%', maxWidth: 420 }} className="stack gap-8">
        {result.newSongIds.length > 0 ? (
          <button className="btn btn--primary btn--lg btn--block" onClick={() => setPhase('unlock')}>
            <Icon name="sparkle" /> {result.newSongIds.length === 1 ? 'Neuer Song!' : `${result.newSongIds.length} neue Songs!`}
          </button>
        ) : (
          <button className="btn btn--primary btn--lg btn--block" onClick={onContinue}>
            {continueLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function UnlockCelebration({
  songIds,
  instrument,
  onContinue,
}: {
  songIds: string[];
  instrument: InstrumentId;
  onContinue: () => void;
}) {
  const list = songIds.map((id) => songsById.get(id)).filter(Boolean);
  return (
    <div className="celebrate" style={{ justifyContent: 'flex-start', paddingTop: 'calc(48px + var(--safe-top))' }}>
      <Confetti pieces={90} />
      <div className="pop-in">
        <Mascot mood="cheer" size={110} />
      </div>
      <div className="stack gap-8 center">
        <span className="eyebrow">Freigeschaltet</span>
        <h1>
          {list.length === 1 ? 'Ein neuer Song wartet!' : `${list.length} neue Songs warten!`}
        </h1>
        <p className="muted">Mit deinen Akkorden kannst du die jetzt spielen.</p>
      </div>
      <div className="stack gap-8" style={{ width: '100%', maxWidth: 420 }}>
        {list.slice(0, 8).map((s, i) => (
          <Link
            key={s!.id}
            to={`/songbuch/${s!.id}`}
            className="song-card pop-in"
            style={{ animationDelay: `${0.15 + i * 0.08}s` }}
            onClick={onContinue}
          >
            <SongCover title={s!.title} />
            <div className="grow stack">
              <span className="song-title">{s!.title}</span>
              <span className="small muted">{s!.artist}</span>
            </div>
            <Icon name="chevronRight" style={{ color: 'var(--ink-3)' }} />
          </Link>
        ))}
        {list.length > 8 && <p className="center small muted">… und {list.length - 8} weitere im Songbuch</p>}
      </div>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <button className="btn btn--primary btn--lg btn--block" onClick={onContinue}>
          Weiter
        </button>
      </div>
      <span className="sr-only">{instrument}</span>
    </div>
  );
}

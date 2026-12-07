/**
 * Einen ganzen Song üben: mitspielen, danach bewerten (sitzt / wackelig / weg).
 * Wird aus dem Songbuch und in der täglichen Session verwendet.
 */
import { useMemo, useState } from 'react';
import { usePracticeTracker } from '../../audio/usePracticeTracker';
import { songsById } from '../../content';
import type { InstrumentId } from '../../content/types';
import type { Rating } from '../../domain/events';
import { songPlayability } from '../../domain/unlocks';
import { useProgress } from '../../state/store';
import { Icon } from '../../ui/Icon';
import { ProgressBar, Sheet } from '../../ui/kit';
import { CompletionScreen } from '../celebrate/Completion';
import { recordCompletion, type CompletionResult } from '../practice/record';
import { TrackerBadge } from '../practice/TrackerBadge';
import { PlayAlong } from './PlayAlong';
import { ListenLinks } from './links';

const RATING_STYLE = (color: string, text = color) =>
  ({ '--ledge': color, borderColor: color, color: text, padding: '0 8px', minHeight: 50, gap: 6, fontSize: 16 }) as React.CSSProperties;

export function RatingButtons({ onRate }: { onRate: (r: Rating) => void }) {
  return (
    <div className="stack gap-8">
      <p className="small" style={{ fontWeight: 700 }}>
        Wie lief’s? <span className="faint" style={{ fontWeight: 500 }}>Danach plane ich die nächste Wiederholung.</span>
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        <button className="btn" style={RATING_STYLE('var(--mint)')} onClick={() => onRate('sitzt')}>
          <Icon name="check" size={20} /> Sitzt
        </button>
        <button className="btn" style={RATING_STYLE('var(--sun)', '#9a6500')} onClick={() => onRate('wackelig')}>
          Wackelig
        </button>
        <button className="btn" style={RATING_STYLE('var(--rose)')} onClick={() => onRate('weg')}>
          Weg
        </button>
      </div>
    </div>
  );
}

export function SongPractice({
  songId,
  instrument,
  eyebrow,
  onClose,
  onDone,
  progressValue,
  showCompletion = true,
  continueLabel,
}: {
  songId: string;
  instrument: InstrumentId;
  eyebrow?: string;
  onClose: () => void;
  onDone: () => void;
  progressValue?: number;
  showCompletion?: boolean;
  continueLabel?: string;
}) {
  const song = songsById.get(songId);
  const progress = useProgress();
  const [finishedOnce, setFinishedOnce] = useState(false);
  const [result, setResult] = useState<CompletionResult | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const tracker = usePracticeTracker(!result);
  const play = useMemo(
    () => (song ? songPlayability(song, instrument, progress.instruments[instrument].learned) : null),
    [song, instrument, progress],
  );

  if (!song || !play) return null;

  if (result && showCompletion) {
    return <CompletionScreen result={result} instrument={instrument} onContinue={onDone} continueLabel={continueLabel} />;
  }

  const rate = (rating: Rating) => {
    const r = recordCompletion(instrument, tracker.flush(), [{ type: 'song_review', instrument, songId, rating }]);
    if (showCompletion) setResult(r);
    else onDone();
  };

  return (
    <div className="player">
      <div className="player__top">
        <button className="icon-btn icon-btn--plain" aria-label="Beenden" onClick={() => setConfirmExit(true)}>
          <Icon name="close" />
        </button>
        <div className="grow">{progressValue !== undefined && <ProgressBar value={progressValue} />}</div>
        <TrackerBadge tracker={tracker} />
      </div>
      <div className="player__body">
        <div className="stack gap-8">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1>{song.title}</h1>
          <p className="muted">
            {song.artist}
            {play.capo ? ` · Kapo ${play.capo}` : ''}
            {play.transpose ? ' · Originaltonart' : ''}
          </p>
          <ListenLinks song={song} compact />
        </div>
        <PlayAlong song={song} instrument={instrument} sectionKeys={song.form} onFinished={() => setFinishedOnce(true)} />
      </div>
      <div
        className="player__footer card"
        style={{ position: 'sticky', bottom: 'calc(8px + var(--safe-bottom))', padding: 12, boxShadow: finishedOnce ? '0 0 0 3px var(--accent), var(--shadow-pop)' : 'var(--shadow-pop)' }}
      >
        <RatingButtons onRate={rate} />
      </div>

      <Sheet open={confirmExit} onClose={() => setConfirmExit(false)} label="Song beenden">
        <div className="stack gap-16">
          <h2>Song beenden?</h2>
          <p className="muted">Deine Spielzeit wird trotzdem gezählt.</p>
          <button className="btn btn--primary btn--block" onClick={() => setConfirmExit(false)}>
            Weiterspielen
          </button>
          <button
            className="btn btn--ghost btn--block"
            onClick={() => {
              const p = tracker.flush();
              if (p.seconds >= 3) recordCompletion(instrument, p, []);
              onClose();
            }}
          >
            Beenden
          </button>
        </div>
      </Sheet>
    </div>
  );
}

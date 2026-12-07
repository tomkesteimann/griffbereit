import { useState } from 'react';
import { usePracticeTracker } from '../../audio/usePracticeTracker';
import { unitsById } from '../../content';
import type { PracticeEventInput } from '../../domain/events';
import { Icon } from '../../ui/Icon';
import { ProgressBar, Sheet } from '../../ui/kit';
import { CompletionScreen } from '../celebrate/Completion';
import { recordCompletion, type CompletionResult } from '../practice/record';
import { TrackerBadge } from '../practice/TrackerBadge';
import { ChangeDrillCard, CpmCard, InfoCard, LearnChordCard, PatternCard, SongSectionCard } from './cards';

export function UnitPlayer({
  unitId,
  onClose,
  onFinished,
  label,
  continueLabel,
}: {
  unitId: string;
  onClose: () => void;
  onFinished: () => void;
  label?: string;
  continueLabel?: string;
}) {
  const ref = unitsById.get(unitId);
  const [index, setIndex] = useState(0);
  const [cpm, setCpm] = useState<PracticeEventInput[]>([]);
  const [result, setResult] = useState<CompletionResult | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const tracker = usePracticeTracker(!result && !confirmExit);

  if (!ref) {
    return (
      <div className="player">
        <p>Diese Einheit gibt es nicht.</p>
        <button className="btn" onClick={onClose}>
          Zurück
        </button>
      </div>
    );
  }
  const { unit, instrument } = ref;

  if (result) {
    return <CompletionScreen result={result} instrument={instrument} onContinue={onFinished} continueLabel={continueLabel} />;
  }

  const card = unit.cards[index];
  const next = () => {
    if (index < unit.cards.length - 1) {
      setIndex(index + 1);
      window.scrollTo({ top: 0 });
      return;
    }
    const r = recordCompletion(instrument, tracker.flush(), [...cpm, { type: 'unit_complete', instrument, unitId }]);
    setResult(r);
  };

  const exit = () => {
    const practice = tracker.flush();
    if (practice.seconds >= 3 || cpm.length) recordCompletion(instrument, practice, cpm);
    onClose();
  };

  return (
    <div className="player">
      <div className="player__top">
        <button className="icon-btn icon-btn--plain" aria-label="Beenden" onClick={() => setConfirmExit(true)}>
          <Icon name="close" />
        </button>
        <div className="grow stack gap-4">
          <ProgressBar value={(index + 1) / unit.cards.length} />
          {label && <span className="tiny faint">{label}</span>}
        </div>
        <TrackerBadge tracker={tracker} />
      </div>

      {tracker.micError && index === 0 && (
        <div className="notice small">
          <Icon name="info" size={18} />
          <span>Mikrofon nicht verfügbar – ich zähle mit dem Timer weiter.</span>
        </div>
      )}

      <div key={index} style={{ display: 'contents' }}>
        {card.type === 'info' && <InfoCard card={card} instrument={instrument} onNext={next} />}
        {card.type === 'learnChord' && <LearnChordCard card={card} instrument={instrument} onNext={next} />}
        {card.type === 'changeDrill' && <ChangeDrillCard card={card} instrument={instrument} onNext={next} />}
        {card.type === 'changesPerMinute' && (
          <CpmCard
            card={card}
            instrument={instrument}
            onNext={next}
            onResult={(count) => setCpm((c) => [...c, { type: 'cpm', instrument, chords: card.chords, count }])}
          />
        )}
        {card.type === 'pattern' && <PatternCard card={card} instrument={instrument} onNext={next} />}
        {card.type === 'songSection' && (
          <SongSectionCard card={card} instrument={instrument} onNext={next} focusChords={unit.teaches} seed={unit.id} />
        )}
      </div>

      <Sheet open={confirmExit} onClose={() => setConfirmExit(false)} label="Einheit beenden">
        <div className="stack gap-16">
          <h2>Für heute genug?</h2>
          <p className="muted">
            Kein Problem. Deine bisherige Spielzeit zählt trotzdem. Die Einheit kannst du jederzeit neu starten.
          </p>
          <button className="btn btn--primary btn--block" onClick={() => setConfirmExit(false)}>
            Weiterspielen
          </button>
          <button className="btn btn--ghost btn--block" onClick={exit}>
            Beenden
          </button>
        </div>
      </Sheet>
    </div>
  );
}

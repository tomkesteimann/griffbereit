import type { PracticeTracker } from '../../audio/usePracticeTracker';
import { Icon } from '../../ui/Icon';
import { formatDuration } from './record';

export function TrackerBadge({ tracker }: { tracker: PracticeTracker }) {
  if (tracker.mode === 'mic') {
    return (
      <span className={`tracker${tracker.isPlaying ? ' tracker--live' : ''}`} title="Aktive Spielzeit (Mikrofon)">
        <Icon name="mic" size={15} />
        <span className="tracker__meter">
          <span style={{ height: `${Math.round(tracker.level * 100)}%` }} />
        </span>
        {formatDuration(tracker.activeSeconds)}
      </span>
    );
  }
  return (
    <span className="tracker" title="Timer (Selbstauskunft)">
      <Icon name="timer" size={15} />
      {formatDuration(tracker.activeSeconds)}
    </span>
  );
}

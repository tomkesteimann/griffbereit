/**
 * Die tägliche Session: neue Einheit → Wiederholungen → Song zum Spaß, ohne Nachdenken nacheinander.
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { playSuccess } from '../../audio/synth';
import { dayKey, now } from '../../domain/clock';
import { emptyAppData } from '../../domain/events';
import { deriveProgress } from '../../domain/progress';
import { buildDailySession, type SessionItem } from '../../domain/session';
import { useApp, useProfile, useProgress, useSettings, useToday } from '../../state/store';
import { Icon } from '../../ui/Icon';
import { Confetti } from '../../ui/kit';
import { Mascot } from '../../ui/Mascot';
import { SongPractice } from '../songbook/SongPractice';
import { UnitPlayer } from '../unit/UnitPlayer';

export function useTodaySession(extra = false): SessionItem[] {
  const profile = useProfile();
  const progress = useProgress();
  const today = useToday();
  return useMemo(() => {
    if (!profile) return [];
    const p = progress.instruments[profile.activeInstrument];
    return buildDailySession({
      profile,
      instrument: profile.activeInstrument,
      completed: p.completed,
      learned: p.learned,
      memory: progress.memory,
      today: extra ? `${today}-extra` : today,
    });
  }, [profile, progress, today, extra]);
}

export function SessionPlayer() {
  const navigate = useNavigate();
  const profile = useProfile();
  const { sounds } = useSettings();
  const live = useTodaySession();
  const [items] = useState<SessionItem[]>(live);
  const [index, setIndex] = useState(0);
  const [startCount] = useState(() => useApp.getState().data.events.length);
  const [summary, setSummary] = useState<{ minutes: number; xp: number; streak: number; todayDone: boolean } | null>(null);

  if (!profile) return null;
  const instrument = profile.activeInstrument;

  const finishSession = () => {
    const state = useApp.getState();
    state.addEvents([{ type: 'session_complete', instrument }]);
    const events = useApp.getState().data.events;
    const today = dayKey(now());
    const before = deriveProgress({ ...emptyAppData(), events: events.slice(0, startCount) }, today);
    const after = deriveProgress({ ...emptyAppData(), events }, today);
    const seconds = events.slice(startCount).reduce((s, e) => s + (e.type === 'practice' ? e.seconds : 0), 0);
    setSummary({
      minutes: Math.round(seconds / 60),
      xp: after.xp.total - before.xp.total,
      streak: after.streak.current,
      todayDone: after.streak.todayDone,
    });
    if (sounds) playSuccess('big');
  };

  const next = () => {
    if (index + 1 >= items.length) finishSession();
    else setIndex(index + 1);
    window.scrollTo({ top: 0 });
  };

  if (summary || items.length === 0) {
    return (
      <div className="celebrate">
        {summary && <Confetti />}
        <div className="pop-in">
          <Mascot mood="cheer" size={140} />
        </div>
        <div className="stack gap-8 center">
          <span className="eyebrow">Session geschafft</span>
          <h1>Richtig gut gemacht!</h1>
          <p className="muted" style={{ fontSize: 17, maxWidth: 360 }}>
            {summary?.todayDone
              ? `Dein Streak steht bei ${summary.streak} ${summary.streak === 1 ? 'Tag' : 'Tagen'}. Morgen geht’s weiter.`
              : 'Jede Minute zählt. Wenn du heute noch ein bisschen spielst, wächst dein Streak.'}
          </p>
        </div>
        {summary && (
          <div className="stat-tiles" style={{ width: '100%', maxWidth: 420 }}>
            <div className="stat-tile">
              <span className="small muted">Gespielt</span>
              <span className="stat-tile__value">{summary.minutes} Min</span>
            </div>
            <div className="stat-tile">
              <span className="small muted">XP</span>
              <span className="stat-tile__value" style={{ color: 'var(--xp)' }}>
                +{summary.xp}
              </span>
            </div>
          </div>
        )}
        <button className="btn btn--primary btn--lg btn--block" style={{ maxWidth: 420 }} onClick={() => navigate('/', { replace: true })}>
          <Icon name="check" /> Fertig
        </button>
      </div>
    );
  }

  const item = items[index];
  const label = `Session · Teil ${index + 1} von ${items.length}`;
  const isLast = index === items.length - 1;
  const continueLabel = isLast ? 'Session abschließen' : 'Weiter zum nächsten Teil';

  if (item.kind === 'unit') {
    return (
      <UnitPlayer
        key={index}
        unitId={item.unitId}
        label={label}
        onClose={() => navigate('/', { replace: true })}
        onFinished={next}
        continueLabel={continueLabel}
      />
    );
  }
  return (
    <SongPractice
      key={index}
      songId={item.songId}
      instrument={instrument}
      eyebrow={`${item.kind === 'review' ? 'Wiederholung' : 'Song zum Spaß'} · Teil ${index + 1} von ${items.length}`}
      progressValue={(index + 1) / items.length}
      onClose={() => navigate('/', { replace: true })}
      onDone={next}
      continueLabel={continueLabel}
    />
  );
}

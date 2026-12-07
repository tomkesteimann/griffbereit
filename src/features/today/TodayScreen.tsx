import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { unlockAudio } from '../../audio/context';
import { RULES } from '../../config/app';
import { instrumentLabels, songsById, unitsById } from '../../content';
import { dayKey, greeting, now, WEEKDAY_SHORT } from '../../domain/clock';
import { displayChord } from '../../domain/music';
import { sessionMinutes } from '../../domain/session';
import { unlockedSongIds } from '../../domain/unlocks';
import { useApp, useProfile, useProgress, useSettings, useToday } from '../../state/store';
import { Icon, instrumentIcon } from '../../ui/Icon';
import { ProgressBar, Ring } from '../../ui/kit';
import { Mascot, type MascotMood } from '../../ui/Mascot';
import { useTodaySession } from '../session/SessionPlayer';
import { InstrumentSwitcher } from './InstrumentSwitcher';

export function TodayScreen() {
  const navigate = useNavigate();
  const profile = useProfile()!;
  const progress = useProgress();
  const today = useToday();
  const { notation } = useSettings();
  const events = useApp((s) => s.data.events);
  const instrument = profile.activeInstrument;
  const p = progress.instruments[instrument];

  const sessionDone = useMemo(
    () => events.some((e) => e.type === 'session_complete' && e.instrument === instrument && dayKey(e.at) === today),
    [events, instrument, today],
  );
  const items = useTodaySession(sessionDone);
  const streak = progress.streak;
  const week = progress.week;
  const everPracticed = events.some((e) => e.type === 'practice');

  const nextUnitRef = p.nextUnitId ? unitsById.get(p.nextUnitId) : null;
  const nextUnlocks = useMemo(() => {
    if (!nextUnitRef || nextUnitRef.unit.teaches.length === 0) return 0;
    const learned = new Set([...p.learned, ...nextUnitRef.unit.teaches]);
    return unlockedSongIds(instrument, learned).size - p.unlocked.size;
  }, [nextUnitRef, p, instrument]);

  let mood: MascotMood = 'happy';
  let message: string;
  if (!everPracticed) {
    message = 'Schön, dass du da bist! Deine erste Session dauert nur ein paar Minuten.';
    mood = 'cheer';
  } else if (streak.todayDone) {
    message = sessionDone ? 'Tagesziel und Session geschafft. Alles ab jetzt ist Bonus!' : 'Tagesziel geschafft. Lust auf mehr?';
    mood = 'cheer';
  } else if (streak.freezeUsedRecently) {
    message = 'Gestern hat dich ein Streak-Freeze aufgefangen. Heute geht’s einfach weiter.';
  } else if (streak.current > 0) {
    message = `${streak.current} ${streak.current === 1 ? 'Tag' : 'Tage'} am Stück! Ein paar Minuten heute halten den Streak am Leben.`;
  } else {
    message = `Schön, dich zu sehen. ${instrumentLabels[instrument]} schnappen und einfach loslegen.`;
  }

  const minutesToday = Math.floor(streak.todayMinutes);
  const name = profile.name ? `, ${profile.name}` : '';

  return (
    <div className="page">
      <header className="page-header">
        <div className="stack gap-4">
          <span className="muted small" style={{ fontWeight: 600 }}>
            {now().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}
          </span>
          <h1>
            {greeting(now())}
            {name}
          </h1>
        </div>
        <InstrumentSwitcher />
      </header>

      <section className="today-hero stack gap-16">
        <div className="row gap-16">
          <Ring value={Math.min(1, week.metCount / profile.weeklyGoalDays)} size={92} stroke={10}>
            <div className="stack center" style={{ lineHeight: 1 }}>
              <Icon name="flame" size={26} style={{ color: streak.current ? 'var(--accent)' : 'var(--ink-3)' }} />
              <strong className="display" style={{ fontSize: 22 }}>
                {streak.current}
              </strong>
            </div>
          </Ring>
          <div className="stack gap-4 grow">
            <span className="display" style={{ fontSize: 22, fontWeight: 800 }}>
              {streak.current === 0 ? 'Neuer Streak' : `${streak.current} ${streak.current === 1 ? 'Tag' : 'Tage'} am Stück`}
            </span>
            <span className="small muted">
              Wochenziel: {week.metCount} von {profile.weeklyGoalDays} Tagen
            </span>
            {streak.freezes > 0 && (
              <span className="badge badge--ice" style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                <Icon name="snow" size={13} stroke={2.6} /> {streak.freezes} Streak-Freeze{streak.freezes > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
        <div className="week-dots">
          {week.days.map((d, i) => (
            <div
              key={d.key}
              className={`week-dot${d.met ? ' week-dot--met' : ''}${d.frozen ? ' week-dot--frozen' : ''}${d.isToday ? ' week-dot--today' : ''}`}
            >
              <i>{d.met ? <Icon name="check" size={16} stroke={3} /> : d.frozen ? <Icon name="snow" size={15} /> : null}</i>
              {WEEKDAY_SHORT[i]}
            </div>
          ))}
        </div>
        <div className="stack gap-8">
          <div className="row between small">
            <span style={{ fontWeight: 700 }}>Heute</span>
            <span className="muted">
              {streak.todayDone ? `${minutesToday} Min gespielt` : `${minutesToday} von ${RULES.streakMinMinutes} Min`}
            </span>
          </div>
          <ProgressBar value={streak.todayMinutes / RULES.streakMinMinutes} />
        </div>
      </section>

      <div className="hero-bubble">
        <Mascot mood={mood} size={64} wiggle={mood === 'cheer'} />
        <div className="speech grow">{message}</div>
      </div>

      <section className="card stack gap-12">
        <div className="row between">
          <div className="stack gap-4">
            <span className="eyebrow">{sessionDone ? 'Bonus-Runde' : 'Deine Session heute'}</span>
            <h2>ca. {Math.max(1, sessionMinutes(items))} Minuten</h2>
          </div>
          <span className="choice__icon" style={{ background: 'var(--accent-soft)' }}>
            <Icon name={instrumentIcon[instrument]} size={26} />
          </span>
        </div>
        <div>
          {items.map((item, i) => {
            if (item.kind === 'unit') {
              const ref = unitsById.get(item.unitId);
              return (
                <div key={i} className="session-item">
                  <span className="session-item__icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                    <Icon name="sparkle" />
                  </span>
                  <div className="grow stack">
                    <strong>{ref?.unit.title}</strong>
                    <span className="small muted">
                      Neue Einheit · {ref?.section.title}
                      {ref?.unit.teaches.length ? ` · ${ref.unit.teaches.map((c) => displayChord(c, notation)).join(', ')}` : ''}
                    </span>
                  </div>
                  <span className="small faint">{item.minutes} Min</span>
                </div>
              );
            }
            const song = songsById.get(item.songId);
            return (
              <div key={i} className="session-item">
                <span
                  className="session-item__icon"
                  style={{ background: item.kind === 'review' ? 'var(--xp-soft)' : 'var(--mint-soft)', color: item.kind === 'review' ? 'var(--xp)' : 'var(--mint)' }}
                >
                  <Icon name={item.kind === 'review' ? 'refresh' : 'music'} />
                </span>
                <div className="grow stack">
                  <strong>{song?.title}</strong>
                  <span className="small muted">
                    {item.kind === 'review' ? 'Wiederholung' : 'Song zum Spaß'} · {song?.artist}
                  </span>
                </div>
                <span className="small faint">{item.minutes} Min</span>
              </div>
            );
          })}
          {items.length === 0 && <p className="muted">Alles erledigt! Im Songbuch warten deine Songs zum freien Spielen.</p>}
        </div>
        {items.length > 0 && (
          <button
            className="btn btn--primary btn--lg btn--block"
            onClick={async () => {
              await unlockAudio();
              navigate('/session');
            }}
          >
            <Icon name="play" /> {sessionDone ? 'Noch eine Runde' : 'Los geht’s'}
          </button>
        )}
      </section>

      {nextUnitRef && nextUnlocks > 0 && (
        <Link to="/pfad" className="card card--tint card--tap row gap-12" style={{ textDecoration: 'none' }}>
          <span className="choice__icon" style={{ background: 'var(--surface)' }}>
            <Icon name="lock" />
          </span>
          <div className="grow stack gap-4">
            <strong>
              {nextUnitRef.unit.teaches.map((c) => displayChord(c, notation)).join(' & ')} lernen = {nextUnlocks} neue{' '}
              {nextUnlocks === 1 ? 'Song' : 'Songs'}
            </strong>
            <span className="small muted">Mit der nächsten Einheit wächst dein Songbuch.</span>
          </div>
          <Icon name="chevronRight" style={{ color: 'var(--ink-3)' }} />
        </Link>
      )}

      <Link to="/songbuch" className="card card--tap row gap-12" style={{ textDecoration: 'none' }}>
        <span className="choice__icon">
          <Icon name="book" />
        </span>
        <div className="grow stack gap-4">
          <strong>{p.unlocked.size} Songs spielbar</strong>
          <span className="small muted">auf {instrumentLabels[instrument] === 'Klavier' ? 'dem Klavier' : `der ${instrumentLabels[instrument]}`}</span>
        </div>
        <Icon name="chevronRight" style={{ color: 'var(--ink-3)' }} />
      </Link>
    </div>
  );
}

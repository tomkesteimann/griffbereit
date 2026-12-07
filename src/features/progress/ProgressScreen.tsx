import { useMemo } from 'react';
import { RULES } from '../../config/app';
import { instrumentLabels, songs } from '../../content';
import { addDays, parseDayKey, startOfWeek, WEEKDAY_SHORT } from '../../domain/clock';
import { displayChord } from '../../domain/music';
import { lastDays } from '../../domain/progress';
import { useProfile, useProgress, useSettings, useToday } from '../../state/store';
import { Icon, instrumentIcon } from '../../ui/Icon';
import { ProgressBar } from '../../ui/kit';
import { songStatus } from '../songbook/status';

export function ProgressScreen() {
  const profile = useProfile()!;
  const progress = useProgress();
  const today = useToday();
  const { notation } = useSettings();
  const instrument = profile.activeInstrument;
  const p = progress.instruments[instrument];

  const days = lastDays(progress.minutesByDay, today, 7);
  const maxMin = Math.max(RULES.streakMinMinutes * 2, ...days.map((d) => d.minutes));

  const statuses = useMemo(() => songs.map((s) => songStatus(s, instrument, progress)), [instrument, progress]);
  const songCounts = {
    unlocked: statuses.filter((s) => s === 'unlocked' || s === 'practiced' || s === 'mastered').length,
    practiced: statuses.filter((s) => s === 'practiced' || s === 'mastered').length,
    mastered: statuses.filter((s) => s === 'mastered').length,
  };

  // Streak-Kalender: letzte 5 Wochen
  const calStart = addDays(startOfWeek(today), -28);
  const calDays = Array.from({ length: 35 }, (_, i) => addDays(calStart, i));

  const cpmPairs = useMemo(() => {
    const map = new Map<string, { chords: [string, string]; values: number[] }>();
    for (const c of p.cpm) {
      const key = [...c.chords].sort().join('-');
      const entry = map.get(key) ?? { chords: c.chords, values: [] };
      entry.values.push(c.count);
      map.set(key, entry);
    }
    return [...map.values()];
  }, [p.cpm]);

  return (
    <div className="page">
      <header className="stack gap-4">
        <span className="eyebrow">Fortschritt</span>
        <h1>Schau, wie weit du bist</h1>
      </header>

      <div className="stat-tiles">
        <div className="stat-tile">
          <span className="small muted">Streak</span>
          <span className="stat-tile__value row gap-4" style={{ color: 'var(--accent)' }}>
            <Icon name="flame" size={24} /> {progress.streak.current}
          </span>
          <span className="tiny faint">Rekord: {progress.streak.best}</span>
        </div>
        <div className="stat-tile">
          <span className="small muted">Aktive Minuten</span>
          <span className="stat-tile__value">{Math.round(progress.totalMinutes)}</span>
          <span className="tiny faint">insgesamt</span>
        </div>
      </div>

      <section className="stack gap-12">
        <h3>Level</h3>
        {profile.instruments.map((i) => {
          const ip = progress.instruments[i];
          return (
            <div key={i} className="card stack gap-12">
              <div className="row gap-12">
                <span className="choice__icon">
                  <Icon name={instrumentIcon[i]} size={26} />
                </span>
                <div className="grow stack">
                  <strong className="display" style={{ fontSize: 19 }}>
                    {instrumentLabels[i]} · Level {ip.level.level}
                  </strong>
                  <span className="small muted">
                    {ip.xp} XP · {ip.learned.size} Akkorde · {Math.round(ip.minutesTotal)} Min
                  </span>
                </div>
              </div>
              <ProgressBar value={ip.level.ratio} variant="xp" />
              <span className="tiny faint">
                Noch {ip.level.needed - ip.level.current} XP bis Level {ip.level.level + 1}
              </span>
            </div>
          );
        })}
      </section>

      <section className="card stack gap-16">
        <div className="section-title">
          <h3>Diese Woche</h3>
          <span className="small muted">
            {progress.week.metCount} / {profile.weeklyGoalDays} Tage
          </span>
        </div>
        <svg viewBox="0 0 320 150" width="100%" role="img" aria-label="Aktive Minuten der letzten 7 Tage">
          <line
            x1="0"
            x2="320"
            y1={120 - (RULES.streakMinMinutes / maxMin) * 100}
            y2={120 - (RULES.streakMinMinutes / maxMin) * 100}
            stroke="var(--line-strong)"
            strokeDasharray="4 5"
          />
          {days.map((d, i) => {
            const h = Math.max(4, (d.minutes / maxMin) * 100);
            const x = 12 + i * 44;
            const met = d.minutes >= RULES.streakMinMinutes;
            return (
              <g key={d.key}>
                <rect x={x} y={120 - h} width="30" height={h} rx="9" fill={met ? 'var(--accent)' : 'var(--accent-soft)'} />
                {d.minutes > 0 && (
                  <text x={x + 15} y={114 - h} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink-2)">
                    {Math.round(d.minutes)}
                  </text>
                )}
                <text x={x + 15} y="140" textAnchor="middle" fontSize="12" fontWeight="700" fill={d.key === today ? 'var(--ink)' : 'var(--ink-3)'}>
                  {WEEKDAY_SHORT[(parseDayKey(d.key).getDay() + 6) % 7]}
                </text>
              </g>
            );
          })}
        </svg>
        <span className="tiny faint">Gestrichelte Linie: {RULES.streakMinMinutes} Minuten Tagesziel</span>
      </section>

      <section className="card stack gap-12">
        <h3>Streak-Kalender</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
          {WEEKDAY_SHORT.map((w) => (
            <span key={w} className="tiny faint center" style={{ fontWeight: 700 }}>
              {w}
            </span>
          ))}
          {calDays.map((d) => {
            const min = progress.minutesByDay.get(d) ?? 0;
            const met = progress.streak.metDays.has(d);
            const frozen = progress.streak.frozenDays.has(d);
            const future = d > today;
            return (
              <div
                key={d}
                title={`${d}: ${Math.round(min)} Min`}
                style={{
                  aspectRatio: '1',
                  borderRadius: 10,
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 12,
                  fontWeight: 700,
                  background: met ? 'var(--accent)' : frozen ? 'var(--ice-soft)' : min > 0 ? 'var(--accent-soft)' : 'var(--surface-2)',
                  color: met ? '#fff' : frozen ? 'var(--ice)' : 'var(--ink-3)',
                  opacity: future ? 0.35 : 1,
                  outline: d === today ? '2px solid var(--ink)' : 'none',
                  outlineOffset: 1,
                }}
              >
                {frozen ? <Icon name="snow" size={14} /> : parseDayKey(d).getDate()}
              </div>
            );
          })}
        </div>
      </section>

      <section className="stack gap-12">
        <div className="section-title">
          <h3>Gelernte Akkorde</h3>
          <span className="small muted">{p.learned.size}</span>
        </div>
        <div className="row wrap gap-8">
          {[...p.learned].map((c) => (
            <span key={c} className="chord-chip chord-chip--learned">
              {displayChord(c, notation)}
            </span>
          ))}
          {p.learned.size === 0 && <span className="muted small">Noch keine – deine erste Einheit bringt dir den ersten bei.</span>}
        </div>
      </section>

      <section className="stack gap-12">
        <h3>Songbuch</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <div className="stat-tile">
            <span className="stat-tile__value">{songCounts.unlocked}</span>
            <span className="tiny muted">freigeschaltet</span>
          </div>
          <div className="stat-tile">
            <span className="stat-tile__value">{songCounts.practiced}</span>
            <span className="tiny muted">geübt</span>
          </div>
          <div className="stat-tile">
            <span className="stat-tile__value" style={{ color: 'var(--mint)' }}>
              {songCounts.mastered}
            </span>
            <span className="tiny muted">sitzen</span>
          </div>
        </div>
      </section>

      <section className="card stack gap-12">
        <h3>Akkordwechsel pro Minute</h3>
        {cpmPairs.length === 0 && <p className="small muted">Die Ein-Minuten-Challenges im Lernpfad landen hier.</p>}
        {cpmPairs.map(({ chords, values }) => {
          const best = Math.max(...values);
          const max = Math.max(...values, 1);
          return (
            <div key={chords.join('-')} className="row gap-12">
              <strong className="display" style={{ minWidth: 86 }}>
                {displayChord(chords[0], notation)} ↔ {displayChord(chords[1], notation)}
              </strong>
              <svg viewBox="0 0 120 32" width="120" height="32" aria-hidden="true" className="grow">
                <polyline
                  points={values.map((v, i) => `${values.length === 1 ? 60 : (i / (values.length - 1)) * 116 + 2},${30 - (v / max) * 26}`).join(' ')}
                  fill="none"
                  stroke="var(--xp)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {values.map((v, i) => (
                  <circle key={i} cx={values.length === 1 ? 60 : (i / (values.length - 1)) * 116 + 2} cy={30 - (v / max) * 26} r="2.8" fill="var(--xp)" />
                ))}
              </svg>
              <span className="badge badge--xp">Best {best}</span>
            </div>
          );
        })}
      </section>
    </div>
  );
}

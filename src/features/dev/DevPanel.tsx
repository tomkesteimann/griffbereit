/**
 * Test-Modus: Tage vorspulen, XP vergeben, Streaks simulieren.
 * Freischalten: im Profil 5× auf die Versionsnummer tippen.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { chordsInPathOrder, instrumentLabels } from '../../content';
import { addDays, dayKey, now } from '../../domain/clock';
import type { PracticeEventInput } from '../../domain/events';
import { useApp, useProfile, useProgress, useSettings } from '../../state/store';
import { Icon } from '../../ui/Icon';

export function DevPanel() {
  const navigate = useNavigate();
  const profile = useProfile()!;
  const settings = useSettings();
  const progress = useProgress();
  const events = useApp((s) => s.data.events);
  const { addEvents, updateSettings, replaceData, resetAll } = useApp.getState();
  const [log, setLog] = useState<string[]>([]);
  const instrument = profile.activeInstrument;
  const p = progress.instruments[instrument];

  const note = (msg: string) => setLog((l) => [`${new Date().toLocaleTimeString('de-DE')} · ${msg}`, ...l].slice(0, 8));
  const shift = (days: number) => {
    updateSettings({ timeOffsetDays: settings.timeOffsetDays + days });
    note(days > 0 ? `${days} Tag(e) vorgespult` : `${-days} Tag(e) zurück`);
  };

  const simulateStreak = (days: number) => {
    const today = dayKey(now());
    const inputs: PracticeEventInput[] = [];
    for (let d = days; d >= 1; d--) {
      const key = addDays(today, -d);
      inputs.push({ type: 'practice', instrument, seconds: 6 * 60, source: 'timer', at: new Date(`${key}T18:00:00`).toISOString() });
    }
    addEvents(inputs);
    note(`${days} Tage Übezeit (je 6 Min) vor heute eingetragen`);
  };

  return (
    <div className="page">
      <div className="row gap-12">
        <button className="icon-btn" aria-label="Zurück" onClick={() => navigate(-1)}>
          <Icon name="chevronLeft" />
        </button>
        <div className="stack">
          <span className="eyebrow">Test-Modus</span>
          <h1>Entwicklerpanel</h1>
        </div>
      </div>

      <section className="card stack gap-12">
        <h3>Zeitreise</h3>
        <p className="muted small">
          Simuliertes Datum: <strong>{now().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</strong>
          {settings.timeOffsetDays !== 0 && ` (${settings.timeOffsetDays > 0 ? '+' : ''}${settings.timeOffsetDays} Tage)`}
        </p>
        <div className="row gap-8 wrap">
          <button className="btn btn--sm" onClick={() => shift(-1)}>
            −1 Tag
          </button>
          <button className="btn btn--sm btn--primary" onClick={() => shift(1)}>
            +1 Tag
          </button>
          <button className="btn btn--sm" onClick={() => shift(3)}>
            +3 Tage
          </button>
          <button className="btn btn--sm" onClick={() => shift(7)}>
            +7 Tage
          </button>
          <button className="btn btn--sm btn--ghost" onClick={() => updateSettings({ timeOffsetDays: 0 })}>
            Heute
          </button>
        </div>
      </section>

      <section className="card stack gap-12">
        <h3>XP & Streak ({instrumentLabels[instrument]})</h3>
        <p className="muted small">
          Level {p.level.level} · {p.xp} XP · Streak {progress.streak.current} · Freezes {progress.streak.freezes} · heute{' '}
          {Math.round(progress.streak.todayMinutes)} Min
        </p>
        <div className="row gap-8 wrap">
          {[50, 250, 1000].map((amount) => (
            <button
              key={amount}
              className="btn btn--sm"
              onClick={() => {
                addEvents([{ type: 'xp_grant', instrument, amount, reason: 'dev' }]);
                note(`+${amount} XP`);
              }}
            >
              +{amount} XP
            </button>
          ))}
        </div>
        <div className="row gap-8 wrap">
          <button
            className="btn btn--sm"
            onClick={() => {
              addEvents([{ type: 'practice', instrument, seconds: 5 * 60, source: 'timer' }]);
              note('5 Minuten heute eingetragen');
            }}
          >
            +5 Min heute
          </button>
          {[3, 7, 14, 30].map((d) => (
            <button key={d} className="btn btn--sm" onClick={() => simulateStreak(d)}>
              Streak {d} Tage
            </button>
          ))}
        </div>
      </section>

      <section className="card stack gap-12">
        <h3>Lernpfad</h3>
        <div className="row gap-8 wrap">
          <button
            className="btn btn--sm"
            disabled={!p.nextUnitId}
            onClick={() => {
              if (!p.nextUnitId) return;
              addEvents([{ type: 'unit_complete', instrument, unitId: p.nextUnitId }]);
              note(`Einheit ${p.nextUnitId} abgeschlossen`);
            }}
          >
            Nächste Einheit abschließen
          </button>
          <button
            className="btn btn--sm"
            onClick={() => {
              addEvents([{ type: 'chords_known', instrument, chords: chordsInPathOrder(instrument) }]);
              note('Alle Akkorde des Pfads als gelernt markiert');
            }}
          >
            Alle Akkorde lernen
          </button>
        </div>
      </section>

      <section className="card stack gap-12">
        <h3>Daten</h3>
        <p className="muted small">{events.length} Ereignisse gespeichert.</p>
        <div className="row gap-8 wrap">
          <button
            className="btn btn--sm"
            onClick={() => {
              replaceData({ ...useApp.getState().data, profile: null });
              navigate('/onboarding');
            }}
          >
            Onboarding neu starten
          </button>
          <button
            className="btn btn--sm btn--danger"
            onClick={async () => {
              await resetAll();
              navigate('/onboarding');
            }}
          >
            Alles zurücksetzen
          </button>
          <button className="btn btn--sm btn--ghost" onClick={() => updateSettings({ devMode: false })}>
            Test-Modus ausblenden
          </button>
        </div>
      </section>

      {log.length > 0 && (
        <section className="card card--tint stack gap-4">
          {log.map((l, i) => (
            <span key={i} className="tiny muted">
              {l}
            </span>
          ))}
        </section>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { unlockAudio } from '../../audio/context';
import { instrumentLabels, paths, unitsById, type UnitRef } from '../../content';
import { displayChord } from '../../domain/music';
import { unitsBeforeSection } from '../../domain/placement';
import { unitState, unlockedSongIds } from '../../domain/unlocks';
import { useApp, useProfile, useProgress, useSettings } from '../../state/store';
import { ChordDiagram } from '../../ui/ChordDiagram';
import { Icon } from '../../ui/Icon';
import { ProgressBar, Sheet } from '../../ui/kit';
import { Mascot } from '../../ui/Mascot';
import { InstrumentSwitcher } from '../today/InstrumentSwitcher';

const OFFSETS = [0, 62, 92, 62, 0, -62, -92, -62];

export function PathScreen() {
  const navigate = useNavigate();
  const profile = useProfile()!;
  const progress = useProgress();
  const { notation } = useSettings();
  const addEvents = useApp((s) => s.addEvents);
  const instrument = profile.activeInstrument;
  const p = progress.instruments[instrument];
  const [selected, setSelected] = useState<UnitRef | null>(null);
  const [skipSection, setSkipSection] = useState<string | null>(null);
  const currentRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center' });
  }, [instrument]);

  const selState = selected ? unitState(selected.unit.id, p.completed) : 'locked';
  const selUnlocks = selected
    ? unlockedSongIds(instrument, new Set([...p.learned, ...selected.unit.teaches])).size - p.unlocked.size
    : 0;

  let counter = 0;
  return (
    <div className="page">
      <header className="page-header">
        <div className="stack gap-4">
          <span className="eyebrow">Lernpfad · {instrumentLabels[instrument]}</span>
          <h1>Level {p.level.level}</h1>
        </div>
        <InstrumentSwitcher />
      </header>
      <div className="stack gap-8">
        <ProgressBar value={p.level.ratio} variant="xp" />
        <span className="small muted">
          {p.level.current} / {p.level.needed} XP bis Level {p.level.level + 1}
        </span>
      </div>

      {paths[instrument].sections.map((section) => {
        const done = section.units.filter((u) => p.completed.has(u.id)).length;
        const started = done > 0 || section.units.some((u) => unitState(u.id, p.completed) === 'current');
        return (
          <section key={section.id} className="path-section">
            <div className="path-section__head">
              <div className="grow stack gap-4">
                <h3>{section.title}</h3>
                <span className="small muted">{section.description}</span>
                <span className="tiny faint" style={{ fontWeight: 700 }}>
                  {done} von {section.units.length} Einheiten
                </span>
              </div>
              {!started && (
                <button className="btn btn--soft btn--sm" onClick={() => setSkipSection(section.id)}>
                  <Icon name="skip" size={16} /> Springen
                </button>
              )}
              {done === section.units.length && (
                <span className="badge badge--mint">
                  <Icon name="check" size={13} stroke={3} /> fertig
                </span>
              )}
            </div>
            <div className="path-nodes">
              {section.units.map((unit) => {
                const state = unitState(unit.id, p.completed);
                const offset = OFFSETS[counter++ % OFFSETS.length];
                const ref = unitsById.get(unit.id)!;
                return (
                  <div key={unit.id} style={{ transform: `translateX(${offset}px)`, position: 'relative' }}>
                    {state === 'current' && <span className="path-node__start">Start</span>}
                    <button
                      ref={state === 'current' ? currentRef : undefined}
                      className={`path-node path-node--${state}`}
                      onClick={() => setSelected(ref)}
                      aria-label={`${unit.title}${state === 'done' ? ', erledigt' : state === 'locked' ? ', gesperrt' : ''}`}
                    >
                      <Icon
                        name={state === 'done' ? 'check' : state === 'locked' ? 'lock' : unit.teaches.length ? 'sparkle' : 'music'}
                        size={state === 'current' ? 34 : 28}
                        stroke={state === 'done' ? 3.2 : 2.4}
                      />
                    </button>
                    <span
                      className="path-node__label"
                      style={offset >= 0 ? { right: 'calc(100% + 14px)', textAlign: 'right' } : { left: 'calc(100% + 14px)' }}
                    >
                      {unit.title}
                    </span>
                    {state === 'current' && Math.abs(offset) <= 62 && (
                      <div style={{ position: 'absolute', top: 10, [offset >= 0 ? 'left' : 'right']: 'calc(100% + 10px)' }}>
                        <Mascot mood="happy" size={52} wiggle />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <div className="card card--tint center stack gap-8" style={{ alignItems: 'center' }}>
        <Mascot mood="think" size={70} />
        <strong>Bald geht’s weiter</strong>
        <span className="small muted">Neue Abschnitte mit mehr Akkorden und Techniken kommen mit den nächsten Updates.</span>
      </div>

      <Sheet open={!!selected} onClose={() => setSelected(null)} label="Einheit">
        {selected && (
          <div className="stack gap-16">
            <div className="stack gap-4">
              <span className="eyebrow">
                {selected.section.title} · {selected.unit.minutes} Min
              </span>
              <h2>{selected.unit.title}</h2>
              <p className="muted">{selected.unit.description}</p>
            </div>
            {selected.unit.teaches.length > 0 && (
              <div className="row gap-16 wrap" style={{ justifyContent: 'center' }}>
                {selected.unit.teaches.map((c) => (
                  <ChordDiagram key={c} chord={c} instrument={instrument} size="sm" />
                ))}
              </div>
            )}
            {selUnlocks > 0 && selState !== 'done' && (
              <span className="badge badge--accent" style={{ alignSelf: 'center' }}>
                <Icon name="sparkle" size={13} /> Schaltet {selUnlocks} {selUnlocks === 1 ? 'Song' : 'Songs'} frei
              </span>
            )}
            {selState === 'locked' ? (
              <>
                <div className="notice">
                  <Icon name="lock" size={20} />
                  <span>Noch gesperrt. Mach erst die Einheiten davor – oder spring zum Abschnitt, wenn du das schon kannst.</span>
                </div>
                <button
                  className="btn btn--block"
                  onClick={async () => {
                    await unlockAudio();
                    navigate(`/einheit/${selected.unit.id}`);
                  }}
                >
                  Trotzdem reinschauen
                </button>
              </>
            ) : (
              <button
                className="btn btn--primary btn--lg btn--block"
                onClick={async () => {
                  await unlockAudio();
                  navigate(`/einheit/${selected.unit.id}`);
                }}
              >
                <Icon name="play" /> {selState === 'done' ? 'Wiederholen' : 'Starten'}
              </button>
            )}
            {selected.unit.teaches.length > 0 && (
              <p className="tiny faint center">Lernt: {selected.unit.teaches.map((c) => displayChord(c, notation)).join(', ')}</p>
            )}
          </div>
        )}
      </Sheet>

      <Sheet open={!!skipSection} onClose={() => setSkipSection(null)} label="Abschnitt überspringen">
        {skipSection && (
          <div className="stack gap-16">
            <h2>Hierher springen?</h2>
            <p className="muted">
              Alle Einheiten davor werden als übersprungen markiert und ihre Akkorde zählen als gelernt. Du kannst sie jederzeit trotzdem spielen.
            </p>
            <button
              className="btn btn--primary btn--block"
              onClick={() => {
                const ids = unitsBeforeSection(instrument, skipSection).filter((id) => !p.completed.has(id));
                addEvents(ids.map((unitId) => ({ type: 'unit_complete' as const, instrument, unitId, skipped: true })));
                setSkipSection(null);
              }}
            >
              Ja, ich kann das schon
            </button>
            <button className="btn btn--ghost btn--block" onClick={() => setSkipSection(null)}>
              Abbrechen
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

import { useState } from 'react';
import { instrumentLabels } from '../../content';
import { useApp, useProfile, useProgress } from '../../state/store';
import { Icon, instrumentIcon } from '../../ui/Icon';
import { Sheet } from '../../ui/kit';

export function InstrumentSwitcher() {
  const profile = useProfile();
  const progress = useProgress();
  const updateProfile = useApp((s) => s.updateProfile);
  const [open, setOpen] = useState(false);
  if (!profile) return null;
  const active = profile.activeInstrument;
  const multiple = profile.instruments.length > 1;
  return (
    <>
      <button
        className="chip"
        style={{ minHeight: 44, background: 'var(--surface)', border: '2px solid var(--line)', color: 'var(--ink)' }}
        onClick={() => multiple && setOpen(true)}
        aria-label={`Instrument: ${instrumentLabels[active]}`}
      >
        <Icon name={instrumentIcon[active]} size={20} style={{ color: 'var(--accent)' }} />
        <span>Lvl {progress.instruments[active].level.level}</span>
        {multiple && <Icon name="chevronRight" size={16} style={{ transform: 'rotate(90deg)' }} />}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label="Instrument wechseln">
        <div className="stack gap-12">
          <h2>Was spielst du heute?</h2>
          {profile.instruments.map((i) => (
            <button
              key={i}
              className="choice"
              aria-pressed={i === active}
              onClick={() => {
                updateProfile({ activeInstrument: i });
                setOpen(false);
              }}
            >
              <span className="choice__icon">
                <Icon name={instrumentIcon[i]} size={26} />
              </span>
              <span className="stack grow">
                <span className="choice__title">{instrumentLabels[i]}</span>
                <span className="choice__sub">
                  Level {progress.instruments[i].level.level} · {progress.instruments[i].unlocked.size} Songs spielbar
                </span>
              </span>
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}

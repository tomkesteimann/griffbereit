import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME, APP_VERSION, MASCOT_NAME } from '../../config/app';
import { INSTRUMENTS, instrumentLabels } from '../../content';
import type { Experience, Genre, Goal, InstrumentId } from '../../content/types';
import { exportBackup, readBackup } from '../../data/backup';
import { unitsToSkip } from '../../domain/placement';
import { useApp, useProfile, useProgress, useSettings } from '../../state/store';
import { Icon, instrumentIcon, type IconName } from '../../ui/Icon';
import { Sheet, Toggle } from '../../ui/kit';
import { Mascot } from '../../ui/Mascot';
import {
  ArtistsPicker,
  EXPERIENCE,
  ExperiencePicker,
  GenresPicker,
  GOALS,
  GoalsPicker,
  KnownChordsPicker,
  MinutesPicker,
  WeeklyGoalPicker,
} from '../onboarding/pickers';
import { Calibration, PrivacyNote } from '../practice/Calibration';

type EditKey = 'goals' | 'genres' | 'artists' | 'minutes' | 'weekly' | 'mic' | 'add' | 'reset' | 'name' | null;

function Row({ icon, title, value, onClick, right }: { icon: IconName; title: string; value?: string; onClick?: () => void; right?: ReactNode }) {
  const content = (
    <>
      <span className="choice__icon" style={{ width: 40, height: 40 }}>
        <Icon name={icon} size={22} />
      </span>
      <span className="grow stack">
        <strong>{title}</strong>
        {value && <span className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</span>}
      </span>
      {right ?? (onClick && <Icon name="chevronRight" style={{ color: 'var(--ink-3)' }} />)}
    </>
  );
  return onClick ? (
    <button className="list-row" onClick={onClick}>
      {content}
    </button>
  ) : (
    <div className="list-row">{content}</div>
  );
}

export function ProfileScreen() {
  const profile = useProfile()!;
  const settings = useSettings();
  const progress = useProgress();
  const { updateProfile, updateSettings, replaceData, resetAll, addEvents } = useApp.getState();
  const data = useApp((s) => s.data);
  const [edit, setEdit] = useState<EditKey>(null);
  const [draft, setDraft] = useState<unknown>(null);
  const [taps, setTaps] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const open = (key: EditKey, value?: unknown) => {
    setDraft(value);
    setEdit(key);
  };
  const close = () => setEdit(null);

  const since = new Date(profile.createdAt).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });

  return (
    <div className="page">
      <header className="row gap-16">
        <Mascot mood="happy" size={76} />
        <div className="stack gap-4 grow">
          <button className="row gap-8" style={{ textAlign: 'left' }} onClick={() => open('name', profile.name ?? '')}>
            <h1>{profile.name || 'Dein Profil'}</h1>
            <Icon name="edit" size={18} style={{ color: 'var(--ink-3)' }} />
          </button>
          <span className="muted small">Dabei seit {since}</span>
        </div>
      </header>

      <section className="card stack gap-4">
        <div className="section-title" style={{ marginBottom: 4 }}>
          <h3>Instrumente</h3>
        </div>
        {profile.instruments.map((i) => (
          <Row
            key={i}
            icon={instrumentIcon[i]}
            title={instrumentLabels[i]}
            value={`Level ${progress.instruments[i].level.level} · ${EXPERIENCE.find((e) => e.id === profile.experience[i])?.title ?? ''}`}
            onClick={() => updateProfile({ activeInstrument: i })}
            right={
              i === profile.activeInstrument ? (
                <span className="badge badge--accent">aktiv</span>
              ) : (
                <span className="tiny faint">wählen</span>
              )
            }
          />
        ))}
        {profile.instruments.length < INSTRUMENTS.length && (
          <button className="btn btn--soft btn--block" style={{ marginTop: 8 }} onClick={() => open('add', { step: 0 })}>
            <Icon name="plus" size={20} /> Instrument hinzufügen
          </button>
        )}
      </section>

      <section className="card stack">
        <h3 style={{ marginBottom: 4 }}>Vorlieben</h3>
        <Row icon="target" title="Ziele" value={profile.goals.map((g) => GOALS.find((x) => x.id === g)?.title).join(', ') || '–'} onClick={() => open('goals', profile.goals)} />
        <Row icon="music" title="Genres" value={profile.genres.join(', ') || '–'} onClick={() => open('genres', profile.genres)} />
        <Row icon="heart" title="Künstler*innen" value={profile.artists.join(', ') || 'Keine ausgewählt'} onClick={() => open('artists', profile.artists)} />
        <Row icon="clock" title="Zeit pro Tag" value={`${profile.minutesPerDay === 20 ? '20+' : profile.minutesPerDay} Minuten`} onClick={() => open('minutes', profile.minutesPerDay)} />
        <Row icon="calendar" title="Wochenziel" value={`${profile.weeklyGoalDays} Tage pro Woche`} onClick={() => open('weekly', profile.weeklyGoalDays)} />
      </section>

      <section className="card stack">
        <h3 style={{ marginBottom: 4 }}>Mikrofon</h3>
        <Row
          icon="mic"
          title="Spielminuten per Mikrofon"
          value={settings.micEnabled ? (settings.micThresholdDb !== null ? 'Kalibriert' : 'Noch nicht kalibriert') : 'Aus – es läuft ein Timer (Selbstauskunft)'}
          right={
            <Toggle
              label="Mikrofon"
              checked={settings.micEnabled}
              onChange={(v) => {
                if (v && settings.micThresholdDb === null) open('mic');
                else updateSettings({ micEnabled: v });
              }}
            />
          }
        />
        <Row icon="sliders" title="Neu kalibrieren" value="Stille und Spielen erneut messen" onClick={() => open('mic')} />
        <div style={{ marginTop: 8 }}>
          <PrivacyNote />
        </div>
      </section>

      <section className="card stack">
        <h3 style={{ marginBottom: 4 }}>Darstellung</h3>
        <Row
          icon="music"
          title="Deutsche Akkordnamen"
          value={settings.notation === 'de' ? 'H, Hm, B (= Bb)' : 'B, Bm, Bb – wie auf Tab-Seiten'}
          right={<Toggle label="Deutsche Akkordnamen" checked={settings.notation === 'de'} onChange={(v) => updateSettings({ notation: v ? 'de' : 'intl' })} />}
        />
        <Row icon="volume" title="Erfolgsklänge" right={<Toggle label="Erfolgsklänge" checked={settings.sounds} onChange={(v) => updateSettings({ sounds: v })} />} />
      </section>

      <section className="card stack">
        <h3 style={{ marginBottom: 4 }}>Deine Daten</h3>
        <p className="small muted" style={{ marginBottom: 6 }}>
          Alles liegt nur auf diesem Gerät. Ein Backup hilft beim Gerätewechsel – und falls der Browser mal aufräumt.
        </p>
        <Row icon="download" title="Backup exportieren" value="Als JSON-Datei speichern" onClick={() => exportBackup(data)} />
        <Row icon="upload" title="Backup importieren" value="Ersetzt die aktuellen Daten" onClick={() => fileRef.current?.click()} />
        <Row icon="trash" title="Alles löschen" value="Fortschritt und Einstellungen" onClick={() => open('reset')} />
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              replaceData(await readBackup(f));
              setMessage('Backup importiert.');
            } catch (err) {
              setMessage((err as Error).message);
            }
          }}
        />
        {message && <p className="small" style={{ color: 'var(--accent)', marginTop: 8 }}>{message}</p>}
      </section>

      <section className="stack gap-8 center" style={{ alignItems: 'center' }}>
        <button
          className="tiny faint"
          onClick={() => {
            const n = taps + 1;
            setTaps(n);
            if (n >= 5 && !settings.devMode) {
              updateSettings({ devMode: true });
              setMessage('Entwicklermodus aktiviert.');
            }
          }}
        >
          {APP_NAME} {APP_VERSION} · mit {MASCOT_NAME}
        </button>
        {settings.devMode && (
          <Link to="/profil/dev" className="btn btn--sm">
            <Icon name="code" size={18} /> Entwicklerpanel
          </Link>
        )}
      </section>

      {/* ---------- Bearbeiten ---------- */}
      <Sheet open={edit === 'name'} onClose={close} label="Name">
        <form
          className="stack gap-16"
          onSubmit={(e) => {
            e.preventDefault();
            updateProfile({ name: String(draft ?? '').trim() || undefined });
            close();
          }}
        >
          <h2>Wie soll ich dich nennen?</h2>
          <input className="text-input" autoFocus value={String(draft ?? '')} onChange={(e) => setDraft(e.target.value)} placeholder="Vorname oder Spitzname" />
          <button className="btn btn--primary btn--block" type="submit">
            Speichern
          </button>
        </form>
      </Sheet>

      <EditSheet open={edit === 'goals'} title="Deine Ziele" onClose={close} onSave={() => updateProfile({ goals: draft as Goal[] })}>
        <GoalsPicker value={(draft as Goal[]) ?? []} onChange={setDraft} />
      </EditSheet>
      <EditSheet open={edit === 'genres'} title="Lieblingsgenres" onClose={close} onSave={() => updateProfile({ genres: draft as Genre[] })}>
        <GenresPicker value={(draft as Genre[]) ?? []} onChange={setDraft} />
      </EditSheet>
      <EditSheet open={edit === 'artists'} title="Künstler*innen" onClose={close} onSave={() => updateProfile({ artists: draft as string[] })}>
        <ArtistsPicker value={(draft as string[]) ?? []} onChange={setDraft} />
      </EditSheet>
      <EditSheet open={edit === 'minutes'} title="Zeit pro Tag" onClose={close} onSave={() => updateProfile({ minutesPerDay: draft as 5 | 10 | 15 | 20 })}>
        <MinutesPicker value={draft as number} onChange={setDraft} />
      </EditSheet>
      <EditSheet open={edit === 'weekly'} title="Wochenziel" onClose={close} onSave={() => updateProfile({ weeklyGoalDays: draft as number })}>
        <WeeklyGoalPicker value={draft as number} onChange={setDraft} />
      </EditSheet>

      <Sheet open={edit === 'mic'} onClose={close} label="Mikrofon kalibrieren">
        <div className="stack gap-16">
          <h2>Mikrofon kalibrieren</h2>
          {edit === 'mic' && (
            <Calibration
              skipLabel="Abbrechen"
              onDone={(t) => {
                updateSettings({ micEnabled: true, micThresholdDb: t });
                close();
              }}
              onSkip={close}
            />
          )}
        </div>
      </Sheet>

      <AddInstrumentSheet
        open={edit === 'add'}
        onClose={close}
        existing={profile.instruments}
        onAdd={(instrument, experience, known) => {
          updateProfile({
            instruments: [...profile.instruments, instrument],
            experience: { ...profile.experience, [instrument]: experience },
            activeInstrument: instrument,
          });
          const evts = [];
          if (known.length) evts.push({ type: 'chords_known' as const, instrument, chords: known });
          for (const unitId of unitsToSkip(instrument, new Set(known), experience)) {
            evts.push({ type: 'unit_complete' as const, instrument, unitId, skipped: true });
          }
          if (evts.length) addEvents(evts);
          close();
        }}
      />

      <Sheet open={edit === 'reset'} onClose={close} label="Alles löschen">
        <div className="stack gap-16">
          <h2>Wirklich alles löschen?</h2>
          <p className="muted">
            Fortschritt, Streak, Songbuch-Notizen und Einstellungen werden von diesem Gerät entfernt. Das lässt sich nicht rückgängig machen –
            außer mit einem Backup.
          </p>
          <button
            className="btn btn--danger btn--block"
            onClick={async () => {
              await resetAll();
            }}
          >
            Ja, alles löschen
          </button>
          <button className="btn btn--ghost btn--block" onClick={close}>
            Abbrechen
          </button>
        </div>
      </Sheet>
    </div>
  );
}

function EditSheet({
  open,
  title,
  onClose,
  onSave,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onSave: () => void;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onClose={onClose} label={title}>
      <div className="stack gap-16">
        <h2>{title}</h2>
        {children}
        <button
          className="btn btn--primary btn--block"
          onClick={() => {
            onSave();
            onClose();
          }}
        >
          Speichern
        </button>
      </div>
    </Sheet>
  );
}

function AddInstrumentSheet({
  open,
  onClose,
  existing,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  existing: InstrumentId[];
  onAdd: (i: InstrumentId, e: Experience, known: string[]) => void;
}) {
  const [instrument, setInstrument] = useState<InstrumentId | null>(null);
  const [experience, setExperience] = useState<Experience | undefined>();
  const [known, setKnown] = useState<string[]>([]);
  const options = INSTRUMENTS.filter((i) => !existing.includes(i));
  const reset = () => {
    setInstrument(null);
    setExperience(undefined);
    setKnown([]);
  };
  return (
    <Sheet
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      label="Instrument hinzufügen"
    >
      <div className="stack gap-16">
        <h2>Instrument hinzufügen</h2>
        <div className="choice-grid">
          {options.map((i) => (
            <button key={i} className="choice" aria-pressed={instrument === i} onClick={() => setInstrument(i)}>
              <span className="choice__icon">
                <Icon name={instrumentIcon[i]} size={26} />
              </span>
              <span className="choice__title grow">{instrumentLabels[i]}</span>
            </button>
          ))}
        </div>
        {instrument && (
          <>
            <h3>Erfahrung</h3>
            <ExperiencePicker value={experience} onChange={setExperience} />
          </>
        )}
        {instrument && experience && experience !== 'anfaenger' && (
          <>
            <h3>Welche Akkorde kannst du schon?</h3>
            <KnownChordsPicker instrument={instrument} value={known} onChange={setKnown} />
          </>
        )}
        <button
          className="btn btn--primary btn--block"
          disabled={!instrument || !experience}
          onClick={() => {
            if (instrument && experience) onAdd(instrument, experience, known);
            reset();
          }}
        >
          Hinzufügen
        </button>
      </div>
    </Sheet>
  );
}

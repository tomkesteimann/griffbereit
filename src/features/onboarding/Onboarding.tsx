import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_NAME, APP_TAGLINE, MASCOT_NAME } from '../../config/app';
import { instrumentLabels } from '../../content';
import type { Experience, Genre, Goal, InstrumentId } from '../../content/types';
import { nowIso } from '../../domain/clock';
import type { PracticeEventInput, Profile } from '../../domain/events';
import { unitsToSkip } from '../../domain/placement';
import { unlockedSongIds } from '../../domain/unlocks';
import { uid, useApp } from '../../state/store';
import { Icon } from '../../ui/Icon';
import { Confetti, ProgressBar } from '../../ui/kit';
import { Mascot } from '../../ui/Mascot';
import { Calibration } from '../practice/Calibration';
import {
  ArtistsPicker,
  ExperiencePicker,
  GenresPicker,
  GoalsPicker,
  InstrumentPicker,
  KnownChordsPicker,
  MinutesPicker,
  WeeklyGoalPicker,
} from './pickers';

type Step =
  | { id: 'welcome' }
  | { id: 'instruments' }
  | { id: 'experience'; instrument: InstrumentId }
  | { id: 'known'; instrument: InstrumentId }
  | { id: 'goals' }
  | { id: 'genres' }
  | { id: 'artists' }
  | { id: 'minutes' }
  | { id: 'weekly' }
  | { id: 'mic' }
  | { id: 'done' };

export function Onboarding() {
  const navigate = useNavigate();
  const { setProfile, addEvents, updateSettings } = useApp.getState();
  const [index, setIndex] = useState(0);
  const [instruments, setInstruments] = useState<InstrumentId[]>([]);
  const [experience, setExperience] = useState<Partial<Record<InstrumentId, Experience>>>({});
  const [known, setKnown] = useState<Partial<Record<InstrumentId, string[]>>>({});
  const [goals, setGoals] = useState<Goal[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [artists, setArtists] = useState<string[]>([]);
  const [minutes, setMinutes] = useState<5 | 10 | 15 | 20>(10);
  const [weekly, setWeekly] = useState(4);
  const [unlockedCount, setUnlockedCount] = useState(0);

  const steps = useMemo<Step[]>(() => {
    const s: Step[] = [{ id: 'welcome' }, { id: 'instruments' }];
    for (const i of instruments) {
      s.push({ id: 'experience', instrument: i });
      if (experience[i] && experience[i] !== 'anfaenger') s.push({ id: 'known', instrument: i });
    }
    s.push({ id: 'goals' }, { id: 'genres' }, { id: 'artists' }, { id: 'minutes' }, { id: 'weekly' }, { id: 'mic' }, { id: 'done' });
    return s;
  }, [instruments, experience]);

  const step = steps[Math.min(index, steps.length - 1)];
  const next = () => setIndex((i) => Math.min(i + 1, steps.length - 1));
  const back = () => setIndex((i) => Math.max(0, i - 1));

  function finish(mic: { enabled: boolean; threshold: number | null }) {
    const profile: Profile = {
      id: uid(),
      createdAt: nowIso(),
      instruments,
      activeInstrument: instruments[0],
      experience,
      goals,
      genres,
      artists,
      minutesPerDay: minutes,
      weeklyGoalDays: weekly,
    };
    const events: PracticeEventInput[] = [];
    let total = 0;
    for (const i of instruments) {
      const chords = known[i] ?? [];
      if (chords.length) events.push({ type: 'chords_known', instrument: i, chords });
      for (const unitId of unitsToSkip(i, new Set(chords), experience[i] ?? 'anfaenger')) {
        events.push({ type: 'unit_complete', instrument: i, unitId, skipped: true });
      }
      total = Math.max(total, unlockedSongIds(i, new Set(chords)).size);
    }
    updateSettings({ micEnabled: mic.enabled, micThresholdDb: mic.threshold });
    if (events.length) addEvents(events);
    setUnlockedCount(total);
    setProfile(profile);
    next();
  }

  const canContinue =
    step.id === 'instruments'
      ? instruments.length > 0
      : step.id === 'experience'
        ? !!experience[step.instrument]
        : step.id === 'genres'
          ? genres.length > 0
          : step.id === 'goals'
            ? goals.length > 0
            : true;

  const progress = index / (steps.length - 1);

  if (step.id === 'welcome') {
    return (
      <div className="onboarding" style={{ justifyContent: 'center' }}>
        <div className="onboarding__body" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          <div className="pop-in">
            <Mascot mood="cheer" size={150} wiggle />
          </div>
          <div className="stack gap-12">
            <span className="eyebrow">Hallo, ich bin {MASCOT_NAME}!</span>
            <h1 style={{ fontSize: 40 }}>{APP_NAME}</h1>
            <p className="muted" style={{ fontSize: 18, maxWidth: 360 }}>
              {APP_TAGLINE}
            </p>
          </div>
        </div>
        <div className="onboarding__footer stack gap-8">
          <button className="btn btn--primary btn--lg btn--block" onClick={next}>
            Los geht’s
          </button>
          <p className="tiny faint center">Dauert etwa zwei Minuten. Alles lässt sich später ändern.</p>
        </div>
      </div>
    );
  }

  if (step.id === 'done') {
    return (
      <div className="onboarding" style={{ justifyContent: 'center' }}>
        <Confetti />
        <div className="onboarding__body" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          <div className="pop-in">
            <Mascot mood="cheer" size={140} />
          </div>
          <h1>Alles bereit!</h1>
          <p className="muted" style={{ fontSize: 18, maxWidth: 380 }}>
            {unlockedCount > 0
              ? `Mit deinen Akkorden kannst du schon ${unlockedCount} Songs spielen. Jede neue Einheit schaltet weitere frei.`
              : 'Deine erste Einheit dauert nur ein paar Minuten. Schon nach wenigen Akkorden warten echte Songs auf dich.'}
          </p>
        </div>
        <div className="onboarding__footer">
          <button className="btn btn--primary btn--lg btn--block" onClick={() => navigate('/', { replace: true })}>
            Zur ersten Session
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="onboarding">
      <div className="onboarding__top">
        <button className="icon-btn icon-btn--plain" onClick={back} aria-label="Zurück">
          <Icon name="chevronLeft" />
        </button>
        <div className="grow">
          <ProgressBar value={progress} />
        </div>
      </div>

      <div className="onboarding__body" key={`${step.id}-${'instrument' in step ? step.instrument : ''}`}>
        <StepHeader step={step} />
        {step.id === 'instruments' && <InstrumentPicker value={instruments} onChange={setInstruments} />}
        {step.id === 'experience' && (
          <ExperiencePicker value={experience[step.instrument]} onChange={(v) => setExperience({ ...experience, [step.instrument]: v })} />
        )}
        {step.id === 'known' && (
          <KnownChordsPicker
            instrument={step.instrument}
            value={known[step.instrument] ?? []}
            onChange={(v) => setKnown({ ...known, [step.instrument]: v })}
          />
        )}
        {step.id === 'goals' && <GoalsPicker value={goals} onChange={setGoals} />}
        {step.id === 'genres' && <GenresPicker value={genres} onChange={setGenres} />}
        {step.id === 'artists' && <ArtistsPicker value={artists} onChange={setArtists} />}
        {step.id === 'minutes' && <MinutesPicker value={minutes} onChange={setMinutes} />}
        {step.id === 'weekly' && <WeeklyGoalPicker value={weekly} onChange={setWeekly} />}
        {step.id === 'mic' && (
          <Calibration
            onDone={(threshold) => finish({ enabled: true, threshold })}
            onSkip={() => finish({ enabled: false, threshold: null })}
          />
        )}
      </div>

      {step.id !== 'mic' && (
        <div className="onboarding__footer">
          <button className="btn btn--primary btn--lg btn--block" disabled={!canContinue} onClick={next}>
            {step.id === 'artists' && artists.length === 0 ? 'Überspringen' : 'Weiter'}
          </button>
        </div>
      )}
    </div>
  );
}

function StepHeader({ step }: { step: Step }) {
  const text: Record<string, [string, string?]> = {
    instruments: ['Was möchtest du spielen?', 'Du kannst auch mehrere wählen – jedes bekommt seinen eigenen Lernpfad.'],
    goals: ['Was ist dir wichtig?', 'Mehrfachauswahl. Danach richten sich deine Song-Vorschläge.'],
    genres: ['Welche Musik magst du?', 'Wähl so viele du willst.'],
    artists: ['Lieblingskünstler*innen?', 'Optional. Deren Songs schlage ich dir zuerst vor.'],
    minutes: ['Wie viel Zeit hast du am Tag?', 'Danach richtet sich die Länge deiner täglichen Session.'],
    weekly: ['An wie vielen Tagen pro Woche?', 'Dein Wochenziel. Kein Druck – du kannst es jederzeit ändern.'],
    mic: ['Spielminuten zählen', 'Mit dem Mikrofon weiß die App, wann du wirklich spielst.'],
  };
  if (step.id === 'experience' || step.id === 'known') {
    const name = instrumentLabels[step.instrument];
    return (
      <div className="stack gap-8">
        <span className="eyebrow">{name}</span>
        <h1>{step.id === 'experience' ? `Wie gut kennst du dich mit ${step.instrument === 'piano' ? 'dem Klavier' : `der ${name}`} aus?` : 'Welche Akkorde kannst du schon?'}</h1>
        {step.id === 'known' && <p className="muted">Wähl alle, die du ohne Nachdenken greifen kannst. Den Rest lernst du im Pfad.</p>}
      </div>
    );
  }
  const [title, sub] = text[step.id] ?? ['', ''];
  return (
    <div className="stack gap-8">
      <h1>{title}</h1>
      {sub && <p className="muted">{sub}</p>}
    </div>
  );
}

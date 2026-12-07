/**
 * Auswahl-Bausteine fürs Onboarding – dieselben Bausteine nutzt das Profil zum Ändern.
 */
import { useState } from 'react';
import { ALL_GENRES, allArtists, chordsInPathOrder, INSTRUMENTS, instrumentLabels } from '../../content';
import type { Experience, Genre, Goal, InstrumentId } from '../../content/types';
import { displayChord } from '../../domain/music';
import { useSettings } from '../../state/store';
import { ChordDiagram } from '../../ui/ChordDiagram';
import { Icon, instrumentIcon, type IconName } from '../../ui/Icon';
import { Choice } from '../../ui/kit';

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

const INSTRUMENT_SUB: Record<InstrumentId, string> = {
  guitar: 'Akustisch oder elektrisch',
  ukulele: 'Klein, fröhlich, schnell gelernt',
  piano: 'Klavier oder Keyboard',
};

export function InstrumentPicker({ value, onChange }: { value: InstrumentId[]; onChange: (v: InstrumentId[]) => void }) {
  return (
    <div className="choice-grid">
      {INSTRUMENTS.map((i) => (
        <Choice
          key={i}
          icon={instrumentIcon[i]}
          title={instrumentLabels[i]}
          sub={INSTRUMENT_SUB[i]}
          selected={value.includes(i)}
          onClick={() => onChange(toggle(value, i))}
        />
      ))}
    </div>
  );
}

export const EXPERIENCE: { id: Experience; title: string; sub: string; icon: IconName }[] = [
  { id: 'anfaenger', title: 'Anfänger*in', sub: 'Ich fange (fast) bei null an', icon: 'sparkle' },
  { id: 'wiedereinsteiger', title: 'Wiedereinsteiger*in', sub: 'Hab früher gespielt, bin eingerostet', icon: 'refresh' },
  { id: 'fortgeschritten', title: 'Fortgeschritten', sub: 'Ich kann schon einige Akkorde', icon: 'bolt' },
];

export function ExperiencePicker({ value, onChange }: { value?: Experience; onChange: (v: Experience) => void }) {
  return (
    <div className="choice-grid">
      {EXPERIENCE.map((e) => (
        <Choice key={e.id} icon={e.icon} title={e.title} sub={e.sub} selected={value === e.id} onClick={() => onChange(e.id)} />
      ))}
    </div>
  );
}

export function KnownChordsPicker({
  instrument,
  value,
  onChange,
}: {
  instrument: InstrumentId;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const { notation } = useSettings();
  const chords = chordsInPathOrder(instrument);
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <div className="stack gap-16">
      <div className="row wrap gap-8">
        {chords.map((c) => (
          <button
            key={c}
            type="button"
            className="chip"
            aria-pressed={value.includes(c)}
            onClick={() => {
              onChange(toggle(value, c));
              setPreview(c);
            }}
            style={{ fontFamily: 'var(--font-display)', fontSize: 16, minWidth: 56, justifyContent: 'center' }}
          >
            {displayChord(c, notation)}
          </button>
        ))}
      </div>
      {preview && (
        <div className="card card--tint row gap-16" style={{ justifyContent: 'center' }}>
          <ChordDiagram chord={preview} instrument={instrument} size="md" />
          <p className="small muted grow">Tipp auf einen Akkord, um den Griff zu sehen. Alles Ausgewählte überspringst du im Lernpfad.</p>
        </div>
      )}
    </div>
  );
}

export const GOALS: { id: Goal; title: string; icon: IconName }[] = [
  { id: 'lieblingssongs', title: 'Lieblingssongs spielen', icon: 'heart' },
  { id: 'lagerfeuer', title: 'Mitsingen & Lagerfeuer', icon: 'campfire' },
  { id: 'zusammen', title: 'Mit anderen spielen', icon: 'users' },
  { id: 'entspannung', title: 'Entspannen & abschalten', icon: 'leaf' },
];

export function GoalsPicker({ value, onChange }: { value: Goal[]; onChange: (v: Goal[]) => void }) {
  return (
    <div className="choice-grid choice-grid--2">
      {GOALS.map((g) => (
        <Choice key={g.id} tall icon={g.icon} title={g.title} selected={value.includes(g.id)} onClick={() => onChange(toggle(value, g.id))} />
      ))}
    </div>
  );
}

export function GenresPicker({ value, onChange }: { value: Genre[]; onChange: (v: Genre[]) => void }) {
  return (
    <div className="row wrap gap-8">
      {ALL_GENRES.map((g) => (
        <button key={g} type="button" className="chip" aria-pressed={value.includes(g)} onClick={() => onChange(toggle(value, g))}>
          {g}
        </button>
      ))}
    </div>
  );
}

export function ArtistsPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState('');
  const custom = value.filter((a) => !allArtists.includes(a));
  const add = () => {
    const t = text.trim();
    if (t && !value.some((v) => v.toLowerCase() === t.toLowerCase())) onChange([...value, t]);
    setText('');
  };
  return (
    <div className="stack gap-16">
      <form
        className="row gap-8"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input className="text-input" placeholder="Eigene*n Künstler*in hinzufügen" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn btn--soft" type="submit" aria-label="Hinzufügen" disabled={!text.trim()}>
          <Icon name="plus" />
        </button>
      </form>
      {custom.length > 0 && (
        <div className="row wrap gap-8">
          {custom.map((a) => (
            <button key={a} type="button" className="chip" aria-pressed onClick={() => onChange(value.filter((x) => x !== a))}>
              {a} <Icon name="close" size={14} />
            </button>
          ))}
        </div>
      )}
      <div className="row wrap gap-8">
        {allArtists.map((a) => (
          <button key={a} type="button" className="chip" aria-pressed={value.includes(a)} onClick={() => onChange(toggle(value, a))}>
            {a}
          </button>
        ))}
      </div>
    </div>
  );
}

const MINUTES: { id: 5 | 10 | 15 | 20; title: string; sub: string }[] = [
  { id: 5, title: '5 Minuten', sub: 'Ein kleiner Happen am Tag' },
  { id: 10, title: '10 Minuten', sub: 'Gemütlich dranbleiben' },
  { id: 15, title: '15 Minuten', sub: 'Ernsthaft dabei' },
  { id: 20, title: '20+ Minuten', sub: 'Ich will’s wissen' },
];

export function MinutesPicker({ value, onChange }: { value: number; onChange: (v: 5 | 10 | 15 | 20) => void }) {
  return (
    <div className="choice-grid">
      {MINUTES.map((m) => (
        <Choice key={m.id} icon="clock" title={m.title} sub={m.sub} selected={value === m.id} onClick={() => onChange(m.id)} />
      ))}
    </div>
  );
}

export function WeeklyGoalPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="stack gap-16">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
        {[1, 2, 3, 4, 5, 6, 7].map((d) => (
          <button
            key={d}
            type="button"
            className="choice"
            aria-pressed={value === d}
            onClick={() => onChange(d)}
            style={{ justifyContent: 'center', padding: 0, minHeight: 60 }}
          >
            <span className="choice__title" style={{ fontSize: 22 }}>
              {d}
            </span>
          </button>
        ))}
      </div>
      <p className="center muted">
        {value <= 2
          ? 'Ein entspannter Start. Lieber regelmäßig als viel.'
          : value <= 4
            ? 'Ein schöner Rhythmus für den Alltag.'
            : value <= 6
              ? 'Ambitioniert – du wirst den Fortschritt hören.'
              : 'Jeden Tag! Streak-Freezes fangen dich auf, wenn mal was dazwischenkommt.'}
      </p>
    </div>
  );
}

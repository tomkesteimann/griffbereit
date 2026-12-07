import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { unlockAudio } from '../../audio/context';
import { patterns, songsById, unitsInOrder } from '../../content';
import { daysBetween } from '../../domain/clock';
import { displayChord } from '../../domain/music';
import { memoryKey } from '../../domain/spacedRepetition';
import { songPlayability } from '../../domain/unlocks';
import { useProfile, useProgress, useSettings, useToday } from '../../state/store';
import { ChordDiagram } from '../../ui/ChordDiagram';
import { Icon } from '../../ui/Icon';
import { SongCover } from '../../ui/kit';
import { ChordSheet } from './ChordSheet';
import { ListenLinks } from './links';
import { songStatus, STATUS_BADGE, STATUS_LABEL } from './status';

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="stack gap-4" style={{ padding: '10px 12px', borderRadius: 14, background: 'var(--surface-2)' }}>
      <span className="tiny faint" style={{ fontWeight: 700 }}>
        {label}
      </span>
      <strong className="display" style={{ fontSize: 17 }}>
        {value}
      </strong>
    </div>
  );
}

export function SongDetail() {
  const { songId = '' } = useParams();
  const navigate = useNavigate();
  const song = songsById.get(songId);
  const profile = useProfile()!;
  const progress = useProgress();
  const today = useToday();
  const { notation } = useSettings();
  const instrument = profile.activeInstrument;
  const learned = progress.instruments[instrument].learned;
  const play = useMemo(() => (song ? songPlayability(song, instrument, learned) : null), [song, instrument, learned]);

  if (!song || !play) {
    return (
      <div className="page">
        <p>Song nicht gefunden.</p>
        <Link to="/songbuch">Zum Songbuch</Link>
      </div>
    );
  }

  const status = songStatus(song, instrument, progress);
  const mem = progress.memory.get(memoryKey(instrument, song.id));
  const pattern = instrument === 'piano' ? patterns.piano[song.pianoPattern] : patterns.strum[song.strum];
  const keyLabel = play.transpose ? song.key : instrument === 'piano' && song.capo ? `wie Gitarre ohne Kapo` : song.key;
  const firstUnitFor = (chord: string) => unitsInOrder[instrument].find((r) => r.unit.teaches.includes(chord));

  const dueIn = mem ? daysBetween(today, mem.dueDay) : null;
  const uniqueSections = song.form.filter((k, i, a) => a.indexOf(k) === i);

  return (
    <div className="page">
      <div className="row between">
        <button className="icon-btn" aria-label="Zurück" onClick={() => navigate(-1)}>
          <Icon name="chevronLeft" />
        </button>
        <span className={`badge ${STATUS_BADGE[status]}`}>{STATUS_LABEL[status]}</span>
      </div>

      <header className="row gap-16">
        <SongCover title={song.title} size={84} />
        <div className="stack gap-4 grow" style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: 27 }}>{song.title}</h1>
          <span className="muted">
            {song.artist} · {song.year}
          </span>
          <div className="row gap-4 wrap" style={{ marginTop: 4 }}>
            {song.genres.map((g) => (
              <span key={g} className="badge badge--muted">
                {g}
              </span>
            ))}
            {song.charts && <span className="badge badge--accent">Charts</span>}
          </div>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        <Info label="Tonart" value={keyLabel} />
        <Info label="Kapo" value={play.capo ? `${play.capo}. Bund` : 'ohne'} />
        <Info label="Tempo" value={`ca. ${song.bpm}`} />
        <Info label="Takt" value={song.timeSignature} />
        <Info label="Schwierigkeit" value={'●'.repeat(song.difficulty) + '○'.repeat(5 - song.difficulty)} />
        <Info label={instrument === 'piano' ? 'Begleitung' : 'Schlagmuster'} value={pattern?.name ?? '–'} />
      </div>

      {song.incomplete ? (
        <div className="notice">
          <Icon name="edit" size={20} />
          <span>{song.note}</span>
        </div>
      ) : play.playable ? (
        <button
          className="btn btn--primary btn--lg btn--block"
          onClick={async () => {
            await unlockAudio();
            navigate(`/spielen/${song.id}`);
          }}
        >
          <Icon name="play" /> Mitspielen
        </button>
      ) : (
        <div className="card card--tint stack gap-12">
          <div className="row gap-8">
            <Icon name="lock" size={20} />
            <strong>Dir fehlen noch {play.missing.length === 1 ? 'ein Akkord' : `${play.missing.length} Akkorde`}</strong>
          </div>
          <div className="row gap-8 wrap">
            {play.missing.map((c) => {
              const u = firstUnitFor(c);
              return (
                <span key={c} className="chip">
                  <strong className="display">{displayChord(c, notation)}</strong>
                  {u && <span className="tiny">· {u.unit.title}</span>}
                </span>
              );
            })}
          </div>
          <Link to="/pfad" className="btn btn--soft btn--block">
            Zum Lernpfad
          </Link>
        </div>
      )}

      {mem && (
        <div className="row gap-8 small muted">
          <Icon name="calendar" size={18} />
          <span>
            Zuletzt: „{mem.lastRating}“ ·{' '}
            {dueIn !== null && dueIn <= 0 ? 'heute wieder dran' : `wieder dran in ${dueIn} ${dueIn === 1 ? 'Tag' : 'Tagen'}`}
          </span>
        </div>
      )}

      <section className="stack gap-12">
        <h3>Original & Tabs</h3>
        <ListenLinks song={song} />
      </section>

      {!song.incomplete && (
        <>
          <section className="stack gap-12">
            <div className="section-title">
              <h3>Akkorde</h3>
              {play.transpose ? <span className="tiny faint">in Originaltonart</span> : null}
            </div>
            <div className="diagram-grid">
              {play.chords.map((c) => (
                <div key={c} className="stack gap-4" style={{ alignItems: 'center' }}>
                  <ChordDiagram chord={play.playAs[c] && !learned.has(c) ? play.playAs[c] : c} instrument={instrument} size="sm" dim={play.missing.includes(c)} showName={false} />
                  <span className="display" style={{ fontWeight: 800 }}>
                    {displayChord(c, notation)}
                  </span>
                  {play.playAs[c] && <span className="tiny" style={{ color: 'var(--accent)', fontWeight: 700 }}>spiel {displayChord(play.playAs[c], notation)}</span>}
                  {play.missing.includes(c) && <span className="tiny faint">noch nicht gelernt</span>}
                </div>
              ))}
            </div>
          </section>

          <section className="stack gap-12">
            <h3>Akkordblatt</h3>
            <p className="small muted">
              Eine Zeile = eine Textzeile. Den Text dazu findest du über „Tabs öffnen“. Tipp unter eine Zeile, um dir eigene Stichworte zu notieren
              – sie bleiben nur auf deinem Gerät.
            </p>
            <ChordSheet song={song} sectionKeys={uniqueSections} transpose={play.transpose} playAs={play.playAs} />
            <p className="tiny faint">Ablauf: {song.form.map((k) => song.sections[k]?.label).join(' → ')}</p>
          </section>
        </>
      )}

      <section className="card card--tint stack gap-8">
        <div className="row gap-8">
          <Icon name="info" size={18} />
          <strong className="small">{song.verified ? 'Akkorde geprüft' : `Akkorde ungeprüft · Sicherheit: ${song.confidence}`}</strong>
        </div>
        {song.note && !song.incomplete && <p className="small muted">{song.note}</p>}
        {song.sources?.length ? (
          <div className="stack gap-4">
            {song.sources.map((s) => (
              <a key={s} className="tiny faint" href={s} target="_blank" rel="noreferrer" style={{ wordBreak: 'break-all' }}>
                {s}
              </a>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}

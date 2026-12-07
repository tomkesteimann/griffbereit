import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { songs } from '../../content';
import type { Song } from '../../content/types';
import { displayChord } from '../../domain/music';
import { preferenceScore } from '../../domain/session';
import { songPlayability } from '../../domain/unlocks';
import { useProfile, useProgress, useSettings } from '../../state/store';
import { Icon } from '../../ui/Icon';
import { SongCover } from '../../ui/kit';
import { InstrumentSwitcher } from '../today/InstrumentSwitcher';
import { songStatus, STATUS_BADGE, STATUS_LABEL, type SongStatus } from './status';

type Filter = 'alle' | 'spielbar' | 'geuebt' | 'sitzt' | 'gesperrt';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'alle', label: 'Alle' },
  { id: 'spielbar', label: 'Spielbar' },
  { id: 'geuebt', label: 'Geübt' },
  { id: 'sitzt', label: 'Sitzt' },
  { id: 'gesperrt', label: 'Gesperrt' },
];

const RANK: Record<SongStatus, number> = { unlocked: 0, practiced: 1, mastered: 2, locked: 3, incomplete: 4 };

export function SongbookScreen() {
  const profile = useProfile()!;
  const progress = useProgress();
  const instrument = profile.activeInstrument;
  const [filter, setFilter] = useState<Filter>('alle');
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    return songs
      .map((song) => ({ song, status: songStatus(song, instrument, progress), score: preferenceScore(song, profile) }))
      .sort((a, b) => RANK[a.status] - RANK[b.status] || b.score - a.score || a.song.title.localeCompare(b.song.title, 'de'));
  }, [instrument, progress, profile]);

  const counts = {
    spielbar: rows.filter((r) => ['unlocked', 'practiced', 'mastered'].includes(r.status)).length,
    geuebt: rows.filter((r) => r.status === 'practiced' || r.status === 'mastered').length,
    sitzt: rows.filter((r) => r.status === 'mastered').length,
  };

  const q = query.trim().toLowerCase();
  const visible = rows.filter(({ song, status }) => {
    if (q && !`${song.title} ${song.artist}`.toLowerCase().includes(q)) return false;
    switch (filter) {
      case 'spielbar':
        return status === 'unlocked' || status === 'practiced' || status === 'mastered';
      case 'geuebt':
        return status === 'practiced' || status === 'mastered';
      case 'sitzt':
        return status === 'mastered';
      case 'gesperrt':
        return status === 'locked' || status === 'incomplete';
      default:
        return true;
    }
  });

  const charts = rows.filter((r) => r.song.charts);

  return (
    <div className="page">
      <header className="page-header">
        <div className="stack gap-4">
          <span className="eyebrow">Songbuch</span>
          <h1>
            {counts.spielbar} von {songs.length} Songs
          </h1>
          <span className="small muted">
            {counts.geuebt} geübt · {counts.sitzt} sitzen
          </span>
        </div>
        <InstrumentSwitcher />
      </header>

      {charts.length > 0 && !q && filter === 'alle' && (
        <section className="stack gap-12">
          <div className="section-title">
            <h3>Neu in den Charts</h3>
            <span className="badge badge--accent">
              <Icon name="bolt" size={12} /> aktuell
            </span>
          </div>
          <div className="h-scroll">
            {charts.map(({ song, status }) => (
              <Link key={song.id} to={`/songbuch/${song.id}`} className={`chart-card${status === 'locked' || status === 'incomplete' ? ' song-card--locked' : ''}`}>
                <SongCover title={song.title} size={48} />
                <div className="stack">
                  <span className="song-title" style={{ fontSize: 15 }}>
                    {song.title}
                  </span>
                  <span className="tiny muted">{song.artist}</span>
                </div>
                <span className={`badge ${STATUS_BADGE[status]}`} style={{ alignSelf: 'flex-start' }}>
                  {STATUS_LABEL[status]}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="search">
        <Icon name="search" size={20} style={{ color: 'var(--ink-3)' }} />
        <input placeholder="Song oder Künstler*in suchen" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Suchen" />
        {query && (
          <button aria-label="Suche leeren" onClick={() => setQuery('')}>
            <Icon name="close" size={18} />
          </button>
        )}
      </div>

      <div className="segmented">
        {FILTERS.map((f) => (
          <button key={f.id} className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="stack gap-8">
        {visible.map(({ song, status }) => (
          <SongRow key={song.id} song={song} status={status} />
        ))}
        {visible.length === 0 && <p className="center muted">Hier ist noch nichts. Weiterüben – das Songbuch füllt sich von allein.</p>}
      </div>
    </div>
  );
}

function SongRow({ song, status }: { song: Song; status: SongStatus }) {
  const profile = useProfile()!;
  const progress = useProgress();
  const { notation } = useSettings();
  const instrument = profile.activeInstrument;
  const play = songPlayability(song, instrument, progress.instruments[instrument].learned);
  const locked = status === 'locked' || status === 'incomplete';
  return (
    <Link to={`/songbuch/${song.id}`} className={`song-card${locked ? ' song-card--locked' : ''}`}>
      <SongCover title={song.title} />
      <div className="grow stack gap-4" style={{ minWidth: 0 }}>
        <span className="song-title">{song.title}</span>
        <span className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {song.artist}
        </span>
        {status === 'incomplete' ? (
          <span className="tiny faint">Akkordblatt in Arbeit</span>
        ) : (
          <div className="row gap-4 wrap">
            {play.chords.slice(0, 7).map((c) => (
              <span key={c} className={`chord-chip${play.missing.includes(c) ? ' chord-chip--missing' : ''}`} style={{ fontSize: 13, padding: '2px 7px' }}>
                {displayChord(c, notation)}
              </span>
            ))}
            {play.chords.length > 7 && <span className="tiny faint">+{play.chords.length - 7}</span>}
          </div>
        )}
      </div>
      <div className="stack gap-4" style={{ alignItems: 'flex-end' }}>
        {locked ? <Icon name="lock" size={20} style={{ color: 'var(--ink-3)' }} /> : <span className={`badge ${STATUS_BADGE[status]}`}>{STATUS_LABEL[status]}</span>}
        {song.charts && <span className="tiny" style={{ color: 'var(--accent)', fontWeight: 700 }}>Charts</span>}
      </div>
    </Link>
  );
}

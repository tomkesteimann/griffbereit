/**
 * „Original anhören“ und „Tabs öffnen“ – statt Liedtexten verlinkt die App auf die Originale.
 * Ohne direkten Link in der JSON wird eine Suche geöffnet.
 */
import type { Song } from '../../content/types';
import { Icon } from '../../ui/Icon';

export function songLinks(song: Song) {
  const q = encodeURIComponent(`${song.artist} ${song.title}`);
  return {
    spotify: song.spotifyUrl ?? `https://open.spotify.com/search/${q}`,
    youtube: song.youtubeUrl ?? `https://www.youtube.com/results?search_query=${q}`,
    tabs: `https://www.ultimate-guitar.com/search.php?search_type=title&value=${q}`,
  };
}

export function ListenLinks({ song, compact }: { song: Song; compact?: boolean }) {
  const l = songLinks(song);
  const cls = compact ? 'btn btn--soft btn--sm' : 'btn btn--block';
  return (
    <div className={compact ? 'row gap-8 wrap' : 'stack gap-8'}>
      <a className={cls} href={l.spotify} target="_blank" rel="noreferrer">
        <Icon name="headphones" size={18} /> Spotify
      </a>
      <a className={cls} href={l.youtube} target="_blank" rel="noreferrer">
        <Icon name="play" size={16} /> YouTube
      </a>
      <a className={cls} href={l.tabs} target="_blank" rel="noreferrer">
        <Icon name="external" size={18} /> Tabs öffnen
      </a>
    </div>
  );
}

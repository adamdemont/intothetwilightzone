// Players for media the rights holder (or a public-domain archive) offers for embedding (decision 0019).
// A media item opts in with `embed: true`, set only after its uploader was checked (scripts/media/fetch-free-media.mjs
// --embeds): an official or institutional channel, the artist's own release on Spotify or SoundCloud, or an Internet
// Archive item. The page shows a play button; the host's own player loads only when it is pressed
// (public/media-players.js), so no visitor is sent to another site without choosing to play.
export type EmbedKind = 'youtube' | 'vimeo' | 'archive-video' | 'archive-audio' | 'spotify' | 'soundcloud';
export interface Embed { kind: EmbedKind; src: string; host: string }

export function embedFor(url: string, type: string): Embed | undefined {
  let m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (m) {
    const t = url.match(/[?&]t=(\d+)/)?.[1];
    return { kind: 'youtube', host: 'YouTube', src: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0${t ? `&start=${t}` : ''}` };
  }
  m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) return { kind: 'vimeo', host: 'Vimeo', src: `https://player.vimeo.com/video/${m[1]}?autoplay=1&dnt=1` };
  m = url.match(/archive\.org\/(?:details|embed)\/([^/?#]+)(?:\/([^?#]+))?/);
  if (m) return { kind: type === 'video' ? 'archive-video' : 'archive-audio', host: 'Internet Archive', src: `https://archive.org/embed/${m[1]}${m[2] ? `/${m[2]}` : ''}?autoplay=1` };
  m = url.match(/open\.spotify\.com\/(track|album|episode|show|playlist)\/([A-Za-z0-9]+)/);
  if (m) return { kind: 'spotify', host: 'Spotify', src: `https://open.spotify.com/embed/${m[1]}/${m[2]}` };
  if (/^https:\/\/soundcloud\.com\//.test(url)) return { kind: 'soundcloud', host: 'SoundCloud', src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&auto_play=true&visual=false` };
  return undefined;
}

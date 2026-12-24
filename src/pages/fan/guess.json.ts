// Clues for /guess/, hardest first, all from the episode records: [label, text]. Words of the title are blanked out.
import type { APIRoute } from 'astro';
import { episodeIndex } from '../../lib/fan';
import { allEpisodes } from '../../lib/data';
const COMMON = new Set(['with', 'from', 'that', 'this', 'your', 'what', 'where', 'when', 'have', 'will', 'please', 'into', 'over', 'there', 'thing', 'things', 'time', 'like', 'just', 'last', 'good', 'little', 'made', 'some', 'about', 'many', 'more', 'once', 'upon', 'were', 'they', 'them', 'their', 'under', 'after', 'before']);
function blank(text: string, title: string) {
  return title.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3 && !COMMON.has(w.toLowerCase()))
    .map((w) => w.replace(/s$/, ''))
    .reduce((t, w) => t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${w}[\\p{L}]*`, 'giu'), '_____'), text);
}
const list = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
export const GET: APIRoute = async () => {
  const roles = new Map((await allEpisodes()).map((e) => [e.id, e.data.cast_roles as Record<string, string> | undefined]));
  const rows = (await episodeIndex()).filter((e) => e.sy && e.c.length && e.d).map((e) => {
    const parts = Object.values(roles.get(e.id) ?? {}).map((r) => blank(r, e.t)).filter((r) => !/^[_\s.]+$/.test(r)).slice(0, 2);
    const month = new Date(`${e.d.length === 10 ? e.d : `${e.d.slice(0, 7)}-01`}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    return {
      id: e.id, t: e.t, s: e.s,
      c: [
        ['Themes', list(e.th) || 'None recorded'],
        ['First aired', `Season ${e.se}, ${month}`],
        ['Written by', list([...new Set([...e.w, ...e.sa])])],
        parts.length ? ['Characters', parts.join('; ')] : ['Directed by', list(e.di)],
        ['The story', blank(e.sy.split(/(?<=[a-z][.!?]["”]?)\s/)[0], e.t)],
        ['Starring', list(e.c.slice(0, 3))],
      ].map(([k, v]) => [k, v || 'Not recorded']),
    };
  });
  return new Response(JSON.stringify(rows), { headers: { 'Content-Type': 'application/json' } });
};

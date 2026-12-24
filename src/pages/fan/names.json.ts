// Names for the "best matches" above the search results (public/search-best.js): every episode, series, film and drama,
// person, character and place as [title, what it is, address, weight, other names]. Episodes also carry the words people
// use for them when the title has slipped their mind (data/fan/remembered-as.yaml).
import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getCollection } from 'astro:content';
import { parse } from 'yaml';
import { allEpisodes, allPeople, episodeNumber } from '../../lib/data';
import { filmHref } from '../../lib/television';
import { recordHref } from '../../lib/catalog';

type Row = [title: string, what: string, href: string, weight: number, also?: string[], episode?: string, words?: string];
// Pages people search for by what they do.
const PAGES: [string, string, string[]][] = [
  ['Where to watch', '/start/#where-to-watch', ['where can i watch', 'watch online', 'stream', 'streaming', 'where to stream', 'watch the twilight zone']],
  ["Plan your New Year's marathon", '/marathon/', ['marathon', 'new years marathon', 'new year marathon', 'twilight zone marathon', 'new years eve']],
  ['Twilight Zone trivia quiz', '/quiz/', ['quiz', 'trivia', 'trivia quiz']],
  ['Guess the episode', '/guess/', ['guess', 'game', 'games']],
  ['Episode finder', '/finder/', ['find an episode', 'episode list', 'episodes', 'list of episodes', 'all episodes']],
  ['Your first ten episodes', '/start/#paths', ['best episodes', 'where to start', 'top episodes', 'first episode', 'best twilight zone episodes']],
  ['What episodes inspired', '/echoes/', ['inspired', 'influence']],
  ['Map', '/map/', ['filming locations', 'locations']],
];
const live = async (col: any) => ((await getCollection(col)) as any[]).filter((r) => !r.data.duplicate_of);

export const GET: APIRoute = async () => {
  const words = parse(readFileSync(resolve(process.cwd(), 'data/fan/remembered-as.yaml'), 'utf8')) as Record<string, string>;
  const eps = await allEpisodes();
  const title = new Map(eps.map((e) => [e.id, e.data.title]));
  const lost = Object.keys(words).filter((id) => !title.has(id));
  if (lost.length) throw new Error(`data/fan/remembered-as.yaml names episodes that do not exist: ${lost.join(', ')}`);
  const rows: Row[] = [];
  for (const [t, href, also] of PAGES) rows.push([t, 'Page', href, 9, also]);
  for (const s of await live('series')) rows.push([s.data.title + (s.data.years && !s.data.title.includes('(') ? ` (${s.data.years})` : ''), 'Series', `/series/${s.id}/`, s.id === '1959' ? 9.5 : 9, ['The Twilight Zone', `${s.id} series`, `Twilight Zone ${s.id}`]]);
  rows.push(["Rod Serling's Night Gallery", 'Series, 1970 to 1973', '/night-gallery/', 9, ['Night Gallery']]);
  for (const e of eps) rows.push([e.data.title, `Episode, ${e.data.series} series, ${episodeNumber(e.data)}`, `/episodes/${e.id}/`, e.data.series === '1959' ? 8 : 6, undefined, undefined, words[e.id]]);
  for (const f of await live('films')) rows.push([f.data.title, f.data.kind === 'film' ? 'Film' : 'On screen', filmHref(f.id), f.id === 'twilight-zone-the-movie' ? 8 : f.data.relevance === 'core' ? 5 : 2, f.data.aka?.length ? f.data.aka : undefined]);
  for (const p of (await allPeople()).values()) {
    const n = p.credits.length;
    rows.push([p.name, 'Person', `/people/${p.slug}/`, Math.min(7, 1 + Math.log2(n + 1)), p.record?.data.aka?.length ? p.record.data.aka : undefined]);
  }
  for (const c of await live('characters')) {
    const refs = (c.data.appears_in ?? []).filter((x: string) => title.has(x));
    rows.push([c.data.name, refs.length ? `Character in "${title.get(refs[0])}"` : 'Character', recordHref('characters', c.id), c.data.relevance === 'core' ? 4 : 3, c.data.aka?.length ? c.data.aka : undefined, refs.length === 1 ? refs[0] : undefined]);
  }
  for (const l of await live('locations')) rows.push([l.data.name ?? l.data.title, 'Place', recordHref('locations', l.id), 3]);
  // Short numbers and no empty tails keep the file small.
  const out = rows.map((r) => { const x = r.map((v, i) => (i === 3 ? Math.round((v as number) * 10) / 10 : v ?? 0)); while (x.at(-1) === 0) x.pop(); return x; });
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
};

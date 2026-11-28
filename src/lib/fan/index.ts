// Fan-experience data: curated paths, hidden endings, related episodes, where to watch, and the
// small JSON indexes the browser-only tools (/finder/, /today/, /degrees/, /my-zone/) read.
// Editorial content lives in data/fan/*.yaml so research and review work never conflict with it.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { allEpisodes, episodeNumber, type Episode } from '../data';
import { sortKey } from '../taxonomy.mjs';
import { themesOfTags, THEME } from '../themes';

const read = (name: string) => parse(readFileSync(resolve(process.cwd(), 'data/fan', name), 'utf8'));

export interface PathStep { ref: string; note: string }
export interface FanPath { slug: string; title: string; short: string; intro: string; steps: PathStep[]; ranked?: boolean; spoilers?: boolean; sort?: 'az' | 'aired' }

let pathsCache: FanPath[] | undefined;
export function fanPaths(): FanPath[] {
  pathsCache ??= read('paths.yaml') as FanPath[];
  return pathsCache;
}

/** An ending in our own words, with the published sources it is written from (Adam, 2026-11-28). */
export interface Ending { text: string; sources: { title: string; url?: string; author?: string }[] }
let endingsCache: Record<string, string | Ending> | undefined;
export function endingOf(id: string): Ending | undefined {
  endingsCache ??= read('endings.yaml') as Record<string, string | Ending>;
  const x = endingsCache[id];
  if (!x) return undefined;
  return typeof x === 'string' ? { text: x, sources: [] } : { text: x.text, sources: x.sources ?? [] };
}

export const SERIES_LABEL: Record<string, string> = {
  '1959': 'Original series (1959-1964)',
  '1985': '1985 revival (1985-1989)',
  '2002': '2002 revival (2002-2003)',
  '2019': '2019 revival (2019-2020)',
};

/** Steps resolved to episodes, ordered as the path asks. Missing (hidden by review) episodes drop out. */
export async function resolvePath(p: FanPath) {
  const eps = await allEpisodes();
  const byId = new Map(eps.map((e) => [e.id, e]));
  let steps = p.steps.map((s) => ({ ...s, e: byId.get(s.ref) })).filter((s): s is PathStep & { e: Episode } => !!s.e);
  if (p.sort === 'az') steps = steps.sort((a, b) => sortKey(a.e.data.title).localeCompare(sortKey(b.e.data.title)));
  if (p.sort === 'aired') steps = steps.sort((a, b) => (a.e.data.air_date ?? '').localeCompare(b.e.data.air_date ?? ''));
  return steps;
}

/** Which curated paths an episode is on, for a badge on its page. */
export function pathsFor(id: string) {
  return fanPaths().filter((p) => p.steps.some((s) => s.ref === id));
}

/** Compact rows for the episode finder, episode of the day and on-this-day tools. */
export async function episodeIndex() {
  const eps = await allEpisodes();
  return eps.map((e) => ({
    id: e.id,
    t: e.data.title,
    s: e.data.series,
    se: e.data.season,
    n: episodeNumber(e.data),
    d: e.data.air_date ?? '',
    w: e.data.writers,
    sa: e.data.source_authors,
    di: e.data.directors,
    c: e.data.cast,
    th: themesOfTags(e.data.themes).map((t) => THEME.get(t)!.label),
    sy: e.data.synopsis ?? '',
    rt: e.data.runtime_min,
  }));
}

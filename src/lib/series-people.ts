// Who made and appears in a series, counted from its episode records: used by the series page (the most frequent names)
// and by /series/<id>/people/ (everyone).
import { getCollection, type CollectionEntry } from 'astro:content';
import { sortKey } from './categories';

type Ep = CollectionEntry<'episodes'>;
export type Tally = [string, number][];

function tally(eps: Ep[], get: (e: Ep) => string[]): Tally {
  const m = new Map<string, number>();
  for (const e of eps) for (const n of new Set(get(e))) m.set(n, (m.get(n) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1] || sortKey(a[0]).localeCompare(sortKey(b[0])));
}

/** Writers, directors, actors and source authors, most episodes first. */
export function seriesPeople(eps: Ep[]) {
  return [
    ['Writers', tally(eps, (e) => e.data.writers)],
    ['Directors', tally(eps, (e) => e.data.directors)],
    ['Actors', tally(eps, (e) => e.data.cast)],
    ['Source authors', tally(eps, (e) => e.data.source_authors.filter((n) => !e.data.writers.includes(n)))],
  ] as const satisfies readonly (readonly [string, Tally])[];
}

/** Every character of the series' episodes, A to Z. */
export async function seriesCharacters(eps: Ep[]) {
  const ids = new Set(eps.map((e) => e.id));
  return (await getCollection('characters')).filter((ch) => (ch.data.appears_in ?? []).some((x: string) => ids.has(x)))
    .sort((a, b) => sortKey(a.data.name).localeCompare(sortKey(b.data.name)));
}

// The site's own reviews (docs/REVIEW_TEMPLATE.md): the lists under a review come from the records, so they grow by
// themselves as records are added.
import { getCollection } from 'astro:content';
import { blogPosts } from './blog';
import { CONFIDENCE_LABELS, CONNECTION_LABELS, MEDIUM_ORDER, allEpisodes, formatDate, mediumOf, personUrl, resolveRef } from './data';
import { sortKey } from './categories';

export const VERDICTS = { essential: 'Essential', recommended: 'Worth your time', completists: 'For completists' } as const;
const SHELF = new Set(['Collectibles', 'Art']);
export interface Echo { title: string; url: string; how: string; sure: string; fan: boolean }

/** The published review of a record, if there is one. */
export const reviewOf = async (ref: string) => (await blogPosts()).find((p) => p.data.review?.of === ref);

/** What a review shows beside its text: the facts, the works that echo its subject, and the things made of it. */
export async function reviewExtras(ref: string) {
  const subject = await resolveRef(ref);
  if (!subject) throw new Error(`A review is about ${ref}, which has no page`);
  const seen = new Set<string>();
  const copies = new Set((await getCollection('works')).filter((w) => w.data.duplicate_of).map((w) => `works/${w.id}`));
  const echoes = new Map<string, Echo[]>();
  for (const c of await getCollection('connections')) {
    if (c.data.to !== ref || copies.has(c.data.from)) continue;
    const work = await resolveRef(c.data.from);
    if (!work || seen.has(work.url)) continue;
    seen.add(work.url);
    const m = mediumOf(work.kind);
    echoes.set(m, [...(echoes.get(m) ?? []), { title: work.title, url: work.url, how: CONNECTION_LABELS[c.data.kind] ?? c.data.kind, sure: CONFIDENCE_LABELS[c.data.confidence]!, fan: c.data.confidence === 'fan-noted' }]);
  }
  const groups = MEDIUM_ORDER.filter((m) => echoes.has(m)).map((m) => [m, echoes.get(m)!.sort((a, b) => sortKey(a.title).localeCompare(sortKey(b.title)))] as const);
  const ep = (await allEpisodes()).find((e) => e.id === ref);
  const film = ref.startsWith('films/') ? (await getCollection('films')).find((f) => `films/${f.id}` === ref) : undefined;
  const by = ep?.data ?? film?.data;
  const facts: { k: string; v?: string; people?: { name: string; url: string }[] }[] = [];
  const people = (k: string, names?: string[]) => names?.length && facts.push({ k, people: names.map((name) => ({ name, url: personUrl(name) })) });
  if (ep) facts.push({ k: 'Series', v: `${ep.data.series} series, season ${ep.data.season}, episode ${ep.data.episode}` });
  const date = formatDate(ep?.data.air_date ?? film?.data.release_date);
  if (date) facts.push({ k: ep ? 'First aired' : 'Released', v: date });
  people('Written by', by?.writers);
  people('Directed by', by?.directors);
  people('With', by?.cast?.slice(0, 4));
  return {
    subject, facts, series: ep?.data.series,
    echoes: groups.filter(([m]) => !SHELF.has(m)), shelf: groups.filter(([m]) => SHELF.has(m)),
    places: ep ? (await getCollection('locations')).filter((l) => l.data.kind !== 'in-story' && l.data.filmed.some((f) => f.ref === ref)).map((l) => ({ title: l.data.name, url: `/places/${l.id}/` })) : [],
    radio: ep ? (await getCollection('radio')).filter((r) => r.data.adapts_episode === ref).map((r) => ({ title: `${r.data.title} (radio drama)`, url: `/radio/${r.id}/` })) : [],
  };
}

// Dated events with a full day, for "on this day": episode premieres, film releases, births,
// deaths and dated moments from people and series histories.
import { getCollection } from 'astro:content';
import { allEpisodes, episodeNumber } from '../data';
import { filmHref } from '../television';

/** `w` is how much the date matters to the show, so a short list can lead with the best ones. */
export interface Anniversary { md: string; y: number; k: string; t: string; u: string; w: number }
const FULL = /^(\d{4})-(\d{2})-(\d{2})$/;

export async function anniversaries(): Promise<Anniversary[]> {
  const out: Anniversary[] = [];
  const add = (date: string | undefined, k: string, t: string, u: string, w: number) => {
    const m = FULL.exec(String(date ?? '').trim());
    if (m) out.push({ md: `${m[2]}-${m[3]}`, y: Number(m[1]), k, t, u, w });
  };
  for (const e of await allEpisodes()) add(e.data.air_date, 'Episode premiere', `"${e.data.title}" first aired (${e.data.series} series, ${episodeNumber(e.data)})`, `/episodes/${e.id}/`, e.data.series === '1959' ? 90 : 60);
  for (const f of await getCollection('films')) add(f.data.release_date, 'Release', `${f.data.title} was released`, filmHref(f.id), f.data.relevance === 'core' ? 40 : 10);
  const premieres = out.filter((a) => a.k === 'Episode premiere').map((a) => ({ on: `${a.y}-${a.md}`, title: /^"(.+)" first aired/.exec(a.t)?.[1] ?? '' }));
  for (const p of await getCollection('people')) {
    // Rod Serling leads any day he is on; everyone else counts by how much of the show they made.
    const w = p.id === 'rod-serling' ? 200 : Math.min(80, 15 + 5 * (p.data.tz_credits?.length ?? 0));
    const u = `/people/${p.id}/`;
    const moments = (p.data.timeline ?? []).filter((t: any) => !premieres.some((e) => e.on === t.date && t.text.includes(e.title)));
    const says = (date: string | undefined, re: RegExp) => moments.some((t: any) => t.date === date && re.test(t.text));
    // A birth or death the person's own timeline tells in a sentence is listed once, with that sentence.
    if (!says(p.data.born, /^(is )?born\b/i)) add(p.data.born, 'Born', `${p.data.name} was born`, u, w);
    if (!says(p.data.died, /^dies\b/i)) add(p.data.died, 'Died', `${p.data.name} died`, u, w);
    for (const t of moments) add(t.date, /^(is )?born\b/i.test(t.text) ? 'Born' : /^dies\b/i.test(t.text) ? 'Died' : 'History', `${p.data.name}: ${t.text}`, u, /^(is )?(born|dies)\b/i.test(t.text) ? w : w - 5);
  }
  for (const s of await getCollection('series')) for (const h of (s.data as any).history ?? []) add(h.date, 'History', h.title, `/series/${s.id}/`, 100);
  return out.sort((a, b) => a.md.localeCompare(b.md) || a.y - b.y);
}

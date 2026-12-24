// What each episode set in motion, for /echoes/: every later work with a stated link to it, with its year. Toys, props
// and soundtracks are left out (they are in Collect and Music), and so is anything older than the episode.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { allEpisodes, resolveRef, mediumOf, CONNECTION_LABELS, CONFIDENCE_LABELS } from '../../lib/data';
const yearOf = (d: any): number | undefined => {
  const m = [d.release_date, d.air_date, d.published, d.cover_date, d.year, d.date, d.first_aired].map((v) => /\b(19|20)\d\d\b/.exec(String(v ?? ''))?.[0]).find(Boolean);
  return m ? Number(m) : undefined;
};
export const GET: APIRoute = async () => {
  const eps = await allEpisodes();
  const all = await getCollection('connections');
  const cols = new Map<string, Map<string, any>>();
  const dataOf = async (ref: string) => {
    if (/^\d{4}\//.test(ref)) return eps.find((e) => e.id === ref)?.data;
    const [col, ...rest] = ref.split('/');
    if (!cols.has(col)) cols.set(col, new Map(((await getCollection(col as any)) as any[]).map((r) => [r.id, r.data])));
    return cols.get(col)!.get(rest.join('/'));
  };
  const out = [];
  for (const e of eps) {
    const items = [];
    for (const c of all.filter((x) => x.data.to === e.id)) {
      const [work, d] = await Promise.all([resolveRef(c.data.from), dataOf(c.data.from)]);
      if (!work || !d || ['Collectibles'].includes(mediumOf(work.kind)) || d.kind === 'soundtrack') continue;
      const y = yearOf(d);
      if (y && e.data.air_date && y < Number(e.data.air_date.slice(0, 4))) continue;
      items.push({ t: work.title, u: work.url, y, m: work.kind, k: CONNECTION_LABELS[c.data.kind] ?? c.data.kind, c: CONFIDENCE_LABELS[c.data.confidence], w: c.data.summary ?? c.data.evidence ?? '' });
    }
    if (items.length >= 2) out.push({ id: e.id, t: e.data.title, s: e.data.series, d: e.data.air_date ?? '', l: items.sort((a, b) => (a.y ?? 9999) - (b.y ?? 9999) || a.t.localeCompare(b.t)) });
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
};

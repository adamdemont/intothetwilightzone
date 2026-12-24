// What a person page shows beyond the raw credits (People plan, docs/plans/design-pass-and-people-2026-11-29.md):
// one row per work with every role and character on it, grouped by where the work happened; the years their work
// here spans; and the people they share the most credits with. Everything is computed from the site's own credits,
// so it adds no claim of its own.
import { getCollection } from 'astro:content';
import { allPeople, type Credit } from './data';

export interface WorkRow { title: string; url: string; date?: string; detail?: string; roles: string[]; characters: { name: string; url?: string }[]; part?: string }
export interface WorkGroup { key: string; title: string; rows: WorkRow[] }

// Role words, one spelling each: the episode lists say "Cast", a record's own credit list may say "actor".
const ROLE_LABEL: Record<string, string> = {
  cast: 'Actor', actor: 'Actor', actress: 'Actor', performer: 'Actor', narrator: 'Narrator', host: 'Host', writer: 'Writer',
  writers: 'Writer', director: 'Director', producer: 'Producer', composer: 'Composer', 'source story': 'Source story',
};
/** A role word from a record's own role list ("actor", "fan"), in the page's spelling. */
export const roleLabel = (r: string) => { const k = r.trim().toLowerCase(); return ROLE_LABEL[k] ?? r.trim().charAt(0).toUpperCase() + r.trim().slice(1); };

/** The job behind a finer credit ("Radio writer", "Source story"), for the People table and the line under a person's name. */
export const BROAD_ROLE: Record<string, string> = { Cast: 'Actor', 'Radio cast': 'Voice actor', 'Source story': 'Writer', 'Series creator': 'Producer', 'Radio adaptation': 'Writer', 'Original writer': 'Writer', 'Radio writer': 'Writer', 'Radio writer (never produced)': 'Writer', 'Radio host': 'Host', 'Comics writer': 'Writer', 'Comics artist': 'Artist', 'Cover artist': 'Illustrator', Inker: 'Artist', Colorist: 'Artist', 'Magazine fiction': 'Writer', 'Magazine poem': 'Writer', 'Magazine column': 'Columnist', 'Magazine contributor': 'Writer', 'Magazine interview': 'Interviewer', 'Episode guide': 'Writer' };

// Words that name a job. A record's own credit list sometimes holds the character instead ("Woman", "Lou Bookman"),
// or both ("actor (as Aunt Amy)"); those are acting credits, and the character is shown on the row.
const JOB = /\b(act(or|ress)|cast|star|voice|narrat|host|writ|teleplay|story|screen|author|adapt|direct|produc|compos|music|orchestr|arrang|perform|violin|editor|edit|makeup|make-up|effects|design|art\b|artist|paint|animat|photograph|cinematograph|camera|sound|casting|costume|decorat|engineer|consult|supervis|manager|developer|programm|software|pilot|executive|president|family|characters|himself|herself|creator|title|layout|crew|inker|letterer|colorist|magazine|episode guide|contributor|translat)/i;
export function parseRole(raw: string | undefined): { label: string; character?: string } {
  const r = (raw ?? 'Contributor').trim();
  const as = r.match(/^(actor|actress|voice|voice actor)\s*\(as ([^)]+)\)$/i);
  if (as) return { label: /voice/i.test(as[1]) ? 'Voice actor' : 'Actor', character: as[2] };
  if (/^(himself|herself)$/i.test(r)) return { label: 'Self' };
  if (!JOB.test(r)) return { label: 'Actor', character: r.replace(/\s*\((Segment \d+|Prologue[^)]*|[^)]*It's a Good Life|Kick the Can|Nightmare at 20,000 Feet|Time Out)\)$/i, '') };
  const k = r.toLowerCase();
  if (k === 'guest star') return { label: 'Actor' };
  if (k === 'voice cast') return { label: 'Voice actor' };
  return { label: ROLE_LABEL[k] ?? r.charAt(0).toUpperCase() + r.slice(1) };
}

const SERIES_YEARS: Record<string, string> = {};
for (const s of await getCollection('series')) SERIES_YEARS[s.id] = `${s.data.title} (${s.data.years})`;

/** Where a credit happened, as a heading: each Twilight Zone series, the film, Night Gallery, the rest. */
function groupOf(c: Credit): { key: string; title: string; order: number } {
  const ep = c.url.match(/^\/episodes\/(\d{4})\//);
  if (ep) return { key: `series-${ep[1]}`, title: SERIES_YEARS[ep[1]] ?? `The Twilight Zone (${ep[1]})`, order: Number(ep[1]) - 1900 };
  const series = (c.detail ?? '').match(/Twilight Zone \((1959|1985|2002|2019)\)/);
  if (!c.url && series) return { key: `series-${series[1]}`, title: SERIES_YEARS[series[1]], order: Number(series[1]) - 1900 };
  if (/^\/series\/(\d{4})\//.test(c.url)) { const y = c.url.slice(8, 12); return { key: `series-${y}`, title: SERIES_YEARS[y], order: Number(y) - 1900 }; }
  if (c.url.startsWith('/films/twilight-zone-the-movie') || /Twilight Zone: The Movie/.test(c.detail ?? '')) return { key: 'movie', title: 'Twilight Zone: The Movie (1983)', order: 83.5 };
  if (c.url.startsWith('/night-gallery') || /night-gallery/.test(c.url) || /^Night Gallery/.test(c.detail ?? '')) return { key: 'night-gallery', title: "Rod Serling's Night Gallery", order: 200 };
  if (c.url.startsWith('/radio/')) return { key: 'radio', title: 'Radio and audio', order: 400 };
  if (/^\/(comics|magazines|books|essays)\//.test(c.url)) return { key: 'print', title: 'Comics, books and magazines', order: 500 };
  return { key: 'screen', title: 'Other film, television and stage', order: 300 };
}

/** Credits merged into one row per work (same address, or same title when there is no address), grouped. */
export function groupCredits(credits: Credit[], played: { name: string; url: string; where: string[] }[] = []): WorkGroup[] {
  const groups = new Map<string, { title: string; order: number; rows: Map<string, WorkRow> }>();
  const byUrl = new Map<string, WorkRow>();
  // Credits with an address first, so a record's own unlinked credit for the same work can join that row.
  const sorted = [...credits].sort((a, b) => Number(!a.url) - Number(!b.url));
  for (const c of sorted) {
    const g = groupOf(c);
    if (!groups.has(g.key)) groups.set(g.key, { title: g.title, order: g.order, rows: new Map() });
    const rows = groups.get(g.key)!.rows;
    const key = c.url || `${g.key}:${c.title.toLowerCase()}`;
    const sameTitle = !c.url ? [...rows.values()].find((r) => r.title.toLowerCase() === c.title.toLowerCase()) : undefined;
    const row = byUrl.get(key) ?? sameTitle ?? { title: c.title, url: c.url, date: c.date, detail: c.detail, roles: [], characters: [] };
    if (!byUrl.has(key) && !sameTitle) { rows.set(key, row); byUrl.set(key, row); }
    // An episode's segment detail ("Segment: The Little Black Bag") is more specific than the show name: keep it.
    if (c.detail && (!row.detail || c.detail.startsWith('Segment'))) row.detail = c.detail;
    row.date ??= c.date;
    row.part ??= c.part;
    const { label, character } = parseRole(c.role);
    if (!row.roles.includes(label)) row.roles.push(label);
    if (character && !row.characters.some((x) => x.name === character)) row.characters.push({ name: character });
  }
  for (const p of played) for (const w of p.where) {
    const row = byUrl.get(w);
    if (!row || row.characters.some((x) => x.url === p.url)) continue;
    // The character page replaces the same name written as plain text.
    // ("Woman" and "The Woman" are one character too.)
    const same = (a: string, b: string) => { const n = (s: string) => s.toLowerCase().replace(/^(the|a|an) /, '').trim(); return n(a) === n(b); };
    const plain = row.characters.findIndex((x) => !x.url && same(x.name, p.name));
    if (plain >= 0) row.characters[plain] = { name: p.name, url: p.url };
    else row.characters.push({ name: p.name, url: p.url });
  }
  // The episode's cast list names the part where neither a character page nor the person's own credit does.
  for (const row of byUrl.values()) if (row.part && !row.characters.length) row.characters.push({ name: row.part });
  return [...groups.entries()]
    .sort((a, b) => a[1].order - b[1].order)
    .map(([key, g]) => ({ key, title: g.title, rows: [...g.rows.values()].sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999') || a.title.localeCompare(b.title)) }));
}

/** First and last year among the dated credits, e.g. "1959 to 1983" or "1961". */
export function yearSpan(credits: Credit[]): string | undefined {
  const years = credits.map((c) => Number(c.date?.slice(0, 4))).filter((y) => y > 1900);
  if (!years.length) return undefined;
  const lo = Math.min(...years), hi = Math.max(...years);
  return lo === hi ? String(lo) : `${lo} to ${hi}`;
}

/** Age in whole years between two full ISO dates; undefined unless both are full dates. */
export function ageAt(born?: string, died?: string): number | undefined {
  const a = born?.match(/^(\d{4})-(\d{2})-(\d{2})$/), b = died?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!a || !b) return undefined;
  let age = Number(b[1]) - Number(a[1]);
  if (Number(b[2]) < Number(a[2]) || (b[2] === a[2] && Number(b[3]) < Number(a[3]))) age--;
  return age;
}

const ACTING = new Set(['Actor', 'Radio cast', 'Voice actor']);
// The words of a credit, as they read in a sentence.
const IN_WORDS: Record<string, string> = { 'Radio cast': 'radio actor', 'Source story': 'author of the source story', 'Original story': 'author of the original story', 'Original writer': 'original writer', 'Teleplay printed': 'author of a teleplay printed there', 'Magazine fiction': 'fiction writer', 'Magazine column': 'columnist', 'Magazine contributor': 'contributor', 'Magazine interview': 'interview', 'Magazine poem': 'poet', 'Magazine editorial': 'editorial writer', 'Episode guide': 'episode guide writer', 'Radio adaptation': 'radio adapter', 'Series creator': 'creator' };
const inWords = (r: string) => IN_WORDS[r] ?? r.toLowerCase();
const yearOf = (d?: string) => d?.match(/\b(1[89]|20)\d\d\b/)?.[0];
const listOf = (xs: string[]) => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** The opening line for someone we have no biography of: what they did and on what, in the words of their credits. */
export function creditLine(name: string, groups: WorkGroup[]): string | undefined {
  const rows = groups.flatMap((g) => g.rows);
  if (!rows.length) return undefined;
  if (rows.length > 3) {
    const n = new Map<string, number>();
    for (const r of rows) for (const x of r.roles) n.set(x, (n.get(x) ?? 0) + 1);
    const top = [...n].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([x]) => inWords(x));
    const dated = rows.filter((r) => yearOf(r.date)).sort((a, b) => yearOf(a.date)!.localeCompare(yearOf(b.date)!));
    const at = (r: WorkRow) => `"${r.title.replace(/"/g, "'")}"${r.title.includes(yearOf(r.date)!) ? '' : ` (${yearOf(r.date)})`}`;
    const range = dated.length > 1 ? `, from ${at(dated[0])} to ${at(dated[dated.length - 1])}` : '';
    return `${name} is credited on ${rows.length} works here, mostly as ${listOf(top)}${range}.`.replace(', mostly as', n.size <= 2 ? ' as' : ', mostly as');
  }
  const say = (r: WorkRow) => {
    const year = yearOf(r.date) && !r.title.includes(yearOf(r.date)!) ? ` (${yearOf(r.date)})` : '';
    const what = `"${r.title.replace(/"/g, "'")}"${year}`;
    const jobs = r.roles.filter((x) => !ACTING.has(x)).map((x) => x.toLowerCase());
    if (!jobs.length) return `appeared in ${what}${r.characters.length ? ` as ${listOf(r.characters.map((c) => c.name))}` : ''}`;
    if (jobs.length === r.roles.length && jobs.join() === 'writer') return `wrote ${what}`;
    if (jobs.length === r.roles.length && jobs.join() === 'director') return `directed ${what}`;
    if (jobs.length === r.roles.length && jobs.join() === 'writer,director') return `wrote and directed ${what}`;
    return `is credited on ${what} as ${listOf(r.roles.map(inWords))}`;
  };
  const shown = rows.map(say);
  // "appeared in A as X, and appeared in B as Y" reads better with the verb said once.
  const verb = ['appeared in ', 'wrote ', 'directed ', 'is credited on '].find((v) => shown.every((s) => s.startsWith(v)));
  const parts = verb ? shown.map((s, i) => (i ? s.slice(verb.length) : s)) : shown;
  const line = `${name} ${parts.length < 3 ? parts.join(verb && !parts.some((x) => x.includes(' as ')) ? ' and ' : ', and ') : `${parts.slice(0, -1).join('; ')}; and ${parts[2]}`}.`;
  const g = groups[0];
  if (groups.length > 1 || !(g.key.startsWith('series-') || g.key === 'night-gallery' || g.key === 'radio')) return line;
  const from = g.key === 'radio' ? (rows.length === 1 ? 'a radio program' : 'radio programs') : `part of ${g.title}`;
  return `${line} ${rows.length === 1 ? 'It is' : rows.length === 2 ? 'Both are' : 'All are'} ${from}.`;
}

let workIndex: Map<string, Set<string>> | undefined;
/** The people who share the most works with this person: at least two shared works, most first, then A to Z. */
export async function workedWith(slug: string, limit = 8): Promise<{ slug: string; name: string; shared: number; record: boolean }[]> {
  const people = await allPeople();
  if (!workIndex) {
    workIndex = new Map();
    for (const p of people.values()) for (const c of p.credits) {
      if (!c.url) continue;
      if (!workIndex.has(c.url)) workIndex.set(c.url, new Set());
      workIndex.get(c.url)!.add(p.slug);
    }
  }
  const me = people.get(slug);
  if (!me) return [];
  const counts = new Map<string, number>();
  for (const url of new Set(me.credits.map((c) => c.url).filter(Boolean))) {
    const others = workIndex.get(url);
    // A work with a cast of hundreds (a documentary, an anthology record) says little about who worked together.
    if (!others || others.size > 60) continue;
    for (const o of others) if (o !== slug) counts.set(o, (counts.get(o) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .map(([s, n]) => ({ slug: s, name: people.get(s)!.name, shared: n, record: !!people.get(s)!.record }))
    .sort((a, b) => b.shared - a.shared || a.name.localeCompare(b.name))
    .slice(0, limit);
}

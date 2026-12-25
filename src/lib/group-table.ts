// The site's tables (the explore framework, docs/plans/explore-framework-2026-11-28.md, sections 2 and 3): one per
// category of Discover, View and Listen, one per Read format, one each for Play, Collect and Legacy, and Sources'
// Feeds. Each table has its own columns, chosen for what it holds: which columns filter, which headings sort, which
// show a link. Every record is one row. GroupTable.astro renders the first rows into the page; the rest come from
// /tables/<key>.json, built here, so pages stay small.
import { BROAD_ROLE, parseRole } from './people';
import { getCollection } from 'astro:content';
import { catalog, entityRows, type CatInfo, type Entry } from './catalog';
import { VERBS, COLLECT_FROM, LEGACY_FROM, READ_ORDER, READ_COLLECTIONS, sortKey, storySeries } from './taxonomy.mjs';
import { READ_LABEL, unofficialOf } from './nav';
import { allPeople } from './data';
import { slugify } from './slug';
import { DIRECTORIES, SETTING_LABEL, SETTING_TYPE, STORY_ORG_LABEL, STORY_ORG_TYPE, CHARACTER_TYPE } from './types.mjs';
import { THEME, themesOfTags } from './themes';
import { watchFor, watchShort } from './watch';
import { AVAILABILITY } from './works';
import { podcastIndex } from './podcast-episodes';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';

/** A site's facts (data/sources/sites.yaml, keyed by host without www.): from the site's own home page. */
export interface Site { name?: string; url?: string; kind?: string; owner?: string; official?: boolean; feed?: string; tz_feed?: string; about_show?: boolean; platform?: boolean; checked?: string; note?: string }
export interface Post { s: string; t: string; u: string; d?: string; a?: string; y: string; g: string }
let sitesCache: Record<string, Site> | undefined;
export function loadSites(): Record<string, Site> {
  if (sitesCache) return sitesCache;
  const f = resolve(process.cwd(), 'data/sources/sites.yaml');
  const raw: Record<string, Site> = existsSync(f) ? parseYaml(readFileSync(f, 'utf8')) ?? {} : {};
  // A name such as 06880 reads as a number: every text field is text.
  for (const s of Object.values(raw)) for (const k of ['name', 'url', 'kind', 'owner', 'feed', 'tz_feed', 'note'] as const) if (s[k] != null) s[k] = String(s[k]);
  return (sitesCache = raw);
}
export function loadPosts(): Post[] {
  const f = resolve(process.cwd(), 'data/sources/posts.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).posts ?? [] : [];
}
export const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^(www|m)\./, '').toLowerCase(); } catch { return undefined; } };

/** sort: how the heading sorts (none = not sortable); filter: a filter menu; show false: a filter only, no column. */
export interface Col { key: string; label: string; sort?: 'text' | 'num' | 'date'; filter?: boolean; show?: boolean; narrow?: boolean; link?: boolean; first?: 'asc' | 'desc' }
/** v: the values shown and filtered; o: what a sortable column sorts by; l: a link cell [label, href]. */
export interface Row { key: string; t: string; h?: string; x?: 1; s: string; r?: string; v: Record<string, string[]>; o: Record<string, string | number>; l: Record<string, [string, string]> }
export interface Table {
  key: string; file: string; slug: string; title: string; noun: string; cols: Col[]; rows: Row[]; options: Record<string, string[]>;
  /** The order a visitor first sees: 't' (A to Z) unless order is the point (Events: by date). */
  def: { key: string; dir: 1 | -1 };
  /** Row buttons, saved to My Zone (public/fan.js lists): [list, label pressed-off]. */
  actions: [string, string][];
  /** Play, Collect, Legacy: one-tap chips for this column, and a Surprise me button. */
  chips?: string;
  /** The first column's heading: Title, Name, Item, Work... */
  first?: string;
}

const OFFICIAL: Record<string, string> = { official: 'Official', unofficial: 'Unofficial and inspired' };
const clip = (s?: string, n = 150) => {
  if (!s) return undefined;
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)) + '…';
};
const yearIn = (s?: unknown) => String(s ?? '').match(/\b(1[89]\d\d|20\d\d)\b/)?.[1];
const iso = (s?: unknown) => { const m = String(s ?? '').match(/\b(1[89]\d\d|20\d\d)(-\d\d)?(-\d\d)?/); return m ? m[0] : undefined; };
const human = (s?: string) => (s ? (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ') : undefined);
const list = (x: unknown): string[] => (Array.isArray(x) ? x : x ? [x] : []).map(String).map((s) => s.trim()).filter(Boolean);
/** One spelling per person ("Alan Crosland, Jr." and "Alan Crosland Jr." are one director), from the People index. */
let canon: Map<string, string> | undefined;
const who = (x: unknown) => list(x).map((n) => canon?.get(slugify(n)) ?? n);
const SERIES_SHORT: Record<string, string> = { '1959': '1959 series', '1985': '1985 series', '2002': '2002 series', '2019': '2019 series' };
const SERIES: Record<string, string> = { '1959': 'The Twilight Zone (1959)', '1985': 'The Twilight Zone (1985)', '2002': 'The Twilight Zone (2002)', '2019': 'The Twilight Zone (2019)' };

// Every record, by catalog key ("films/the-man", "episodes/1959/the-howling-man").
type Rec = { col: string; id: string; data: any };
let recs: Map<string, Rec> | undefined;
async function records() {
  if (recs) return recs;
  recs = new Map();
  for (const col of ['series', 'episodes', 'films', 'connections', 'songs', 'books', 'comics', 'magazines', 'radio', 'podcasts', 'people', 'quotes', 'locations', 'works', 'essays', 'archives', 'characters', 'organizations'] as const) {
    for (const r of await getCollection(col as any)) recs.set(`${col}/${(r as any).id}`, { col, id: (r as any).id, data: (r as any).data });
  }
  return recs;
}
const baseKey = (k: string) => k.split('#')[0];

/** Collect: physical, digital or both, from what the record says (details.medium, set from sources) and its shelf. */
const PHYSICAL_SHELVES = new Set(['home-media', 'toys-figures', 'trading-cards', 'household-apparel', 'masks-and-costumes', 'replicas', 'props-costumes', 'collectibles', 'posters-prints', 'board-games', 'card-games', 'books', 'comics', 'magazines', 'scripts']);
const OBJECT_SHELVES = new Set(['toys-figures', 'trading-cards', 'household-apparel', 'masks-and-costumes', 'replicas', 'props-costumes', 'collectibles', 'posters-prints']);
const DIGITAL_RE = /\b(digital|download(able)?|e-?book|kindle|audiobook|audible|app|ios|android|steam|playstation network|xbox live|eshop|oculus|meta quest|vr|streaming|mp3|itunes|online|pinball fx|zen studios|farsight|pinball arcade|web ?site|browser)\b/i;
const PHYSICAL_RE = /\b(vinyl|lp|cd|cassette|8-track|vhs|laserdisc|dvd|blu-ray|floppy|cartridge|cd-rom|disc|hardcover|paperback|print(ed)?|figure|card|board game|machine|table|cabinet)\b/i;
const MEDIUM: Record<string, string> = { Physical: 'Physical', Digital: 'Digital', 'Physical and digital': 'Both', 'Not released on its own': 'Not released on its own', 'Not stated': 'Not stated' };
function physicalOrDigital(e: Entry, shelf: string, medium?: string): string {
  if (medium && MEDIUM[medium]) return MEDIUM[medium];
  if (e.group === 'Digital versions of the table') return 'Digital';
  if (e.group === 'The 1993 table' || e.group === 'Slot machines') return 'Physical';
  // An object is physical whatever its description says about where it is sold (Collect second pass, D3); a record can
  // say otherwise with `details.medium`. Sheet music can be a download, so it is read from its text.
  if (OBJECT_SHELVES.has(shelf) && e.group !== 'Sheet music') return 'Physical';
  const text = `${e.title} ${e.meta ?? ''} ${e.desc ?? ''}`;
  const d = DIGITAL_RE.test(text), p = PHYSICAL_SHELVES.has(shelf) || PHYSICAL_RE.test(text);
  return d && p ? 'Both' : d ? 'Digital' : p ? 'Physical' : 'Not stated';
}
const EDITION_RE: [RegExp, string][] = [[/\b4k\b|ultra hd/i, '4K'], [/blu-?ray/i, 'Blu-ray'], [/\bdvd\b/i, 'DVD'], [/laserdisc/i, 'Laserdisc'], [/\bvhs\b/i, 'VHS'], [/\bvinyl\b|\blp\b/i, 'Vinyl'], [/\bcd\b/i, 'CD'], [/cassette/i, 'Cassette'], [/e-?book|kindle/i, 'E-book'], [/audiobook|audible/i, 'Audiobook'], [/download|digital/i, 'Download'], [/hardcover/i, 'Hardcover'], [/paperback/i, 'Paperback']];

/** Legacy: the category a later work belongs to, by record type. */
const LEGACY_CAT_OF: Record<string, string> = { episodes: 'Television', series: 'Television', television: 'Television', films: 'Movies', songs: 'Music', radio: 'Radio', podcasts: 'Podcasts', books: 'Books', comics: 'Comics', magazines: 'Magazines', essays: 'Essays', works: 'Other' };
const targetKey = (e: Entry) => { const m = e.href?.match(/^\/(\w+)\/([^/#]+)/); return m ? `${m[1]}/${m[2]}` : e.key; };
/** The 22 kinds of link (plan section 5), from the connection's own kind. */
const LINK_KIND: Record<string, string> = { 'official-adaptation': 'Adaptations', remake: 'Remakes', homage: 'Homages', parody: 'Parodies', reference: 'References', 'lyric-mention': 'Lyric mentions', quotation: 'Quotations', 'easter-egg': 'Easter eggs', 'inspired-by': 'Inspired by', compared: 'Compared to' };
const EVIDENCE: Record<string, string> = { 'confirmed-by-creator': 'Confirmed by its makers', documented: 'Documented', 'fan-noted': 'Noted by fans' };
const EVIDENCE_RANK: Record<string, number> = { 'Confirmed by its makers': 3, Documented: 2, 'Noted by fans': 1 };

// The games played on this site itself (Play). Made by this site, so unofficial.
const SITE_GAMES: [string, string, string, string][] = [
  ['quiz', 'Twilight Zone trivia quiz', '/quiz/', 'Ten questions a round, drawn from the episode pages of this site.'],
  ['degrees', 'Six Degrees of The Twilight Zone', '/degrees/', "Link any two people through the episodes they made together, from this site's credits."],
  ['guess', 'Guess the episode', '/guess/', 'Six clues, the hardest first, and a new episode every day, from the episode pages of this site.'],
  ['marathon', "New Year's marathon planner", '/marathon/', 'Pick the episode that ends at midnight and get a program to print, with the time to press play.'],
  ['finder', 'Episode finder', '/finder/', "Answer a few questions and get the episodes that fit, from this site's episode records."],
  ['today', 'Episode of the day', '/today/', 'A different episode for every day of the year, with what happened on that date.'],
];

type Fill = { v?: Record<string, string | string[] | undefined>; o?: Record<string, string | number | undefined>; l?: Record<string, [string, string] | undefined> };
class Builder {
  rows = new Map<string, Row>();
  add(e: { key: string; title: string; href?: string; external?: boolean; sort: string; why?: string; desc?: string; meta?: string; official?: boolean }, f: Fill = {}) {
    let r = this.rows.get(e.key);
    if (!r) {
      // A title in another script (Сумеречная зона) has nothing to file under A to Z: it goes after Z.
      r = { key: e.key, t: e.title, s: /[a-z0-9]/.test(e.sort) ? e.sort : `\uffff${e.title}`, v: {}, o: {}, l: {} };
      if (e.href) r.h = e.href;
      if (e.external) r.x = 1;
      // Why the row is here: the record's stated connection or description; failing those, its line of facts.
      const why = clip(e.why ?? e.desc) ?? clip(e.meta); if (why) r.r = why;
      if (e.official !== undefined) r.v.off = [e.official ? OFFICIAL.official : OFFICIAL.unofficial];
      this.rows.set(e.key, r);
    }
    for (const [k, x] of Object.entries(f.v ?? {})) for (const s of list(x)) { const l = (r.v[k] ??= []); if (!l.includes(s)) l.push(s); }
    for (const [k, x] of Object.entries(f.o ?? {})) if (x !== undefined && x !== '' && r.o[k] === undefined) r.o[k] = x;
    for (const [k, x] of Object.entries(f.l ?? {})) if (x && !r.l[k]) r.l[k] = x;
    return r;
  }
}

const shelvesOf = (c: CatInfo, keep?: string[] | null) => c.subs.filter((s) => (!keep || keep.includes(s.slug)) && s.entries.length);
export const tableFile = (key: string) => `/tables/${key.replace('/', '-')}.json`;
const off: Col = { key: 'off', label: 'Official', filter: true, narrow: true };
const WATCH: [string, string][] = [['watched', 'Watched'], ['later', 'Want to watch']];
const READ: [string, string][] = [['watched', 'Read'], ['later', 'Want to read']];
const HEARD: [string, string][] = [['watched', 'Heard']];

let cache: Map<string, Table> | undefined;
export async function groupTables(): Promise<Map<string, Table>> {
  if (cache) return cache;
  const cats = await catalog();
  const R = await records();
  const get = (slug: string) => cats.get(slug)!;
  const rec = (e: Entry) => R.get(baseKey(e.key));
  const out = new Map<string, Table>();
  const finish = (key: string, title: string, noun: string, b: Builder, cols: Col[], extra: Partial<Table> = {}) => {
    const rows = [...b.rows.values()].sort((a, z) => a.s.localeCompare(z.s));
    const options: Record<string, string[]> = {};
    for (const c of cols) {
      if (!c.filter) continue;
      const vals = [...new Set(rows.flatMap((r) => r.v[c.key] ?? []))];
      options[c.key] = c.key === 'off' ? Object.values(OFFICIAL).filter((o) => vals.includes(o)) : vals.sort((a, z) => sortKey(a.replace(/^["“]/, '')).localeCompare(sortKey(z.replace(/^["“]/, ''))));
    }
    // A column nothing fills, or a filter with one value for every row, tells nothing: leave it out.
    const keep = cols.filter((c) => {
      const filled = rows.some((r) => r.v[c.key]?.length || r.o[c.key] !== undefined || r.l[c.key]);
      if (!filled) return false;
      if (c.filter && c.show === false) return (options[c.key]?.length ?? 0) > 1;
      if (c.key === 'off') return (options.off?.length ?? 0) > 1;
      return true;
    });
    out.set(key, { key, file: tableFile(key), slug: key, title, noun, cols: keep, rows, options, def: { key: 't', dir: 1 }, actions: [], ...extra });
  };
  const people = await allPeople();
  canon = new Map([...people.values()].map((p) => [p.slug, p.name]));

  // ---------- Discover ----------
  {
    // Organizations: kind is the record's own kind (each separate), founded, ended, where, parent, how many records.
    const c = get('organizations'); const b = new Builder();
    const ent = new Map((await entityRows('organizations')).map((r) => [r.key, r]));
    const KIND: Record<string, string> = { 'production-company': 'Production company', licensee: 'Product licensee', 'record-label': 'Record label', 'game-company': 'Game company', 'toy-company': 'Toy company', 'home-video': 'Home video label', 'award-body': 'Award body', 'fan-group': 'Fan club or community', 'auction-house': 'Auction house' };
    for (const s of shelvesOf(c)) for (const e of s.entries) {
      const d = rec(e)?.data ?? {};
      const story = STORY_ORG_LABEL[d.kind as keyof typeof STORY_ORG_LABEL];
      b.add(e, { v: { real: story ? 'In the stories' : 'Real', type: story ? ['in-story', STORY_ORG_TYPE[d.kind as keyof typeof STORY_ORG_TYPE]] : s.slug, kind: story ?? (d.kind ? KIND[d.kind] ?? human(d.kind) : s.title), where: d.location ? d.location.split(/,\s*/).pop() : undefined, parent: d.parent },
        o: { founded: iso(d.founded), n: ent.get(e.key)?.records } });
    }
    // Places in the stories that are organizations too (the Dansburg Courier, Rock Spring School) keep their place page.
    for (const e of get('places').subs.find((x) => x.slug === 'in-story')?.entries ?? []) {
      const d = rec(e)?.data ?? {}; const k = d.organization_kind as keyof typeof STORY_ORG_LABEL | undefined;
      if (k) b.add({ ...e, official: undefined }, { v: { real: 'In the stories', type: ['in-story', STORY_ORG_TYPE[k]], kind: STORY_ORG_LABEL[k] }, o: { n: d.episodes?.length || d.filmed?.length || undefined } });
    }
    finish('organizations', 'Organizations', 'organizations', b, [
      { key: 'real', label: 'Real or in a story', filter: true, narrow: true },
      { key: 'kind', label: 'Kind', filter: true }, { key: 'founded', label: 'Founded', sort: 'date', narrow: true }, { key: 'where', label: 'Based in', filter: true, narrow: true },
      { key: 'parent', label: 'Part of', narrow: true }, { key: 'n', label: 'Records', sort: 'num', narrow: true, first: 'desc' }, off], { first: 'Name' });
  }
  {
    // People: real people, characters and fans in one table, by surname; roles each separate; where they appear.
    const c = get('people'); const b = new Builder();
    const ent = new Map((await entityRows('people')).map((r) => [r.key, r]));
    const SHELF_ROLE: Record<string, string[]> = { actors: ['Actor'], artists: ['Artist'], composers: ['Composer'], crew: ['Crew'], directors: ['Director'], 'game-makers': ['Game maker'], family: ['Family'], fans: ['Fan'], 'inspired-creators': ['Creator it inspired'], 'narrators-hosts': [], producers: ['Producer'], 'scholars-historians': [], 'voice-actors': ['Voice actor'], writers: ['Writer'] };
    // Characters have their own table, after People (Adam, 2026-11-29).
    for (const s of shelvesOf(c)) for (const e of s.entries.filter((x) => !x.key.startsWith('characters/'))) {
      const isChar = false;
      const p = people.get(e.key.replace(/^people\//, ''));
      const d = rec(e)?.data ?? p?.record?.data ?? {};
      const roles = new Set<string>(SHELF_ROLE[s.slug] ?? []);
      for (const cr of p?.credits ?? []) { const r = BROAD_ROLE[cr.role] ?? cr.role; if (/^(Actor|Voice actor|Writer|Director|Producer|Composer|Narrator|Host)$/.test(r)) roles.add(r); }
      for (const r of list(d.roles)) { const x = r.toLowerCase(); for (const [re, v] of [[/narrat/, 'Narrator'], [/host/, 'Host'], [/scholar|professor|academic/, 'Scholar'], [/historian/, 'Historian'], [/illustrat/, 'Illustrator'], [/artist|painter/, 'Artist']] as [RegExp, string][]) if (re.test(x)) roles.add(v); }
      if (s.slug === 'narrators-hosts' && !roles.has('Narrator') && !roles.has('Host')) roles.add('Narrator or host');
      if (s.slug === 'scholars-historians' && !roles.has('Scholar') && !roles.has('Historian')) roles.add('Scholar or historian');
      const er = ent.get(e.key);
      const APPEARS: Record<string, string> = { episodes: 'Television', films: 'Movies', radio: 'Radio', comics: 'Read' };
      const charWhere = isChar ? [...new Set(list(d.appears_in).map((x) => (/^\d{4}\//.test(x) ? 'Television' : APPEARS[x.split('/')[0]])).filter(Boolean))] : [];
      // The type pages this person is on: the shelf, and every job the credits and the record name (decision 0026).
      const types = new Set<string>([s.slug]);
      for (const r of roles) { const t = ({ Actor: 'actors', 'Voice actor': 'voice-actors', Writer: 'writers', Director: 'directors', Producer: 'producers', Composer: 'composers', Narrator: 'narrators-hosts', Host: 'narrators-hosts', Artist: 'artists', Illustrator: 'artists' } as Record<string, string>)[r]; if (t) types.add(t); }
      const said = [...list(d.roles), ...(p?.credits ?? []).map((x) => x.role)].map((x) => x.toLowerCase());
      if (said.some((x) => /^(series )?creator$|^developer\b|showrunner/.test(x)) && !types.has('game-makers')) types.add('creators-showrunners');
      if (said.some((x) => /cinematographer|director of photography/.test(x))) types.add('cinematographers');
      if (said.some((x) => /^(musician|singer|bandleader|theme music)\b/.test(x))) types.add('musicians');
      if (types.size > 1) types.delete('other-people');
      b.add(e, { v: { type: [...types], kind: isChar ? 'Character' : s.slug === 'fans' ? 'Fan' : 'Real person', role: isChar ? [] : [...roles], where: isChar ? charWhere : er?.where.filter((w) => !w.slug.includes('/') && w.slug !== 'people').map((w) => ({ 'Legacy by relationship': 'Legacy', Reading: 'Read' } as Record<string, string>)[w.title] ?? w.title) },
        o: { born: iso(d.born), died: iso(d.died), n: isChar ? undefined : er?.records } });
    }
    finish('people', 'People', 'people', b, [
      { key: 'kind', label: 'Kind', filter: true, narrow: true }, { key: 'role', label: 'Roles', filter: true }, { key: 'where', label: 'Appears in', filter: true },
      { key: 'born', label: 'Born', sort: 'date', narrow: true }, { key: 'died', label: 'Died', sort: 'date', narrow: true }, { key: 'n', label: 'Credits', sort: 'num', narrow: true, first: 'desc' }], { first: 'Name' });
  }
  {
    // Characters: what kind of being, who played them, where they appear and how often (Adam, 2026-11-29).
    const b = new Builder();
    const KIND: Record<string, string> = { human: 'Human', alien: 'Alien', robot: 'Robot or machine', supernatural: 'Supernatural being', animal: 'Animal', object: 'Object', other: 'Other' };
    const titleAt = (x: string) => (/^\d{4}\//.test(x) ? R.get(`episodes/${x}`)?.data.title : R.get(x)?.data.title) as string | undefined;
    const whereOf = (x: string) => (/^\d{4}\//.test(x) ? SERIES_SHORT[x.slice(0, 4)] : ({ films: 'Movies', radio: 'Radio', comics: 'Comics' } as Record<string, string>)[x.split('/')[0]]);
    for (const e of get('people').subs.find((x) => x.slug === 'characters')?.entries ?? []) {
      const d = rec(e)?.data ?? {};
      const at = list(d.appears_in);
      b.add(e, { v: { type: CHARACTER_TYPE[d.kind as keyof typeof CHARACTER_TYPE] ?? 'others', kind: KIND[d.kind] ?? 'Other', played: list(d.played_by), where: [...new Set(at.map(whereOf).filter(Boolean) as string[])], first: at.map(titleAt).filter(Boolean).slice(0, 3) as string[] },
        o: { n: at.length || undefined } });
    }
    finish('characters', 'Characters', 'characters', b, [
      { key: 'kind', label: 'Kind', filter: true, narrow: true }, { key: 'played', label: 'Played by', filter: true }, { key: 'first', label: 'Appears in' },
      { key: 'where', label: 'Series or medium', filter: true, narrow: true }, { key: 'n', label: 'Appearances', sort: 'num', narrow: true, first: 'desc' }], { first: 'Character' });
  }
  {
    // Places: kind, city, region, country, status, how many episodes and films were made there, its map.
    const c = get('places'); const b = new Builder();
    const KIND: Record<string, string> = { 'backlot-set': 'Set or backlot', 'filming-location': 'Filming location', 'serling-place': "Rod Serling's place", attraction: 'Attraction', 'museum-exhibit': 'Museum or exhibit', memorial: 'Memorial', archive: 'Archive', 'event-venue': 'Venue', 'in-story': 'Setting in a story' };
    for (const s of shelvesOf(c)) for (const e of s.entries) {
      const d = rec(e)?.data ?? {};
      const status = d.closed ? 'Closed' : /demolish/i.test(d.status ?? '') ? 'Demolished' : /closed/i.test(d.status ?? '') ? 'Closed' : d.kind === 'in-story' ? undefined : d.status ? 'Open' : undefined;
      const setting = d.kind === 'in-story' ? (d.setting as keyof typeof SETTING_LABEL | undefined) : undefined;
      b.add(e, { v: { real: d.kind === 'in-story' ? 'In the stories' : 'Real', type: setting ? ['in-story', SETTING_TYPE[setting]] : s.slug, kind: setting ? SETTING_LABEL[setting] : d.kind ? KIND[d.kind] : s.title, city: d.city, region: d.region, country: d.country, status },
        o: { country: d.country, n: (d.kind === 'in-story' ? Math.max(d.filmed?.length ?? 0, d.episodes?.length ?? 0) : d.filmed?.length ?? 0) || undefined },
        l: { map: d.lat != null && d.lng != null ? ['Map', `/map/#${e.key.split('/').pop()}`] : undefined } });
    }
    finish('places', 'Places', 'places', b, [
      { key: 'real', label: 'Real or in a story', filter: true, narrow: true },
      { key: 'kind', label: 'Kind', filter: true }, { key: 'city', label: 'City', narrow: true }, { key: 'region', label: 'State or region', filter: true, narrow: true },
      { key: 'country', label: 'Country', filter: true, sort: 'text', narrow: true }, { key: 'status', label: 'Status', filter: true, narrow: true },
      { key: 'n', label: 'Episodes and films', sort: 'num', narrow: true, first: 'desc' }, { key: 'map', label: 'Map', link: true, narrow: true }], { first: 'Name' });
  }
  {
    // Events: by date, because order is the point. Each kind separate.
    const c = get('events'); const b = new Builder();
    const today = new Date().toISOString().slice(0, 10);
    const KIND_OF: Record<string, string> = { SerlingFest: 'Festival', 'Film festivals': 'Festival', 'Anniversaries and days': 'Anniversary', 'TV marathons': 'Marathon', Screenings: 'Screening', 'Twilight Zone conventions': 'Convention', 'Conferences and symposia': 'Conference', 'Panels and salutes': 'Panel', 'Museum exhibits': 'Exhibition', 'Art exhibitions': 'Exhibition', 'Emmy Awards': 'Award', 'Hugo Awards': 'Award', 'Other awards and honors': 'Honor', 'Halls of fame and rankings': 'Ranking', Memorials: 'Memorial' };
    const SHELF_KIND: Record<string, string> = { premieres: 'Premiere', 'production-history': 'Production or broadcast milestone', 'serling-life': "Rod Serling's life", legal: 'Trial, lawsuit or rights', exhibitions: 'Exhibition', conventions: 'Convention', 'other-events': 'Other event', upcoming: 'Coming up' };
    for (const s of shelvesOf(c)) for (const e of s.entries) {
      const d = rec(e)?.data ?? {};
      const date = iso(e.key.match(/#history:([^:]+)/)?.[1]) ?? iso(d.details?.date ?? d.year ?? e.meta);
      const kind = (e.group && KIND_OF[e.group]) ?? SHELF_KIND[s.slug] ?? s.title;
      b.add(e, { v: { kind: kind === 'Coming up' ? undefined : kind, place: d.details?.location ?? d.details?.venue, series: e.group && SERIES[e.group.match(/\((\d{4})\)/)?.[1] ?? ''], status: s.slug === 'upcoming' || (date && date > today) ? 'Coming up' : 'Past' },
        o: { date } });
    }
    finish('events', 'Events', 'events', b, [
      { key: 'date', label: 'Date', sort: 'date', narrow: true }, { key: 'kind', label: 'Kind', filter: true }, { key: 'place', label: 'Place', narrow: true },
      { key: 'series', label: 'Series', filter: true, narrow: true }, { key: 'status', label: 'Coming up or past', filter: true, show: false }, off], { def: { key: 'date', dir: 1 }, first: 'Event' });
  }

  // ---------- The types under People, Characters, Places and Organizations (decision 0026) ----------
  for (const [dir, D] of Object.entries(DIRECTORIES)) {
    const parent = out.get(dir)!;
    for (const T of D.types as { slug: string; title: string; credits?: string[]; story?: boolean }[]) {
      const b = new Builder();
      for (let r of parent.rows) {
        if (!r.v.type?.includes(T.slug)) continue;
        const v = { ...r.v };
        if (dir === 'people') {
          // The works beside each name: the credits this type is about, each with the part played; all of them if none are.
          const cs = (people.get(r.key.replace(/^people\//, ''))?.credits ?? []).map((c) => ({ c, r: parseRole(c.role) }));
          const mine = T.credits?.length ? cs.filter(({ c, r: x }) => T.credits!.some((k) => (BROAD_ROLE[c.role] ?? x.label) === k || x.label.includes(k))) : cs;
          const works = new Map<string, Set<string>>();
          for (const { c, r: x } of mine.length ? mine : cs) {
            // A record's own credit list says "series", "Seasons 1–2" or "43 episodes": name the show.
            const name = c.detail && /^(series\b|seasons?\b|\d+ (episodes|issues))/i.test(c.title) ? c.detail : c.title;
            const parts = works.get(name) ?? new Set<string>(); const part = x.character ?? c.part; if (part) parts.add(part); works.set(name, parts); }
          const shown = [...works].slice(0, 6).map(([t, parts]) => (parts.size ? `${t} (${[...parts].join(', ')})` : t));
          if (shown.length) v.known = [shown.join('; ') + (works.size > 6 ? `; and ${works.size - 6} more` : '')];
          if (mine.length) r = { ...r, o: { ...r.o, n: works.size } };
        }
        b.rows.set(r.key, { ...r, v });
      }
      if (!b.rows.size) continue;
      const cols = dir === 'people' ? [{ key: 'known', label: 'Credits here' }, ...parent.cols.filter((c) => !['kind', 'where'].includes(c.key))] : parent.cols;
      // A column whose filter has one value for every row says nothing on its own type's page.
      const same = (k: string) => { const vals = new Set([...b.rows.values()].map((r) => (r.v[k] ?? []).join('|'))); return vals.size < 2; };
      finish(`${dir}/${T.slug}`, T.title, D.noun, b, cols.filter((c) => !(c.filter && same(c.key))) as Col[], { first: parent.first });
    }
  }

  // ---------- View ----------
  {
    // Television: every series, episode, segment and show; season and episode sort in air order.
    const c = get('series'); const b = new Builder();
    const KIND: Record<string, string> = { 'tv-series': 'Series', 'web-series': 'Series', 'tv-episode': 'Episode', 'tv-segment': 'Segment', sketch: 'Sketch', pilot: 'Pilot', special: 'Special', 'tv-film': 'TV film', unproduced: 'Unmade', film: 'TV film', documentary: 'Special' };
    const SHELF_SERIES: Record<string, string> = { anthologies: 'Fellow anthologies', homages: 'Other shows', 'serling-series': "Rod Serling's other series" };
    for (const s of shelvesOf(c)) for (const e of s.entries) {
      const r = rec(e); const d = r?.data ?? {};
      const isEp = r?.col === 'episodes';
      const intl = e.key.includes('#intl:');
      // Titles abroad are content about a series or the movie, shown on its page, not rows of their own (Adam, 2026-11-29).
      if (intl) continue;
      const series = isEp ? SERIES_SHORT[d.series] : intl ? (SERIES_SHORT[e.group?.match(/^The Twilight Zone \((\d{4})/)?.[1] ?? ''] ?? e.group) : r?.col === 'series' ? SERIES_SHORT[r.id] ?? d.title : e.key.startsWith('night-gallery') || /night gallery/i.test(d.parent_series ?? '') ? 'Night Gallery' : SHELF_SERIES[s.slug] ?? (s.slug === 'twilight-zone' ? 'The Twilight Zone' : d.parent_series ?? e.group);
      const type = isEp ? (/[a-z]$/i.test(String(d.episode)) ? 'Segment' : 'Episode') : intl ? 'Title abroad' : r?.col === 'series' ? 'Series' : KIND[d.kind] ?? (s.slug === 'pilots-unmade' ? 'Pilot or unmade' : undefined);
      const epNum = isEp ? parseInt(String(d.episode), 10) : undefined;
      const watch = isEp ? watchFor({ series: d.series }) : r?.col === 'series' ? watchFor({ series: r.id }) : r?.col === 'films' && (d.kind === 'tv-series' || d.parent_series) ? watchFor({ show: d.parent_series ?? d.title }) : undefined;
      const themes = isEp ? themesOfTags(d.themes).map((t) => THEME.get(t)?.label).filter(Boolean) as string[] : [];
      // The four series file under T like everything else, not first (Adam, 2026-11-29: A to Z everywhere).
      b.add(r?.col === 'series' ? { ...e, sort: sortKey(e.title) } : e, { v: { series, type, writer: who(d.writers), director: who(d.directors), theme: themes, se: isEp ? `S${d.season} E${d.episode}` : undefined },
        o: { se: isEp ? `${d.series}-${String(d.season).padStart(2, '0')}-${String(epNum).padStart(3, '0')}${String(d.episode).replace(/^\d+/, '')}` : undefined, aired: iso(d.air_date ?? d.release_date ?? d.years), runtime: d.runtime_min },
        l: { watch: watch ? [watchShort(watch.w) ?? 'Find where to watch', watch.w?.justwatch ?? watch.search.justwatch] : undefined } });
    }
    finish('series', 'Television', 'entries', b, [
      { key: 'series', label: 'Series', filter: true }, { key: 'type', label: 'Type', filter: true, narrow: true }, { key: 'se', label: 'Season and episode', sort: 'text', narrow: true },
      { key: 'aired', label: 'First aired', sort: 'date', narrow: true }, { key: 'writer', label: 'Writer', filter: true }, { key: 'director', label: 'Director', filter: true },
      { key: 'theme', label: 'Theme', filter: true, show: false }, { key: 'watch', label: 'Where to watch', link: true }, off], { actions: WATCH });
  }
  {
    // Movies: kind, year, director, writer, Serling's part, its tie to the show, runtime, where to watch.
    const c = get('movies'); const b = new Builder();
    const KIND: Record<string, string> = { film: 'Feature film', 'tv-film': 'TV film', documentary: 'Documentary', short: 'Short', special: 'Special', 'music-video': 'Music video', unproduced: 'Unmade', pilot: 'Pilot', commercial: 'Commercial' };
    const ROLE: Record<string, string> = { written: 'Wrote it', 'from-his-work': 'From his work', narrated: 'Narrated', appeared: 'Appeared' };
    const TIE: Record<string, string> = { 'twilight-zone-films': 'Twilight Zone film', 'rod-serling-films': "Rod Serling's film", 'tz-makers': 'By Twilight Zone makers', 'linked-films': 'Linked to the show', documentaries: 'Documentary about it', 'unmade-projects': 'Unmade project' };
    for (const s of shelvesOf(c)) for (const e of s.entries) {
      const r = rec(e); const d = r?.data ?? {};
      const w = r?.col === 'films' ? watchFor({ slug: r.id, name: d.title }) : undefined;
      b.add(e, { v: { kind: KIND[d.kind] ?? human(d.kind), director: who(d.directors), writer: who(d.writers), serling: ROLE[d.serling_role], tie: TIE[s.slug] ?? s.title },
        o: { year: yearIn(d.release_date ?? e.meta), runtime: d.runtime_min },
        l: { watch: w ? [watchShort(w.w) ?? 'Find where to watch', w.w?.justwatch ?? w.search.justwatch] : undefined } });
    }
    finish('movies', 'Movies', 'films', b, [
      { key: 'kind', label: 'Kind', filter: true, narrow: true }, { key: 'year', label: 'Year', sort: 'date', narrow: true }, { key: 'director', label: 'Director', filter: true },
      { key: 'writer', label: 'Writer', filter: true }, { key: 'serling', label: "Serling's part", filter: true, narrow: true }, { key: 'tie', label: 'Tie to the show', filter: true },
      { key: 'runtime', label: 'Minutes', sort: 'num', narrow: true }, { key: 'watch', label: 'Where to watch', link: true }, off], { actions: WATCH });
  }
  {
    // Stage: kind (each separate), company or theater, city, year.
    const c = get('stage'); const b = new Builder();
    const SHELF: Record<string, string> = { 'the-play': 'The play', 'episode-stagings': 'Staging of an episode', 'serling-on-stage': "Rod Serling's stage work", 'live-readings': 'Live reading or radio-style show' };
    for (const s of shelvesOf(c)) for (const e of s.entries) {
      const d = rec(e)?.data ?? {};
      const kind = s.slug === 'parodies' ? (/tribute/i.test(`${e.title} ${d.subtype ?? ''} ${d.description ?? ''}`) && !/parod/i.test(`${d.subtype ?? ''}`) ? 'Tribute' : 'Parody') : SHELF[s.slug] ?? s.title;
      b.add(e, { v: { kind, company: d.details?.company ?? d.details?.theater ?? d.publisher ?? d.creator, city: d.details?.city ?? d.details?.location },
        o: { year: yearIn(d.year ?? e.meta) } });
    }
    finish('stage', 'Stage', 'productions', b, [
      { key: 'kind', label: 'Kind', filter: true }, { key: 'company', label: 'Company or theater', filter: true }, { key: 'city', label: 'City', filter: true, narrow: true },
      { key: 'year', label: 'Year', sort: 'date', narrow: true }, off]);
  }
  {
    // Artwork: kind, artist, year, the show it belongs to, what it was made for (Artwork plan, 2026-12-04, section 5).
    const c = get('artwork'); const b = new Builder();
    const SHELF: Record<string, string> = { 'night-gallery-paintings': 'Night Gallery painting', 'title-design': 'Title design', 'other-artwork': 'Other artwork' };
    const GROUP_KIND: Record<string, string> = { Comics: 'Comic cover', Magazines: 'Magazine cover', Books: 'Book cover', 'About the paintings': 'Book about the paintings', 'Paintings for the syndicated episodes': 'Night Gallery painting', 'The gallery sculptures': 'Night Gallery sculpture', 'Make-up and effects': 'Make-up', 'Production design and art direction': 'Production design', 'Matte paintings': 'Matte painting', 'Public art and memorials': 'Public art', 'Portraits and caricatures': 'Portrait or caricature' };
    // Which show a piece belongs to: the record's own `details.show`, else what its shelf, group or title says.
    const SHOWS: [RegExp, string][] = [[/night gallery/i, 'Night Gallery'], [/the movie|\b1983\b/i, 'Twilight Zone: The Movie (1983)'], [/\(1985|1985-|\b1985\b series/i, 'The Twilight Zone (1985)'], [/\(2002|2002-|upn/i, 'The Twilight Zone (2002)'], [/\(2019|2019|2020|season 2 art|cbs all access/i, 'The Twilight Zone (2019)'], [/tuttle|\(1959|1959|season 1 opening|seasons? \d/i, 'The Twilight Zone (1959)']];
    const showOf = (e: Entry, d: any, slug: string): string | undefined => {
      if (d.details?.show) return String(d.details.show);
      if (slug === 'night-gallery-paintings') return 'Night Gallery';
      if (slug === 'covers') return e.group === 'Magazines' ? (/twilight zone magazine|night cry/i.test(`${e.title} ${d.magazine ?? ''}`) ? 'Twilight Zone Magazine' : 'Magazines') : e.group === 'Books' ? 'Books' : 'Comics';
      const t = `${e.title} ${d.details?.series ?? ''} ${d.details?.for ?? ''}`;
      if (/rod serling/i.test(e.title) && !/twilight zone \(|night gallery/i.test(e.title)) return 'Rod Serling';
      return SHOWS.find(([re]) => re.test(t))?.[1];
    };
    for (const s of shelvesOf(c)) for (const e of s.entries) {
      const r = rec(e); const d = r?.data ?? {};
      const kind = GROUP_KIND[e.group ?? ''] ?? (s.slug === 'covers' ? 'Comic cover' : s.slug === 'production-design' ? 'Make-up' : s.slug === 'art-illustration' ? (/illustrat/i.test(`${d.subtype ?? ''} ${e.title}`) ? 'Illustration' : 'Art') : SHELF[s.slug] ?? s.title);
      // Cover rows from Comics and Magazines name the artist in their meta; artwork records name them in `creator`.
      const fromMeta = s.slug === 'covers' ? e.meta?.match(/cover by ([^·]+)/)?.[1]?.split(/,\s*/) : undefined;
      const artist = (fromMeta?.length ? fromMeta : list(d.creator).flatMap((x) => x.split(/;\s*/))).map((x) => x.trim()).filter(Boolean);
      const madeFor = d.details?.for ?? d.details?.segment ?? (s.slug === 'covers' && r?.col !== 'works' ? e.title.replace(/^Cover: /, '') : undefined);
      b.add(e, { v: { kind, artist, show: showOf(e, d, s.slug), for: madeFor },
        o: { artist: artist[0] ? sortKey(artist[0]) : undefined, year: yearIn(d.year ?? d.cover_date ?? d.opened ?? e.meta) } });
    }
    finish('artwork', 'Artwork', 'works of art', b, [
      { key: 'kind', label: 'Kind', filter: true }, { key: 'artist', label: 'Artist', filter: true, sort: 'text' }, { key: 'year', label: 'Year', sort: 'date', narrow: true },
      { key: 'show', label: 'Show', filter: true }, { key: 'for', label: 'Made for' }, off]);
  }

  // ---------- Listen ----------
  {
    const c = get('music'); const b = new Builder();
    const SUB: Record<string, string> = { 'main-title': 'Main title theme', sample: 'Sample', tribute: 'Song about the show', 'title-reference': 'Song named after it' };
    for (const s of shelvesOf(c)) for (const e of s.entries) {
      const r = rec(e); const d = r?.data ?? {};
      const kind = s.slug === 'theme' ? 'Main title theme' : s.slug === 'soundtracks' ? (/album|lp|cd|soundtrack/i.test(`${e.title} ${d.subtype ?? ''}`) ? 'Soundtrack album' : 'Score') : s.slug === 'covers-samples' ? (d.subtype === 'sample' || /sampl/i.test(`${e.why ?? ''} ${d.description ?? ''}`) ? 'Sample' : 'Cover') : s.slug === 'songs-mention' ? (d.tz_connection === 'lyric-mention' ? 'Lyric mention' : d.tz_connection === 'unclassified' ? 'Not yet checked' : 'Phrase only') : s.slug === 'songs-about' ? SUB[d.subtype] ?? 'Song about the show' : s.slug === 'music-videos' ? 'Music video' : s.title;
      b.add(e, { v: { artist: d.artist ?? d.creator, kind, series: e.group && SERIES[e.group.match(/\((\d{4})\)/)?.[1] ?? ''] ? SERIES[e.group.match(/\((\d{4})\)/)![1]] : e.group, album: d.album },
        o: { artist: d.artist ? sortKey(d.artist) : undefined, year: yearIn(d.year ?? e.meta) } });
    }
    finish('music', 'Music', 'pieces of music', b, [
      { key: 'artist', label: 'Artist', filter: true, sort: 'text' }, { key: 'kind', label: 'Kind', filter: true }, { key: 'series', label: 'Series', filter: true, narrow: true },
      { key: 'album', label: 'Album', narrow: true }, { key: 'year', label: 'Year', sort: 'date', narrow: true }, off], { actions: HEARD });
  }
  {
    const c = get('radio'); const b = new Builder();
    const SERIES_OF: Record<string, string> = { 'radio-dramas': 'The Twilight Zone Radio Dramas', 'original-stories': 'The Twilight Zone Radio Dramas', 'unmade-scripts': 'The Twilight Zone Radio Dramas', 'serling-radio': "Rod Serling's radio work", adaptations: 'Other adaptations', anthologies: 'Fellow anthologies', 'fan-audio': 'Fan and independent audio' };
    const ROLE: Record<string, string> = { wrote: 'Serling wrote it', acted: 'Serling acted', hosted: 'Serling hosted', unproduced: 'Serling wrote it, never produced' };
    for (const s of shelvesOf(c)) for (const e of s.entries) {
      const d = rec(e)?.data ?? {};
      const kind = s.slug === 'original-stories' ? 'Original radio story' : s.slug === 'unmade-scripts' ? 'Unmade script' : s.slug === 'fan-audio' ? 'Fan-made' : s.slug === 'anthologies' ? 'Fellow anthology' : d.serling_role ? ROLE[d.serling_role] : d.adapts_episode ? 'Adaptation of an episode' : d.subtype === 'audio-series' || /series/.test(e.key) ? 'Series' : 'Adaptation';
      const num = d.season != null ? `S${d.season} E${d.season_order ?? ''}`.trim() : d.volume != null ? `Vol. ${d.volume} no. ${d.volume_order ?? ''}`.trim() : undefined;
      b.add(e, { v: { series: SERIES_OF[s.slug] ?? s.title, num, star: d.voiced_by?.slice(0, 2), writer: [d.original_writer, d.adapted_by].filter(Boolean), kind },
        o: { num: d.season != null ? `${String(d.season).padStart(2, '0')}-${String(d.season_order ?? 0).padStart(3, '0')}` : d.volume != null ? `v${String(d.volume).padStart(3, '0')}-${String(d.volume_order ?? 0).padStart(3, '0')}` : undefined, date: iso(d.broadcast_date ?? d.volume_released ?? e.meta) },
        l: { adapts: d.adapts_episode ? ['The episode', `/episodes/${d.adapts_episode}/`] : undefined } });
    }
    finish('radio', 'Radio', 'radio entries', b, [
      { key: 'series', label: 'Series', filter: true }, { key: 'num', label: 'Number', sort: 'text', narrow: true }, { key: 'star', label: 'Star', filter: true },
      { key: 'adapts', label: 'Adapts', link: true, narrow: true }, { key: 'writer', label: 'Writer or adapter', filter: true }, { key: 'date', label: 'Released or broadcast', sort: 'date', narrow: true },
      { key: 'kind', label: 'Kind', filter: true }, off], { actions: HEARD });
  }
  {
    const c = get('podcasts'); const b = new Builder();
    const KIND: Record<string, string> = { podcast: 'Podcast', segment: 'Recurring segment', 'single-episode': 'Single episode', fiction: 'Fiction' };
    const COVERS: Record<string, string> = { '1959': 'The original series', '1985': 'The 1985 series', '2002': 'The 2002 series', '2019': 'The 2019 series', 'films/twilight-zone-the-movie': 'The 1983 movie', 'films/night-gallery': 'Night Gallery' };
    const SUBJ: Record<string, string> = { show: 'The original series', serling: 'Rod Serling', 'film-1983': 'The 1983 movie', 'night-gallery': 'Night Gallery', 'revival-2019': 'The 2019 series' };
    for (const s of shelvesOf(c)) for (const e of s.entries) {
      const d = rec(e)?.data ?? {};
      const covers = [...list(d.covers).map((x) => COVERS[x] ?? human(x.split('/').pop())), ...(d.subject ? [SUBJ[d.subject]] : [])];
      const latest = d.sources?.map((x: any) => x.note?.match(/to (\d{4}-\d\d-\d\d)/)?.[1]).find(Boolean);
      b.add(e, { v: { kind: KIND[d.kind ?? 'podcast'], covers, hosts: d.hosts, network: d.network, status: d.status === 'active' ? 'Active' : d.status === 'ended' ? 'Ended' : undefined },
        o: { started: iso(d.first_episode), eps: d.episode_count, latest },
        l: { feed: d.links?.rss ? ['Feed', d.links.rss] : undefined } });
    }
    finish('podcasts', 'Podcasts', 'podcasts', b, [
      { key: 'kind', label: 'Kind', filter: true, narrow: true }, { key: 'covers', label: 'Covers', filter: true }, { key: 'hosts', label: 'Hosts', filter: true },
      { key: 'network', label: 'Network', filter: true, narrow: true }, { key: 'started', label: 'Started', sort: 'date', narrow: true }, { key: 'eps', label: 'Episodes', sort: 'num', narrow: true, first: 'desc' },
      { key: 'latest', label: 'Latest episode', sort: 'date', narrow: true, first: 'desc' }, { key: 'status', label: 'Status', filter: true, narrow: true }, { key: 'feed', label: 'Feed', link: true, narrow: true }], { actions: HEARD });
  }
  {
    const c = get('lectures'); const b = new Builder();
    for (const s of shelvesOf(c)) for (const e of s.entries) {
      const r = rec(e); const d = r?.data ?? {};
      const kind = s.slug === 'academic' ? 'Talk about the show' : s.slug === 'classroom' ? (e.group === 'University and adult courses' ? 'University course' : 'School lesson') : e.group === 'Teaching' ? "Serling's teaching" : /speech|address|commencement/i.test(`${e.title} ${d.subtype ?? ''}`) ? 'Serling speech' : 'Serling lecture';
      // Lectures plan (2026-12-04): a shared talk lists every speaker (`details.with`), so each one filters to it.
      const speaker = r?.col === 'essays' ? d.authors : [...list(d.creator), ...String(d.details?.with ?? '').split(';').map((x) => x.trim()).filter(Boolean)];
      // Lectures plan (2026-12-04, D7): whether a reader can play or read the talk, from its media.
      const media: any[] = d.media ?? [];
      const archived = (m: any) => /catalogue|finding aid|not digiti|on.site|not online/i.test(`${m.title} ${m.note ?? ''}`);
      const recording = media.some((m) => m.type === 'video') ? 'Video' : media.some((m) => m.type === 'audio' && !archived(m)) ? 'Audio'
        : media.some((m) => m.type === 'transcript') || d.links?.online ? 'Transcript' : media.some(archived) ? 'Archive only' : 'None known';
      const place = R.get(String(d.details?.location ?? ''))?.data?.name;
      b.add(e, { v: { kind, speaker, where: d.details?.venue ?? place ?? d.details?.institution ?? d.publisher ?? d.published_in, recording },
        o: { date: iso(d.details?.date ?? d.year ?? d.published ?? e.meta) } });
    }
    finish('lectures', 'Lectures', 'lectures and lessons', b, [
      { key: 'kind', label: 'Kind', filter: true }, { key: 'speaker', label: 'Speaker', filter: true }, { key: 'where', label: 'Where', filter: true }, { key: 'recording', label: 'Recording', filter: true, narrow: true }, { key: 'date', label: 'Date', sort: 'date', narrow: true }], { actions: HEARD });
  }

  // ---------- Read: one table per format ----------
  const reading = get('reading');
  const topics = (b: Builder) => { for (const s of reading.subs.filter((x) => READ_COLLECTIONS.includes(x.slug))) for (const e of s.entries) if (b.rows.has(e.key)) b.add(e, { v: { coll: s.title } }); };
  const readRows = (slug: string, fill: (e: Entry, d: any, col?: string) => Fill) => { const b = new Builder(); for (const e of reading.subs.find((s) => s.slug === slug)?.entries ?? []) { const r = rec(e); b.add(e, fill(e, r?.data ?? {}, r?.col)); } topics(b); return b; };
  const topic: Col = { key: 'coll', label: 'Topic', filter: true, show: false };
  const by = (n?: unknown) => { const a = list(n)[0]; return a ? sortKey(a.split(/\s+/).pop() + ' ' + a) : undefined; };
  {
    const KIND: Record<string, string> = { interview: 'Interview', review: 'Review', article: 'Article', essay: 'Article' };
    // Articles plan (2026-12-02, D4, D5): what each article is about, from its `content_of` and `episodes`; obituaries by tag.
    const FAMILY = new Set(['people/rod-serling', 'people/anne-serling', 'people/jodi-serling', 'people/carol-serling']);
    const aboutOf = (e: Entry, d: any): string[] => {
      const out = new Set<string>();
      for (const r of [...list(d.content_of), ...list(d.episodes)]) {
        const [c, id] = [r.split('/')[0], r.split('/').slice(1).join('/')];
        if (SERIES_SHORT[c]) out.add(SERIES_SHORT[c]);
        else if (c === 'series' && SERIES_SHORT[id]) out.add(SERIES_SHORT[id]);
        else if (r === 'films/twilight-zone-the-movie') out.add('1983 film');
        else if (r === 'films/night-gallery' || /^films\/night-gallery/.test(r)) out.add('Night Gallery');
        else if (r === 'people/rod-serling') out.add('Rod Serling');
        else if (FAMILY.has(r)) out.add('The Serling family');
        else if (c === 'people') out.add('Cast and crew');
        else if (c === 'radio') out.add('Radio dramas');
        else if (c === 'films') out.add('Other screen work');
      }
      if (/Tower of Terror/i.test(`${e.title} ${d.description ?? ''}`)) out.add('Tower of Terror');
      return [...out].sort();
    };
    const b = readRows('articles', (e, d) => ({ v: { author: d.authors, pub: d.published_in, kind: list(d.tags).includes('obituary') ? 'Obituary' : KIND[d.kind] ?? (d.review_type ? 'Review' : 'Article'), about: aboutOf(e, d) }, o: { author: by(d.authors), pub: d.published_in ? sortKey(d.published_in) : undefined, date: iso(d.published ?? e.meta) } }));
    finish('reading/articles', READ_LABEL.articles, 'articles', b, [
      { key: 'author', label: 'Author', filter: true, sort: 'text' }, { key: 'pub', label: 'Publication', filter: true, sort: 'text' }, { key: 'date', label: 'Date', sort: 'date', narrow: true },
      { key: 'kind', label: 'Kind', filter: true, narrow: true }, { key: 'about', label: 'About', filter: true, narrow: true }, topic], { actions: READ });
  }
  {
    // "About" (Books plan, section 4): which show the book covers, from the episodes it names, else its title and group.
    const about = (e: Entry, d: any): string[] => {
      const out = new Set<string>();
      for (const r of list(d.episodes)) { const p = r.split('/')[0]; if (SERIES_SHORT[p]) out.add(SERIES_SHORT[p]); else if (p === 'films' && /twilight-zone-the-movie/.test(r)) out.add('1983 film'); }
      const t = `${e.title} ${e.group ?? ''}`;
      if (/Night Gallery/i.test(t)) out.add('Night Gallery');
      if (d.kind === 'accident' || /Twilight Zone: The Movie/i.test(e.title)) out.add('1983 film');
      if (/\b(80s|1985)\b/.test(e.title)) out.add('1985 series');
      if (/Rod Serling|Serling's/i.test(t) && !out.size) out.add('Rod Serling');
      if (!out.size && /Twilight Zone/i.test(t)) out.add('The Twilight Zone');
      return [...out];
    };
    const b = readRows('books', (e, d) => ({ v: { author: d.authors ?? d.creator, publisher: d.publisher, kind: human(d.kind), about: about(e, d), status: d.announced ? 'Announced' : undefined }, o: { author: by(d.authors ?? d.creator), year: yearIn(d.published ?? d.year ?? e.meta), pages: d.pages } }));
    finish('reading/books', READ_LABEL.books, 'books', b, [
      { key: 'author', label: 'Author', filter: true, sort: 'text' }, { key: 'year', label: 'Year', sort: 'date', narrow: true }, { key: 'kind', label: 'Kind', filter: true, narrow: true },
      { key: 'about', label: 'About', filter: true, narrow: true }, { key: 'publisher', label: 'Publisher', filter: true },
      { key: 'pages', label: 'Pages', sort: 'num', narrow: true, show: false }, { key: 'status', label: 'Status', filter: true, show: false }, topic, off], { actions: READ });
  }
  {
    // Comics plan (2026-12-02): publisher and kind as filters; country for editions published abroad.
    const b = readRows('comics', (e, d) => ({ v: { issue: d.order != null ? `No. ${d.order}` : undefined, series: d.series_name ?? d.publisher, publisher: d.publisher, kind: human(d.kind), country: d.country ?? 'United States', creators: list(d.creators).map((x) => x.replace(/\s*\(.*\)$/, '')), adapts: [...new Set([...list(d.episodes), ...list((d.contents ?? []).map((c: any) => c.episode).filter(Boolean))])].map((x) => SERIES[x.split('/')[0]] ? x.split('/')[1]?.replace(/-/g, ' ') : undefined).filter(Boolean) as string[] }, o: { issue: d.order != null ? `${sortKey(d.series_name ?? '')}-${String(d.order).padStart(4, '0')}` : undefined, date: iso(d.cover_date) } }));
    finish('reading/comics', READ_LABEL.comics, 'comics', b, [
      { key: 'series', label: 'Series', filter: true }, { key: 'issue', label: 'Issue order', sort: 'text', show: true, narrow: true }, { key: 'date', label: 'Cover date', sort: 'date', narrow: true },
      { key: 'publisher', label: 'Publisher', filter: true, show: false }, { key: 'kind', label: 'Kind', filter: true, narrow: true, show: false },
      { key: 'creators', label: 'Creators', filter: true }, { key: 'adapts', label: 'Adapts', filter: true, show: false }, { key: 'country', label: 'Country', filter: true, show: false }, topic, off], { actions: READ });
  }
  {
    const KIND: Record<string, string> = { essay: 'Essay', 'journal-article': 'Journal article', 'book-chapter': 'Book chapter', speech: 'Speech', review: 'Review', 'academic-thesis': 'Thesis', lecture: 'Lecture', interview: 'Interview', article: 'Article', script: 'Script' };
    // Essays plan (2026-12-02, section 4): "About" says which show a piece is about, from the episodes it names,
    // else from its title; "Serling" marks his own essays and printed speeches.
    const about = (e: Entry, d: any): string[] => {
      const out = new Set<string>();
      for (const r of list(d.episodes)) { const p = r.split('/')[0]; if (SERIES_SHORT[p]) out.add(SERIES_SHORT[p]); }
      const t = `${e.title} ${d.published_in ?? ''}`;
      if (/Night Gallery/i.test(t)) out.add('Night Gallery');
      if (/Twilight Zone: The Movie|Spielberg/i.test(t)) out.add('1983 film');
      if (/\(1985\)|1985 Twilight Zone|Wes Craven/i.test(t)) out.add('1985 series');
      if (/\b(2019|Peele)\b/.test(e.title)) out.add('2019 series');
      if (!out.size && /Rod Serling|Serling\b/i.test(e.title)) out.add('Rod Serling');
      if (!out.size && /Twilight Zone/i.test(t)) out.add('The Twilight Zone');
      return [...out];
    };
    // Lectures plan (2026-12-04, D2): a Serling speech kept as a talk record (works) names him as `creator`, not `authors`.
    const authorsOf = (d: any): string[] => (d.authors?.length ? d.authors : list(d.creator));
    const b = readRows('essays', (e, d) => ({ v: { author: authorsOf(d), pub: d.published_in ?? d.details?.venue, kind: d.authors?.length ? KIND[d.kind] : 'Speech', about: about(e, d), own: authorsOf(d).some((a) => /rod serling/i.test(a)) ? 'Rod Serling' : 'Others' }, o: { author: by(authorsOf(d)), year: yearIn(d.published ?? d.details?.date ?? d.year ?? e.meta) } }));
    finish('reading/essays', READ_LABEL.essays, 'essays', b, [
      { key: 'author', label: 'Author', filter: true, sort: 'text' }, { key: 'pub', label: 'Published in', filter: true }, { key: 'year', label: 'Year', sort: 'date', narrow: true },
      { key: 'kind', label: 'Kind', filter: true, narrow: true }, { key: 'about', label: 'About', filter: true, narrow: true },
      { key: 'own', label: 'Written by', filter: true, show: false }, topic], { actions: READ });
  }
  {
    // Magazines plan (2026-12-02): No. is the issue's own number within its magazine; Kind tells issues from specials,
    // the annual, other magazines' cover stories and the page for the magazine itself.
    const MAG_KIND: Record<string, string> = { issue: 'Issue', special: 'Special', annual: 'Annual', feature: 'Cover story', title: 'The magazine' };
    const b = readRows('magazines', (e, d) => ({ v: { issue: d.number != null ? `No. ${d.number}` : undefined, mag: d.magazine ?? e.group, editor: d.kind === 'title' ? undefined : d.editor, artist: d.cover_artist, mkind: MAG_KIND[d.kind ?? ''] ?? 'Cover story', ...(d.kind === 'title' ? { date: d.run } : {}) }, o: { issue: d.order != null ? `${sortKey(d.magazine ?? '')}-${String(Math.round((d.order ?? 0) * 10)).padStart(5, '0')}` : undefined, date: iso(d.cover_date) } }));
    finish('reading/magazines', READ_LABEL.magazines, 'magazine issues', b, [
      { key: 'mag', label: 'Magazine', filter: true }, { key: 'issue', label: 'No.', sort: 'text', narrow: true }, { key: 'date', label: 'Cover date', sort: 'date', narrow: true },
      { key: 'mkind', label: 'Kind', filter: true, narrow: true }, { key: 'editor', label: 'Editor', filter: true, narrow: true }, { key: 'artist', label: 'Cover artist', filter: true, narrow: true }, topic, off], { actions: READ });
  }
  {
    // Scripts plan (2026-12-02, section 4): one row per publication or holding. Show and Episodes come from the
    // scripts each row holds (a book's contents, a magazine's teleplays, an archive's holdings).
    const KIND: Record<string, string> = { scripts: 'Script book', play: 'Stage play', 'school-reader': 'School reader or anthology', teleplay: 'Single teleplay' };
    // Unmade Twilight Zone scripts (films records) count as the 1959 series; 'series/<year>' names a series itself.
    const UNMADE_TZ = /^films\/(.*-(unproduced|unmade)-tz|the-happy-place)$/;
    const SHOW_OF = (ref: string) => { const [p, q] = ref.split('/'); return SERIES_SHORT[p] ?? (p === 'series' ? SERIES_SHORT[q] : undefined) ?? (/^films\/night-gallery/.test(ref) ? 'Night Gallery' : /twilight-zone-the-movie/.test(ref) ? '1983 film' : UNMADE_TZ.test(ref) ? '1959 series' : p === 'films' ? "Serling's other work" : undefined); };
    const epTitle = new Map<string, string>(); for (const [k, r] of R) if (r.col === 'episodes') epTitle.set(r.id, r.data.title);
    const b = readRows('scripts', (e, d, col) => {
      const items: any[] = col === 'archives' ? d.holdings ?? [] : col === 'magazines' ? d.teleplays ?? [] : d.contents ?? [];
      const refs = [...new Set([...items.map((x) => x.episode).filter(Boolean), ...(col === 'books' ? list(d.episodes) : [])])] as string[];
      const unproduced = col === 'films' || /unproduced|unmade|never (made|filmed|produced)/i.test(`${d.kind ?? ''} ${(d.tags ?? []).join(' ')}`);
      const kind = col === 'archives' ? 'Archive' : col === 'magazines' ? 'Printed in a magazine' : unproduced ? 'Unproduced script' : KIND[d.kind] ?? 'Script book';
      const ORDER = ['1959 series', '1985 series', '2002 series', '2019 series', 'Night Gallery', '1983 film', "Serling's other work"];
      const shows = [...new Set(refs.map(SHOW_OF).filter(Boolean) as string[])].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
      if (!shows.length && /Night Gallery/i.test(e.title)) shows.push('Night Gallery');
      if (!shows.length && (col === 'films' || /Serling/i.test(`${list(d.authors ?? d.writers).join(' ')}`))) shows.push(col === 'films' && (UNMADE_TZ.test(e.key) || (d.categories ?? []).includes('series/pilots-unmade') || /twilight zone/i.test(`${d.summary ?? ''}`)) ? '1959 series' : "Serling's other work");
      // Writers: the scripts' own authors when the contents name them; else the book's authors, but only the first
      // for a collection, since the others are its editors (Albarella, Wiater, Anker, Conlon).
      const named = [...new Set(items.flatMap((x) => list(x.author ?? x.writer)))] as string[];
      const authors = list(d.authors ?? d.creator) as string[];
      const writer = col === 'archives' ? undefined : named.length ? named : col === 'magazines' ? undefined : col === 'films' ? d.writers : d.kind === 'teleplay' ? authors : authors.slice(0, 1);
      const where = col === 'archives' ? d.institution : col === 'magazines' ? d.magazine : col === 'films' ? undefined : d.publisher;
      return {
        v: { writer, kind, show: shows, where, eps: refs.map((r) => epTitle.get(r)).filter(Boolean) as string[] },
        o: { writer: by(writer), year: yearIn(col === 'magazines' ? d.cover_date : col === 'archives' ? d.dates : d.published ?? d.release_date ?? e.meta), n: (col === 'archives' ? items.filter((x) => x.where || x.episode).length : items.length) || (col === 'films' ? 1 : undefined) },
      };
    });
    finish('reading/scripts', READ_LABEL.scripts, 'scripts', b, [
      { key: 'writer', label: 'Writer', filter: true, sort: 'text' }, { key: 'kind', label: 'Kind', filter: true, narrow: true }, { key: 'show', label: 'Show', filter: true, narrow: true },
      { key: 'n', label: 'Scripts', sort: 'num', narrow: true, first: 'desc' }, { key: 'year', label: 'Year', sort: 'date', narrow: true },
      { key: 'where', label: 'Publisher or archive', filter: true }, { key: 'eps', label: 'Episodes', show: false }, topic, off], { actions: READ });
  }
  {
    // Short stories plan (2026-12-02): "Became" is the show of the story's first linked episode; the kind says what
    // sort of story it is (adapted, Serling's own, written for him by Gibson, never published, an anthology original).
    const storyKind = (d: any, e: Entry): string => {
      const k = d.kind ?? '';
      if (k === 'radio-play' || /radio/i.test(e.desc ?? '') && k !== 'short-story' && k !== 'prose-adaptation') return 'Radio play';
      if (k === 'source-book') return 'Anecdote';
      if ((d.authors ?? []).some((n: string) => /walter b\. gibson/i.test(n))) return 'Written for Serling by Gibson';
      const serling = (d.authors ?? []).some((n: string) => /rod serling/i.test(n));
      if (k === 'prose-adaptation') return serling ? "Serling's prose version" : 'Prose version of an episode';
      if (serling || e.group === "Rod Serling's short stories") return "Serling's own story";
      if (k === 'original-story') return 'Written for an official anthology';
      return 'Short story';
    };
    const b = readRows('short-stories', (e, d) => ({ v: { author: d.authors ?? d.creator, first: d.first_published_in ?? d.published_in, became: storySeries((d.episodes ?? [])[0]) ?? 'Not filmed', kind: storyKind(d, e) }, o: { author: by(d.authors ?? d.creator), year: yearIn(d.first_published ?? d.published ?? e.meta) } }));
    finish('reading/short-stories', READ_LABEL['short-stories'], 'stories', b, [
      { key: 'author', label: 'Author', filter: true, sort: 'text' }, { key: 'first', label: 'First published in', filter: true }, { key: 'year', label: 'Year', sort: 'date', narrow: true },
      { key: 'became', label: 'On screen', filter: true }, { key: 'kind', label: 'Kind', filter: true, narrow: true }, topic], { actions: READ });
  }

  // ---------- Play, Collect, Legacy: one table each ----------
  {
    const b = new Builder();
    const SHELF: Record<string, string> = { 'board-games': 'Board game', 'card-games': 'Card game', 'mini-golf': 'Mini golf', 'trivia-games': 'Trivia game', 'game-homages': 'Nod in another game', 'other-games': 'Other', 'video-games': 'Video game' };
    for (const s of shelvesOf(get('games'))) for (const e of s.entries) {
      const d = rec(e)?.data ?? {};
      const cat = s.slug === 'pinball-arcade' ? (e.group === 'Slot machines' ? 'Slot machine' : 'Pinball') : s.slug === 'game-homages' && e.group === 'Fan-made games' ? 'Fan-made game' : SHELF[s.slug] ?? s.title;
      const status = d.availability ? AVAILABILITY[d.availability] : /unreleased|unmade|never|cancel/i.test(`${e.group ?? ''}`) ? 'Unreleased or unmade' : /proposed/i.test(`${e.group ?? ''}`) ? 'Proposed, never made' : /rumou?red/i.test(`${e.title} ${e.group ?? ''}`) ? 'Rumored' : 'Released';
      b.add(e, { v: { cat, platform: d.details?.platform ?? d.details?.platforms, maker: d.publisher ?? d.creator, status }, o: { year: yearIn(d.year ?? e.meta) } });
    }
    for (const e of get('homages').subs.find((s) => s.slug === 'fan-made')?.entries.filter((x) => x.group === 'Fan games') ?? []) { const d = rec(e)?.data ?? {}; b.add(e, { v: { cat: 'Fan-made game', maker: d.creator, status: 'Released' }, o: { year: yearIn(d.year ?? e.meta) } }); }
    for (const [k, t, h, r] of SITE_GAMES) b.add({ key: `site/${k}`, title: t, href: h, sort: sortKey(t), why: r, official: false }, { v: { cat: 'On this site', maker: 'IntoTheTwilightZone.com', platform: 'Web browser', status: 'Released' }, l: { play: ['Play now', h] } });
    finish('play', 'Play', 'games', b, [
      { key: 'cat', label: 'Category', filter: true }, { key: 'platform', label: 'Platform', filter: true, narrow: true }, { key: 'maker', label: 'Maker', filter: true },
      { key: 'year', label: 'Year', sort: 'date', narrow: true }, { key: 'status', label: 'Status', filter: true, narrow: true }, off, { key: 'play', label: 'Play', link: true, narrow: true }], { chips: 'cat', first: 'Game' });
  }
  {
    const b = new Builder();
    const medium = new Map((await getCollection('works')).filter((r: any) => r.data.details?.medium).map((r: any) => [`works/${r.id}`, String(r.data.details.medium)]));
    const SHELF: Record<string, string> = { 'audio-releases': 'Audio releases', 'home-media': 'Home video', 'trading-cards': 'Trading cards', 'masks-and-costumes': 'Masks', replicas: 'Prop replicas', 'other-merchandise': 'Other', books: 'Books', comics: 'Comics', magazines: 'Magazines', scripts: 'Scripts', soundtracks: 'Soundtrack albums', 'pinball-arcade': 'Pinball', 'video-games': 'Video games', 'board-games': 'Board games', 'card-games': 'Card games', 'trivia-games': 'Trivia games' };
    // One row per item (Adam, 2026-11-28): a release listed on two pages (two episodes of one boxed set, or a release on
    // a series page that also has its own record) is one row, the record's own page first. A poster named only
    // "Theatrical release poster" is named for its film.
    const items = COLLECT_FROM.flatMap(([slug, keep]) => shelvesOf(get(slug), keep).flatMap((s) => s.entries.map((e) => ({ s, e }))));
    items.sort((a, z) => Number(a.e.key.includes('#')) - Number(z.e.key.includes('#')));
    // A row of a show's release table that names a record of its own (`record:`) is that record (Collect second pass,
    // D2): where the record is one release, the record's row stands for it; where it covers several (the Definitive
    // Edition's season boxes), each release keeps its row, linked to the record, and the record adds no row of its own.
    const relOf = (e: Entry): any => {
      if (!e.key.includes('#release:')) return undefined;
      const tail = e.key.split('#release:')[1];
      const t = tail.replace(/:[^:]*$/, ''), date = tail.slice(t.length + 1);
      const all = (rec(e)?.data?.releases ?? []).filter((x: any) => x.title === t);
      return all.find((x: any) => String(x.date ?? '') === date) ?? all[0];
    };
    const relRecord = (e: Entry): string | undefined => {
      if (!e.key.includes('#release:')) return undefined;
      const t = e.key.split('#release:')[1].replace(/:[^:]*$/, '');
      const r = (rec(e)?.data?.releases ?? []).find((x: any) => x.title === t)?.record;
      return r && R.has(r) ? r : undefined;
    };
    const inTable = new Set(items.map((x) => x.e.key));
    const relCount = new Map<string, number>();
    for (const { e } of items) { const r = relRecord(e); if (r) relCount.set(r, (relCount.get(r) ?? 0) + 1); }
    const seenItem = new Set<string>();
    for (const { s, e: e1 } of items) {
      const rr = relRecord(e1);
      if (rr && relCount.get(rr) === 1 && inTable.has(rr)) continue;
      if ((relCount.get(e1.key) ?? 0) > 1) continue;
      const e0 = rr ? { ...e1, href: `/${rr}/` } : e1;
      const d = rec(e0)?.data ?? {};
      const e = /^(theatrical release )?poster$/i.test(e0.title) && d.title ? { ...e0, title: `${e0.title}: ${d.title}`, sort: sortKey(`${e0.title} ${d.title}`) } : e0;
      const same = `${sortKey(e.title)}|${yearIn(d.year ?? d.published ?? d.cover_date ?? e.meta) ?? ''}|${EDITION_RE.filter(([re]) => re.test(`${e.title} ${e.meta ?? ''}`)).map(([, l]) => l).join()}`;
      const base = same.replace(/\|[^|]*$/, '');
      if (seenItem.has(same) || (e.key.includes('#release:') && seenItem.has(base))) continue;
      seenItem.add(same); seenItem.add(base);
      const text = `${e.title} ${d.subtype ?? ''} ${e.meta ?? ''}`;
      // A shelf that joined two things is split per item, from what the item says it is.
      const cat = s.slug === 'props-costumes' ? (/costume|dress|suit|uniform|mask/i.test(text) ? 'Costumes' : 'Props')
        : s.slug === 'posters-prints' ? (e.group === 'Art prints' ? 'Prints' : 'Posters')
        : s.slug === 'toys-figures' ? (/figure|bobble|funko|pop!|statue|bust/i.test(text) ? 'Figures' : 'Toys')
        : s.slug === 'household-apparel' ? (e.group === 'Clothing' ? 'Clothing' : e.group === 'Mugs and drinkware' ? 'Drinkware' : /ornament/i.test(text) ? 'Ornaments' : /decal|sticker/i.test(text) ? 'Decals' : /pin\b|pins\b|badge/i.test(text) ? 'Pins' : 'Household')
        : s.slug === 'collectibles' ? (e.group === 'Tower of Terror souvenirs' ? 'Souvenirs' : e.group === 'Sheet music' ? 'Sheet music' : 'Collectibles')
        : SHELF[s.slug] ?? s.title;
      const edition = EDITION_RE.filter(([re]) => re.test(text)).map(([, l]) => l);
      // A home video row made from a show's `releases:` takes its label from that release, never from the show.
      const rel = relOf(e1);
      b.add(e, { v: { cat, fmt: physicalOrDigital(e, s.slug, medium.get(e.key)), edition, maker: rel ? rel.publisher ?? (rr ? R.get(rr)?.data?.publisher : undefined) : d.publisher ?? d.creator ?? list(d.organizations)[0] ?? e.meta?.split(' · ').find((x) => /\b(inc|ltd|llc|toys|entertainment|video|records|press|books|comics|publishing|games)\b/i.test(x) && !/^home video$/i.test(x)), series: e.group && /\(\d{4}\)/.test(e.group) ? e.group : undefined }, o: { year: yearIn(rel ? rel.date ?? (rr ? R.get(rr)?.data?.year : undefined) : d.year ?? d.published ?? d.cover_date ?? d.volume_released ?? d.release_date ?? e.meta) } });
    }
    finish('collect', 'Collect', 'things to collect', b, [
      { key: 'cat', label: 'Category', filter: true }, { key: 'fmt', label: 'Physical, digital or both', filter: true, narrow: true }, { key: 'edition', label: 'Edition', filter: true, narrow: true },
      { key: 'maker', label: 'Maker', filter: true }, { key: 'year', label: 'Year', sort: 'date', narrow: true }, { key: 'series', label: 'Series', filter: true, narrow: true }, off],
      { chips: 'cat', actions: [['owned', 'I have it'], ['wanted', 'I want it']], first: 'Item' });
  }
  {
    // Legacy: one row per later work, with every kind of link it has (each kind separate), the category it belongs
    // to, the episode it draws on, its maker and year, and the evidence. A work is here only when it has a kind of
    // link; games are in Play and merchandise in Collect.
    const b = new Builder();
    const catOf = new Map<string, string[]>();
    for (const slug of LEGACY_FROM) { const c = cats.get(slug); if (!c) continue; for (const s of c.subs) for (const e of s.entries) { const l = catOf.get(e.key) ?? []; const n = slug === 'reading' ? LEGACY_CAT_OF[e.key.split('/')[0]] ?? 'Books' : c.title; if (!l.includes(n)) l.push(n); catOf.set(e.key, l); } }
    const FAN: Record<string, string> = { 'Fan films': 'Fan films', 'Fan audio dramas': 'Fan audio dramas' };
    const epTitle = (ref: string) => (R.get(/^\d{4}\//.test(ref) ? `episodes/${ref}` : ref) ?? R.get(`series/${ref}`))?.data?.title;
    const add = (e: Entry, key: string, kind: string | undefined, extra: { to?: string; ev?: string; d?: any; cat?: string[] } = {}) => {
      if (!kind) return;
      const d = extra.d ?? rec(e)?.data ?? {};
      const maker = list(d.directors)[0] ?? d.artist ?? d.creator ?? list(d.authors)[0] ?? list(d.hosts)[0];
      b.add({ ...e, key }, { v: { kind, cat: extra.cat ?? catOf.get(key) ?? catOf.get(e.key) ?? [LEGACY_CAT_OF[key.split('/')[0]] ?? 'Other'], to: extra.to, ev: extra.ev, maker },
        o: { year: yearIn(d.release_date ?? d.year ?? d.published ?? d.first_episode ?? e.meta), to: extra.to ? sortKey(extra.to) : undefined, ev: extra.ev ? EVIDENCE_RANK[extra.ev] : undefined } });
    };
    for (const s of shelvesOf(get('homages'))) for (const e of s.entries) {
      if (s.slug === 'websites') continue; // websites are Sources now (plan section 4)
      if (s.slug === 'fan-made' && e.group === 'Fan games') continue; // in Play only
      const cr = rec(e);
      if (cr?.col === 'connections') {
        const cd = cr.data; const from = R.get(cd.from);
        add({ ...e, title: from?.data?.title ?? from?.data?.name ?? e.title, sort: sortKey(from?.data?.title ?? e.title) }, cd.from, LINK_KIND[cd.kind], { to: epTitle(cd.to), ev: EVIDENCE[cd.confidence], d: from?.data, cat: catOf.get(cd.from) ?? (s.slug === 'in-other-shows' ? ['Television'] : undefined) });
        continue;
      }
      const ev = EVIDENCE_RANK[e.group ?? ''] ? e.group : e.facets?.confidence?.[0];
      const kind = s.slug === 'fan-made' ? (/supercut/i.test(e.title) ? 'Supercuts' : FAN[e.group ?? ''] ?? (e.group === 'Fan edits and supercuts' ? 'Fan edits' : 'Fan films'))
        : s.slug === 'adaptations-remakes' ? (/remake/i.test(`${e.title} ${e.desc ?? ''}`) ? 'Remakes' : 'Adaptations')
        : ({ homages: 'Homages', parodies: 'Parodies', references: 'References', 'inspired-by': 'Inspired by', compared: 'Compared to', 'in-everyday-language': 'In everyday language', 'in-other-shows': 'References' } as Record<string, string>)[s.slug];
      add(e, e.key, kind, { ev });
    }
    // Unofficial works in the other categories, by what their shelf says they are. A shelf that says nothing about a
    // link (unofficial films with no connection record, for example) adds nothing here: those works stay in their
    // own category's table.
    const SHELF_KIND: Record<string, Record<string, string>> = {
      series: { anthologies: 'Fellow anthologies' },
      radio: { 'fan-audio': 'Fan audio dramas', anthologies: 'Fellow anthologies', adaptations: 'Adaptations' },
      podcasts: { shows: 'About the show', 'single-episodes': 'About the show', fiction: 'Fan fiction' },
      lectures: { academic: 'About the show', classroom: 'About the show' },
      movies: { documentaries: 'About the show' },
      stage: { 'episode-stagings': 'Adaptations', 'live-readings': 'Adaptations', 'the-play': 'Adaptations' },
      artwork: { 'art-illustration': 'Fan art' },
      music: { 'music-videos': 'References' },
    };
    for (const slug of LEGACY_FROM) {
      if (slug === 'games' || slug === 'merchandise') continue;
      const c = cats.get(slug); if (!c) continue;
      const un = new Set(unofficialOf(c).map((e) => e.key));
      for (const s of c.subs.filter((x) => !READ_COLLECTIONS.includes(x.slug))) for (const e of s.entries) if (un.has(e.key) && e.official === false) {
        if (b.rows.get(e.key)?.v.kind?.length) continue; // its connection already says how it links
        const d = rec(e)?.data ?? {};
        let kind = SHELF_KIND[slug]?.[s.slug];
        if (slug === 'reading' && !['short-stories', 'scripts'].includes(s.slug)) kind = 'About the show';
        if (slug === 'stage' && s.slug === 'parodies') kind = /tribute/i.test(`${e.title} ${d.subtype ?? ''}`) ? 'Tributes' : 'Parodies';
        if (slug === 'music') kind = s.slug === 'covers-samples' ? (d.subtype === 'sample' || /sampl/i.test(`${e.why ?? ''} ${d.description ?? ''}`) ? 'Samples' : 'Covers')
          : s.slug === 'songs-about' ? (d.subtype === 'title-reference' ? 'Named after' : 'Tributes')
          : s.slug === 'songs-mention' ? (d.tz_connection === 'lyric-mention' ? 'Lyric mentions' : d.tz_connection === 'unclassified' ? 'Lyric mentions' : 'In everyday language') : kind;
        add(e, e.key, kind, { ev: slug === 'music' && d.tz_connection === 'unclassified' ? 'Not yet checked' : undefined });
      }
    }
    // In their own words: what the people the show inspired have said about it, each quote a row of its own (from
    // the quotes records, each with its source).
    for (const [k, r] of R) if (r.col === 'quotes' && !r.data.duplicate_of) {
      const q = r.data; const eps = list(q.episodes).map((x) => epTitle(x)).filter(Boolean) as string[];
      const t = `“${clip(q.text, 90)?.replace(/[“”"]/g, '')}”`;
      b.add({ key: k, title: t, href: `/quotes/${r.id}/`, sort: sortKey(`${q.person} ${q.text}`), why: q.context },
        { v: { kind: 'In their own words', cat: 'People', to: eps.length ? eps : 'The Twilight Zone', maker: q.person, ev: 'Documented' },
          o: { year: yearIn(q.date), to: sortKey(eps[0] ?? 'The Twilight Zone'), ev: EVIDENCE_RANK.Documented } });
    }
    finish('legacy', 'Legacy', 'works it inspired', b, [
      { key: 'kind', label: 'Kind of link', filter: true }, { key: 'cat', label: 'Category', filter: true, narrow: true }, { key: 'to', label: 'Draws on', filter: true, sort: 'text' },
      { key: 'maker', label: 'Maker', filter: true, narrow: true }, { key: 'year', label: 'Year', sort: 'date', narrow: true },
      { key: 'ev', label: 'Evidence', filter: true, sort: 'num', narrow: true, first: 'desc' }, off], { chips: 'cat', first: 'Work' });
  }

  // ---------- Sources (Discover, last; plan section 4) ----------
  {
    // Feeds: one row per site cited anywhere on the site, and one per podcast. What each site is, who runs it and its
    // feeds come from data/sources/sites.yaml (read from each site's own home page, scripts/research/source-feeds.mjs);
    // how many records cite it is counted here. Posts: every post the feeds have given (scripts/source-posts.mjs,
    // every 6 hours) and every podcast episode, newest first.
    const SELF = 'intothetwilightzone.com';
    const sites = loadSites();
    const cited = new Map<string, Set<string>>();
    const walk = (x: unknown, key: string): void => {
      if (Array.isArray(x)) { for (const y of x) walk(y, key); return; }
      if (!x || typeof x !== 'object') return;
      for (const v of Object.values(x as Record<string, unknown>)) {
        if (typeof v === 'string' && /^https?:\/\//.test(v)) { const h = hostOf(v); if (h && h !== SELF) { const set = cited.get(h) ?? new Set(); set.add(key); cited.set(h, set); } }
        else walk(v, key);
      }
    };
    for (const [k, r] of R) walk(r.data, k);
    // A site's page here: an organization's record, or a website record in Legacy (its own address, not an archive copy).
    const page = new Map<string, string>();
    for (const r of R.values()) if (r.col === 'organizations') { const h = r.data.website && hostOf(r.data.website); if (h && !page.has(h)) page.set(h, `/organizations/${r.id}/`); }
    for (const e of get('homages').subs.find((x) => x.slug === 'websites')?.entries ?? []) {
      const w = rec(e)?.data; const h = hostOf(w?.links?.website ?? w?.links?.url ?? w?.links?.official ?? '');
      if (h && e.href && !page.has(h)) page.set(h, e.href);
    }
    const pod = await podcastIndex();
    const podHosts = new Set<string>();
    const latest = new Map<string, string>();
    const posts = loadPosts();
    for (const p of posts) if (p.d && (latest.get(p.s) ?? '') < p.d) latest.set(p.s, p.d);
    const b = new Builder();
    for (const [i, p] of pod.podcasts.entries()) {
      const d = R.get(`podcasts/${p.id}`)?.data ?? {};
      if (p.kind === 'single-episode') continue; // one episode of another show: that show is the source, not a feed of its own
      const h = hostOf(d.links?.website ?? '');
      if (h && (cited.get(h)?.size ?? 0) <= 1 && !sites[h]?.platform) podHosts.add(h);
      const newest = pod.rows.filter((r) => r.p === i && r.d).reduce((m, r) => (r.d! > m ? r.d! : m), '');
      const feed = p.feed?.url ?? d.links?.rss;
      b.add({ key: `podcast/${p.id}`, title: p.title, href: d.links?.website ?? p.href, external: Boolean(d.links?.website), sort: sortKey(p.title), official: d.official },
        { v: { kind: 'Podcast', owner: who(d.hosts ?? d.host), hasfeed: feed ? 'Has a feed' : 'No feed' }, o: { latest: newest || undefined }, l: { feed: feed ? ['Feed', feed] : undefined, page: ['On this site', p.href] } });
    }
    // One row per site (Adam, 2026-11-29): the addresses a site answers at (wikipedia.org, en.wikipedia.org; youtube.com,
    // youtu.be) share its name in sites.yaml and are one row, its addresses listed under the name. A site that is also a
    // podcast here adds its citations to the podcast's row.
    const podRow = new Map(pod.podcasts.filter((p) => p.kind !== 'single-episode').map((p) => [sortKey(p.title), `podcast/${p.id}`]));
    const bySite = new Map<string, string[]>();
    for (const host of cited.keys()) {
      if (podHosts.has(host)) continue;
      const k = sortKey(sites[host]?.name ?? host) || host;
      bySite.set(k, [...(bySite.get(k) ?? []), host]);
    }
    for (const [k, hosts] of bySite) {
      // The address most records cite leads; the others follow it.
      hosts.sort((a, z) => cited.get(z)!.size - cited.get(a)!.size || a.length - z.length);
      const keys = new Set(hosts.flatMap((h) => [...cited.get(h)!]));
      const newest = hosts.map((h) => latest.get(h) ?? '').reduce((m, d) => (d > m ? d : m), '') || undefined;
      const pk = podRow.get(k);
      const fh = hosts.find((h) => sites[h]?.tz_feed) ?? hosts.find((h) => sites[h]?.feed);
      const feed = fh ? sites[fh].tz_feed ?? sites[fh].feed : undefined;
      const pr = pk && b.rows.get(pk);
      if (pr) {
        pr.o.n = keys.size;
        if (feed && !pr.l.feed) { pr.l.feed = ['Feed', feed]; pr.v.hasfeed = ['Has a feed']; }
        continue;
      }
      const lead = hosts[0], s = sites[lead] ?? {};
      const t = s.name ?? lead;
      const any = (f: (x: Site) => string | undefined) => hosts.map((h) => (sites[h] ? f(sites[h]) : undefined)).find(Boolean);
      const pg = hosts.map((h) => page.get(h)).find(Boolean);
      b.add({ key: `site/${lead}`, title: t, href: s.url ?? `https://${lead}/`, external: true, sort: sortKey(t), meta: s.name || hosts.length > 1 ? hosts.join(', ') : undefined, official: s.official ?? hosts.map((h) => sites[h]?.official).find((x) => x !== undefined) },
        { v: { kind: s.kind ?? any((x) => x.kind) ?? 'Not yet classified', owner: s.owner ?? any((x) => x.owner), hasfeed: feed ? 'Has a feed' : 'No feed' },
          o: { n: keys.size, latest: newest }, l: { feed: feed ? [sites[fh!].tz_feed ? 'Twilight Zone feed' : 'Feed', feed] : undefined, page: pg ? ['On this site', pg] : undefined } });
    }
    finish('sources/feeds', 'Sources', 'sources', b, [
      { key: 'kind', label: 'Kind', filter: true }, { key: 'owner', label: 'Run by', narrow: true },
      { key: 'feed', label: 'Feed', link: true, narrow: true }, { key: 'hasfeed', label: 'Feed', filter: true, show: false },
      { key: 'page', label: 'Page here', link: true, narrow: true }, { key: 'n', label: 'Cited by', sort: 'num', narrow: true, first: 'desc' },
      { key: 'latest', label: 'Latest post', sort: 'date', narrow: true, first: 'desc' }, off], { first: 'Source' });

    // Posts: headline (linking to the original), source, author, date, type, kind of source. No post text is kept.
    const pb = new Builder();
    const kindOf = (h: string) => sites[h]?.kind ?? 'Not yet classified';
    // A site that answers at two addresses (tz-museum.com and twilightzonemuseum.com) gives the same post twice: keep one.
    // Tracking tags (utm_...) are left off the link.
    const seenPost = new Set<string>();
    const clean = (u: string) => { try { const x = new URL(u); for (const k of [...x.searchParams.keys()]) if (/^utm_/i.test(k)) x.searchParams.delete(k); return x.toString(); } catch { return u; } };
    for (const p of posts) {
      const src = sites[p.s]?.name ?? p.s;
      const u = clean(p.u);
      if (seenPost.has(u)) continue;
      seenPost.add(u);
      pb.add({ key: `post/${p.s}/${p.g}`, title: p.t, href: u, external: true, sort: sortKey(p.t) },
        { v: { src, who: p.a, type: p.y, kind: kindOf(p.s) }, o: { date: p.d, src: sortKey(src) } });
    }
    for (const r of pod.rows) {
      if (!r.x) continue; // a single-episode record links to its page here; it is in Podcasts already
      const p = pod.podcasts[r.p];
      pb.add({ key: `ep/${p.id}/${r.u}`, title: r.t, href: r.u, external: true, sort: sortKey(r.t) },
        { v: { src: p.title, type: 'Episode', kind: 'Podcast' }, o: { date: r.d, src: sortKey(p.title) } });
    }
    finish('sources/posts', 'Posts', 'posts', pb, [
      { key: 'src', label: 'Source', filter: true, sort: 'text' }, { key: 'who', label: 'Author', narrow: true },
      { key: 'date', label: 'Date', sort: 'date', narrow: true, first: 'desc' }, { key: 'type', label: 'Type', filter: true, narrow: true },
      { key: 'kind', label: 'Kind of source', filter: true, narrow: true }], { def: { key: 'date', dir: -1 }, first: 'Headline' });
  }
  cache = out;
  return out;
}

let typesCache: Map<string, string[]> | undefined;
/** The type pages each person is on, by slug (decision 0026). */
export async function peopleTypes(): Promise<Map<string, string[]>> {
  return (typesCache ??= new Map((await groupTables()).get('people')!.rows.map((r) => [r.key.replace(/^people\//, ''), r.v.type ?? []])));
}

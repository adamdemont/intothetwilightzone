// Adds a Wikidata ID (`ids.wikidata`) to records whose own Wikipedia article is already linked in `links.wikipedia`,
// read from Wikipedia's own record of which Wikidata item that article belongs to. Commons keys things that have a
// Wikidata item as <type>:wd<QID> (person:wdQ42), so the same person or work gets the same key in all of Adam's apps.
// Plan: docs/plans/commons-tables-2026-12-15.md, step 4; decision 0025.
//
// Never guessed: only `links.wikipedia` counts (an article chosen for the record itself, not a source that mentions
// it); links to a section (#...), to a list or to a disambiguation page are skipped; a record that already has a
// Wikidata ID keeps it, and any that disagrees with its Wikipedia link is reported, not changed. The article's title
// must also name the record (one contains the other, ignoring a leading The/A/An, punctuation and a bracketed
// disambiguator), so a link to a parent body or a building ("Calisphere" -> California Digital Library) is skipped.
//
//   node scripts/wikidata-keys.mjs            report only
//   node scripts/wikidata-keys.mjs --write    also write ids.wikidata into the records
// Runs in GitHub Actions (.github/workflows/wikidata-keys.yml), because cloud sessions cannot reach Wikipedia.
import { readFileSync, writeFileSync, readdirSync, statSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const ROOT = 'src/content';
const write = process.argv.includes('--write');
const API = process.env.WIKI_API ?? 'https://en.wikipedia.org/w/api.php';
const UA = 'IntoTheTwilightZone-site-build/1.0 (https://intothetwilightzone.com/; non-commercial fan site)';

const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.yaml')) files.push(p); } };
walk(ROOT);

const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\s*\([^)]*\)\s*$/, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').replace(/^(the|a|an) /, '').trim();
const names = (title, name) => { const a = norm(title), b = norm(name); return !!a && !!b && (a.includes(b) || b.includes(a)); };
const wanted = new Map(); // title -> [{ path, existing }]
const mismatch = [];
let skipped = 0;
for (const path of files.sort()) {
  let r;
  try { r = parse(readFileSync(path, 'utf8')); } catch { continue; }
  const url = r?.links?.wikipedia;
  if (typeof url !== 'string') continue;
  const m = url.match(/^https:\/\/en\.wikipedia\.org\/wiki\/([^#?]+)$/);
  const title = m && decodeURIComponent(m[1]).replace(/_/g, ' ');
  if (!title || /^List of /i.test(title)) { skipped++; continue; }
  const name = r.name ?? r.title;
  if (!names(title, name)) { mismatch.push({ path, title, name }); continue; }
  if (!wanted.has(title)) wanted.set(title, []);
  wanted.get(title).push({ path, existing: r.ids?.wikidata ?? null });
}

async function lookup(titles) {
  const u = new URL(API);
  u.search = new URLSearchParams({ action: 'query', prop: 'pageprops', ppprop: 'wikibase_item|disambiguation', redirects: '1', titles: titles.join('|'), format: 'json', formatversion: '2' }).toString();
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(u, { headers: { 'User-Agent': UA } });
    if (res.ok) return res.json();
    if (attempt >= 4) throw new Error(`${u}: HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

const qid = new Map(), why = new Map();
const titles = [...wanted.keys()];
for (let i = 0; i < titles.length; i += 50) {
  const batch = titles.slice(i, i + 50);
  const d = await lookup(batch);
  // Follow Wikipedia's normalizing and redirects back to every title as written in the records. A redirect to a
  // section of another article, or to a list, is about something bigger than the record: no ID.
  const back = new Map(batch.map((t) => [t, new Set([t])]));
  const via = (to, from) => { const s = back.get(to) ?? new Set(); for (const t of back.get(from) ?? [from]) s.add(t); back.set(to, s); };
  for (const n of d.query?.normalized ?? []) via(n.to, n.from);
  const sectioned = new Set();
  for (const rd of d.query?.redirects ?? []) {
    via(rd.to, rd.from);
    if (rd.tofragment) for (const t of back.get(rd.from) ?? [rd.from]) sectioned.add(t);
  }
  for (const p of d.query?.pages ?? []) {
    for (const original of back.get(p.title) ?? [p.title]) {
      if (!wanted.has(original)) continue;
      if (p.missing) why.set(original, 'no such article');
      else if (sectioned.has(original)) why.set(original, `redirects to a section of "${p.title}"`);
      else if (/^List of /i.test(p.title)) why.set(original, `redirects to the list "${p.title}"`);
      else if (p.pageprops?.disambiguation !== undefined) why.set(original, 'disambiguation page');
      else if (!p.pageprops?.wikibase_item) why.set(original, 'article has no Wikidata item');
      else if (p.title !== original && !names(p.title, original)) why.set(original, `redirects to "${p.title}"`);
      else qid.set(original, p.pageprops.wikibase_item);
    }
  }
  await new Promise((r) => setTimeout(r, 300));
}

const added = [], disagree = [], left = [];
const byQ = new Map();
for (const [title, recs] of wanted) {
  const q = qid.get(title);
  for (const { path, existing } of recs) {
    if (!q) { left.push({ path, title, why: why.get(title) ?? 'not found' }); continue; }
    if (!byQ.has(q)) byQ.set(q, []);
    byQ.get(q).push(path);
    if (existing) { if (existing !== q) disagree.push({ path, title, existing, q }); continue; }
    added.push({ path, title, q });
    if (write) {
      const text = readFileSync(path, 'utf8');
      const lines = text.split('\n');
      const at = lines.findIndex((l) => /^ids:\s*$/.test(l));
      if (at >= 0) lines.splice(at + 1, 0, `  wikidata: ${q}`);
      else { while (lines.length && lines[lines.length - 1] === '') lines.pop(); lines.push('ids:', `  wikidata: ${q}`, ''); }
      writeFileSync(path, lines.join('\n'));
    }
  }
}
const shared = [...byQ].filter(([, ps]) => ps.length > 1);

const rel = (p) => p.replace(`${ROOT}/`, '');
const report = [
  '## Wikidata IDs from linked Wikipedia articles',
  '',
  `${added.length} added${write ? ' and written' : ''}; ${wanted.size} linked articles read; ${skipped} links to lists or sections skipped; ${mismatch.length} skipped because the article's title does not name the record; ${left.length} left; ${disagree.length} existing IDs disagree with their link; ${shared.length} IDs shared by more than one record.`,
  '',
  ...(disagree.length ? ['### Existing ID disagrees with the linked article (not changed)', '', '| Record | Article | Has | Article is |', '| --- | --- | --- | --- |', ...disagree.map((x) => `| ${rel(x.path)} | ${x.title} | ${x.existing} | ${x.q} |`), ''] : []),
  ...(shared.length ? ['### One Wikidata item on several records (check for duplicates or a too-general link)', '', '| Item | Records |', '| --- | --- |', ...shared.map(([q, ps]) => `| ${q} | ${ps.map(rel).join(', ')} |`), ''] : []),
  ...(mismatch.length ? ['### Skipped: the linked article is about something else by name (check by hand)', '', '| Record | Name | Article |', '| --- | --- | --- |', ...mismatch.map((x) => `| ${rel(x.path)} | ${x.name} | ${x.title} |`), ''] : []),
  ...(left.length ? ['### Left without an ID', '', '| Record | Article | Why |', '| --- | --- | --- |', ...left.map((x) => `| ${rel(x.path)} | ${x.title} | ${x.why} |`), ''] : []),
  '### Added',
  '',
  '| Record | Article | Wikidata |',
  '| --- | --- | --- |',
  ...added.map((x) => `| ${rel(x.path)} | ${x.title} | ${x.q} |`),
  '',
].join('\n');
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);

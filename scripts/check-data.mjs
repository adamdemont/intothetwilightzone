#!/usr/bin/env node
// Checks the content records and the review ledger. Fails (exit 1) on any finding.
//
//   node scripts/check-data.mjs
//
// The build already validates every record against src/content.config.ts. This adds what the
// schema cannot see:
// 1. A person's file name must be the slug of their name, or their credits split into two pages.
// 2. Every decisions.json key must point at a record that exists (renames orphan decisions).
// 3. duplicate_of must point at a record that exists and is not itself a duplicate.
// 4. Two records in one collection must not share a title and year unless one is a duplicate.
// 5. Every record needs at least one source.
// 6. Every hosted picture (data/images/images.yaml) has its file, alt text, a maker, an accepted license and a
//    source page, and points at records that exist (people and organizations may be derived from credits).
// 7. Every correction (data/corrections.yaml) is complete, dated, unique and points at a record that exists.
// 8. A biography or description has no word split after its hyphen ("science- fiction"), which a wrapped line causes.
// 9. Every part in an episode's cast_roles belongs to someone in its cast.
// 10. A credited name has one spelling ("H.M. Wynant" and "H. M. Wynant" would make two people pages).
// 11. Our own prose uses American spelling (quoted words, capitalized names and source titles keep theirs),
//     and dates put the month first (October 2, 1959).
// 13. Every record has a decision, so nothing waits hidden by accident; a duplicate stands for a record that is shown;
//     no connection starts or ends at a duplicate, where nobody would see it.
// 12. A published review follows docs/REVIEW_TEMPLATE.md: its sections in order, its length, a short plot, a spoiler
//     line, sources, and no note to Adam left in it. A draft gets the same as a warning.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const content = path.join(root, 'src/content');
const slugify = (t) => t.replace(/['’‘]/g, '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'untitled';

const DAY_FIRST = /\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+(?:18|19|20)\d\d\b/;
const BRITISH = /(?<![\w-])(?:(?:colour|favourite|honour|behaviour|neighbour|rumour|humour|harbour|labour|flavour)(?:s|ed|ing|ful|hood|hoods)?|theatres?|centre[sd]?|programmes?|grey|travell(?:ed|ing|ers?)|licence[sd]?|labelled|cancelled|cancelling|modelled|ageing|towards|afterwards|sceptic(?:al|s)?|(?:organ|recogn|real|critic|apolog|special|summar|author)is(?:e|es|ed|ing))(?![\w-])/;
const outsideQuotes = (t) => t.replace(/"[^"]*"|“[^”]*”|(?<![\w])'[^']*'(?!\w)/g, '');

const records = new Map();
const findings = [];
const warnings = [];
for (const col of fs.readdirSync(content)) {
  const dir = path.join(content, col);
  if (!fs.statSync(dir).isDirectory()) continue;
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const file of walk(dir).filter((f) => /\.ya?ml$/.test(f))) {
    const id = path.relative(dir, file).replace(/\.ya?ml$/, '').split(path.sep).join('/');
    let data;
    try { data = YAML.parse(fs.readFileSync(file, 'utf8')); } catch (e) { findings.push(`${col}/${id}: YAML error ${e.message.split('\n')[0]}`); continue; }
    records.set(`${col}/${id}`, data ?? {});
  }
}

for (const [key, d] of records) {
  const [col, id] = [key.split('/')[0], key.split('/').slice(1).join('/')];
  if (col === 'people' && d.name && slugify(d.name) !== id) findings.push(`${key}: file name should be ${slugify(d.name)}.yaml to match "${d.name}"`);
  if (d.duplicate_of) {
    const target = records.get(d.duplicate_of);
    if (!target) findings.push(`${key}: duplicate_of points at missing ${d.duplicate_of}`);
    else if (target.duplicate_of) findings.push(`${key}: duplicate_of points at another duplicate ${d.duplicate_of}`);
  }
  if (col !== 'connections' && col !== 'series' && !(d.sources?.length) && !d.duplicate_of) {
    findings.push(`${key}: no sources`);
  }
  // Plan P1: every licensed game says whether it can be played today, and when that was checked.
  if (col === 'songs' && !d.duplicate_of && (d.sources?.length ?? 0) < 2 && !d.single_source) findings.push(`${key}: a song with one source needs a second, or single_source saying why not`);
  if (col === 'works' && d.kind === 'game' && !d.duplicate_of && d.details?.licensed && !d.availability) findings.push(`${key}: a licensed game needs an availability`);
  if (d.availability && !d.availability_checked) findings.push(`${key}: availability needs availability_checked, the day it was looked up`);
  if (col === 'works' && d.kind === 'game' && !d.duplicate_of && (d.sources?.length ?? 0) < 2 && !d.single_source) findings.push(`${key}: a game with one source needs a second, or single_source saying why not`);
  const split = ['people', 'characters'].includes(col) && `${d.bio ?? ''} ${d.description ?? ''}`.match(/\S*[A-Za-z]- (?!and\b|or\b|to\b)[A-Za-z]\S*/);
  const british = BRITISH.exec(outsideQuotes([d.summary, d.description, d.bio].filter((x) => typeof x === 'string').join('\n')));
  if (british) findings.push(`${key}: "${british[0]}" is not American spelling`);
  const dayFirst = DAY_FIRST.exec(outsideQuotes([d.summary, d.description, d.bio].filter((x) => typeof x === 'string').join('\n')));
  if (dayFirst) findings.push(`${key}: "${dayFirst[0]}" should be written month first, like October 2, 1959`);
  if (split) findings.push(`${key}: word split after its hyphen: "${split[0]}"`);
  if (col === 'episodes') for (const n of Object.keys(d.cast_roles ?? {})) if (!d.cast?.includes(n)) findings.push(`${key}: cast_roles names ${n}, who is not in the cast`);
}

const SECTIONS = ['The setup', 'What works', 'What doesn’t', 'The ending', 'From page to screen', 'Then and now', 'My take', 'What it left behind', 'On the shelf', 'Watch next', 'Your turn'];
const OPTIONAL = new Set(['From page to screen', 'Then and now', 'On the shelf']);
const words = (t) => t.replace(/<[^>]*>/g, '').replace(/\]\([^)]*\)/g, ']').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
for (const name of fs.readdirSync(path.join(content, 'blog')).filter((n) => n.endsWith('.md'))) {
  const [, head, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(fs.readFileSync(path.join(content, 'blog', name), 'utf8')) ?? [];
  const post = YAML.parse(head ?? '') ?? {};
  if (!post.review) continue;
  const say = (m) => (post.draft === false ? findings : warnings).push(`blog/${name}: ${m}`);
  const parts = new Map(body.split(/^## /m).slice(1).map((s) => [s.split('\n')[0].trim().replace(/'/g, '’'), s.slice(s.indexOf('\n'))]));
  const have = [...parts.keys()];
  for (const s of SECTIONS) if (!parts.has(s) && !OPTIONAL.has(s)) say(`the section "${s}" is missing`);
  if (have.some((s) => !SECTIONS.includes(s))) say(`"${have.find((s) => !SECTIONS.includes(s))}" is not a section of the template`);
  if (have.filter((s) => SECTIONS.includes(s)).some((s, i, l) => i && SECTIONS.indexOf(s) < SECTIONS.indexOf(l[i - 1]))) say('the sections are out of order');
  const n = words(body), plot = words(parts.get('The setup') ?? '');
  if (n < 700 || n > 1600) say(`${n} words; a review is 700 to 1,600`);
  if (plot > 180) say(`the setup is ${plot} words; keep the plot under 180 (a long retelling is not fair use)`);
  if (!/class="spoiler-line"/.test((parts.get('What doesn’t') ?? ''))) say('no spoiler line before "The ending"');
  if (/<p class="notice">Adam:/.test(body)) say('a note to Adam is still in the text');
  if ((post.sources ?? []).length < 2) say('a review needs at least two sources');
}

const seen = new Map();
for (const [key, d] of records) {
  const col = key.split('/')[0];
  if (d.duplicate_of || ['connections', 'episodes', 'series', 'characters', 'quotes', 'comics', 'magazines'].includes(col)) continue;
  const t = d.title ?? d.name;
  if (!t) continue;
  const y = String(d.year ?? d.release_date ?? d.published ?? '').slice(0, 4);
  const k = `${col}|${slugify(String(t))}|${y}|${slugify(String(d.artist ?? d.authors?.[0] ?? d.publisher ?? d.creator ?? ''))}`;
  if (seen.has(k)) findings.push(`${key}: same title and year as ${seen.get(k)}; mark one duplicate_of the other or tell them apart`);
  else seen.set(k, key);
}

const ledgerFile = path.join(root, 'data/review/decisions.json');
if (fs.existsSync(ledgerFile)) {
  const ledger = JSON.parse(fs.readFileSync(ledgerFile, 'utf8'));
  const derived = new Set(['people', 'organizations', 'submissions']);
  for (const key of Object.keys(ledger)) {
    const col = key.split('/')[0];
    if (derived.has(col)) continue; // people and organizations can be derived from credits
    if (!records.has(key)) findings.push(`decisions.json: ${key} has no record (renamed or deleted?)`);
  }
  // Two stage productions sat hidden for a month because their decision was never written (found 2026-12-26).
  for (const [key, d] of records) {
    if (key.startsWith('blog/')) continue;
    if (!ledger[key]) findings.push(`${key}: no decision in decisions.json, so the site does not show it (write include, exclude or pending)`);
    if (d.duplicate_of && ledger[key]?.status === 'include' && ledger[d.duplicate_of]?.status !== 'include') findings.push(`${key}: stands for ${d.duplicate_of}, which is not shown`);
    if (key.startsWith('connections/') && ledger[key]?.status === 'include') {
      for (const end of [d.from, d.to]) if (records.get(end)?.duplicate_of) findings.push(`${key}: ${end} is a duplicate, so this link never shows; point it at ${records.get(end).duplicate_of}`);
    }
  }
}

const imagesFile = path.join(root, 'data/images/images.yaml');
if (fs.existsSync(imagesFile)) {
  const imgs = YAML.parse(fs.readFileSync(imagesFile, 'utf8')) ?? [];
  const ids = new Set();
  for (const i of imgs) {
    const at = `images.yaml ${i.id}`;
    if (ids.has(i.id)) findings.push(`${at}: id used twice`); ids.add(i.id);
    for (const f of ['src', 'small']) if (!i[f] || !fs.existsSync(path.join(root, 'public', i[f]))) findings.push(`${at}: ${f} file missing`);
    for (const f of ['alt', 'title', 'creator', 'source_url']) if (!i[f]) findings.push(`${at}: no ${f}`);
    if (!/^(Public domain|CC0( 1\.0)?|CC BY(-SA)? [1-4]\.0( [A-Za-z ]+)?)$/.test(i.license ?? '')) findings.push(`${at}: license "${i.license}" is not public domain or CC0/BY/BY-SA`);
    if (/^CC BY/.test(i.license ?? '') && !i.license_url) findings.push(`${at}: a CC BY license needs its license_url`);
    for (const k of i.records ?? []) {
      if (records.has(k)) continue;
      // People and organizations can exist only as credits; check:site then catches a key with no page.
      if (['people', 'organizations'].includes(k.split('/')[0])) warnings.push(`${at}: ${k} has no record file (fine if it is derived from credits)`);
      else findings.push(`${at}: record ${k} does not exist`);
    }
  }
  console.log(`${imgs.length} pictures checked.`);
}

const spellings = new Map();
for (const [key, d] of records) {
  const names = key.startsWith('people/') ? [d.name] : ['cast', 'directors', 'writers', 'director', 'writer'].flatMap((f) => d[f] ?? []);
  for (const n of names) {
    if (typeof n !== 'string') continue;
    const plain = n.toLowerCase().replace(/[^\p{L}]/gu, '');
    if (!spellings.has(plain)) spellings.set(plain, new Map());
    if (!spellings.get(plain).has(n)) spellings.get(plain).set(n, key);
  }
}
for (const s of spellings.values()) if (s.size > 1) findings.push(`one name, ${s.size} spellings: ${[...s].map(([n, k]) => `"${n}" (${k})`).join(', ')}`);

const corrections = YAML.parse(fs.readFileSync(path.join(root, 'data/corrections.yaml'), 'utf8')) ?? [];
const seenCorrections = new Set();
for (const c of corrections) {
  const at = `corrections.yaml ${c.date} ${c.record}`;
  const today = new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date ?? '') || Number.isNaN(Date.parse(c.date)) || c.date > today) findings.push(`${at}: date must be a past day, YYYY-MM-DD`);
  if (!records.has(c.record)) findings.push(`${at}: record does not exist`);
  if (!['fact', 'credit', 'link', 'rights'].includes(c.kind)) findings.push(`${at}: kind "${c.kind}" is not fact, credit, link or rights`);
  for (const f of ['was', 'now']) if (typeof c[f] !== 'string' || !c[f].trim() || c[f].includes('\n')) findings.push(`${at}: ${f} must be one line of text`);
  if (!c.source?.title || !/^https?:\/\//.test(c.source?.url ?? '')) findings.push(`${at}: source needs a title and a link`);
  const id = `${c.record}|${c.date}|${c.now}`;
  if (seenCorrections.has(id)) findings.push(`${at}: the same correction twice`);
  seenCorrections.add(id);
}
console.log(`${corrections.length} corrections checked.`);

console.log(`${records.size} records checked.`);
for (const w of warnings) console.log('! ' + w);
for (const f of findings.slice(0, 80)) console.log('✗ ' + f);
if (findings.length > 80) console.log(`… and ${findings.length - 80} more`);
console.log(findings.length ? `${findings.length} findings.` : '✓ No findings.');
process.exit(findings.length ? 1 : 0);

#!/usr/bin/env node
// Looks up every person record that cites an English Wikipedia article in Wikidata, through the article's sitelink
// (so the match is the article the record already cites, never a guess by name). Read-only: prints, per person, the
// Wikidata item, birth and death dates with their precision, places of birth and death, and the IMDb and Internet
// Broadway Database ids, for a person to check before anything goes into the records. Cloud sessions cannot reach
// wikidata.org, so it runs on GitHub (.github/workflows/research.yml). The full result is printed at the end as one
// gzipped, base64-encoded JSON block (lines starting B64:), so it survives the job log intact.
//
//   node scripts/research/wikidata-people.mjs
import { readdir, readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import yaml from 'yaml';

const UA = 'IntoTheTwilightZone research (non-commercial fan site; batched read-only lookups)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(params) {
  const url = 'https://www.wikidata.org/w/api.php?' + new URLSearchParams({ format: 'json', ...params });
  for (let attempt = 0; attempt < 5; attempt++) {
    await sleep(1000 + attempt * 5000);
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000) });
      if (r.ok) return r.json();
      console.error('HTTP', r.status);
    } catch (e) { console.error('fetch failed', e.message); }
  }
  return {};
}

const dir = 'src/content/people';
const people = [];
for (const f of (await readdir(dir)).filter((f) => f.endsWith('.yaml'))) {
  const d = yaml.parse(await readFile(`${dir}/${f}`, 'utf8'));
  const urls = [d.links?.wikipedia, ...(d.sources ?? []).map((s) => s.url)].filter(Boolean);
  // A record may cite several articles (the person's, an episode's, a film's): take the one named for the person, by
  // their name or their surname, and skip the record when none is.
  const fold = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const titles = urls.filter((u) => /^https?:\/\/en\.wikipedia\.org\/wiki\//.test(u))
    .map((u) => { try { return decodeURIComponent(u.replace(/^https?:\/\/en\.wikipedia\.org\/wiki\//, '').replace(/[#?].*$/, '')).replace(/_/g, ' '); } catch { return ''; } })
    .filter(Boolean);
  const bare = (t) => fold(t.replace(/\s*\([^)]*\)\s*$/, ''));
  const names = [d.name, ...(d.aka ?? [])].map(fold);
  const surname = fold(d.name).split(' ').filter((w) => !/^(jr|sr|ii|iii)$/.test(w)).pop();
  const title = titles.find((t) => names.includes(bare(t))) ?? titles.find((t) => surname && bare(t).split(' ').includes(surname) && !/ (film|episode|series|tv series|novel|album|song)\)?$/.test(fold(t)));
  if (!title) continue;
  people.push({ slug: f.replace(/\.yaml$/, ''), name: d.name, title });
}
console.error(`${people.length} people cite an English Wikipedia article`);

const time = (c) => { const v = c?.mainsnak?.datavalue?.value; return v ? { t: v.time, p: v.precision } : undefined; };
const item = (c) => c?.mainsnak?.datavalue?.value?.id;
const str = (c) => c?.mainsnak?.datavalue?.value;
const best = (claims, p) => { const l = claims?.[p] ?? []; return l.find((c) => c.rank === 'preferred') ?? l.find((c) => c.rank !== 'deprecated'); };

const out = [];
const placeIds = new Set();
for (let i = 0; i < people.length; i += 50) {
  const batch = people.slice(i, i + 50);
  console.error(`${i + 1}-${i + batch.length} of ${people.length}`);
  const j = await api({ action: 'wbgetentities', sites: 'enwiki', titles: batch.map((p) => p.title).join('|'), props: 'claims|sitelinks|descriptions', sitefilter: 'enwiki', languages: 'en', redirects: 'yes' });
  const byTitle = new Map();
  for (const e of Object.values(j.entities ?? {})) if (e.sitelinks?.enwiki) byTitle.set(e.sitelinks.enwiki.title, e);
  for (const p of batch) {
    const e = byTitle.get(p.title) ?? [...byTitle.values()].find((x) => x.sitelinks.enwiki.title.toLowerCase() === p.title.toLowerCase());
    if (!e) { out.push({ slug: p.slug, title: p.title, missing: true }); continue; }
    const c = e.claims ?? {};
    const human = (c.P31 ?? []).some((x) => item(x) === 'Q5');
    const rec = {
      slug: p.slug, title: p.title, enwiki: e.sitelinks.enwiki.title, qid: e.id, human, desc: e.descriptions?.en?.value,
      born: time(best(c, 'P569')), died: time(best(c, 'P570')), bornIn: item(best(c, 'P19')), diedIn: item(best(c, 'P20')),
      imdb: str(best(c, 'P345')), ibdb: str(best(c, 'P1220')), image: str(best(c, 'P18')),
    };
    if (rec.bornIn) placeIds.add(rec.bornIn);
    if (rec.diedIn) placeIds.add(rec.diedIn);
    out.push(rec);
  }
}

// Places: the English label and the country (P17) label, for "Cleveland, Ohio, United States"-style display.
const places = {};
const ids = [...placeIds];
const countryIds = new Set();
const adminIds = new Set();
for (let i = 0; i < ids.length; i += 50) {
  const j = await api({ action: 'wbgetentities', ids: ids.slice(i, i + 50).join('|'), props: 'labels|claims', languages: 'en' });
  for (const [id, e] of Object.entries(j.entities ?? {})) {
    const country = item(best(e.claims, 'P17'));
    const admin = item(best(e.claims, 'P131'));
    places[id] = { label: e.labels?.en?.value, country, admin };
    if (country) countryIds.add(country);
    if (admin) adminIds.add(admin);
  }
}
// For "City, State": climb "located in" (P131) up to four levels until a US state or other first-level division.
const STATE = ['Q35657', 'Q107390', 'Q10864048', 'Q11828004', 'Q1221156'];
const ents = {};
const fetchIds = async (list) => {
  const need = [...new Set(list)].filter((id) => id && !ents[id]);
  for (let i = 0; i < need.length; i += 50) {
    const j = await api({ action: 'wbgetentities', ids: need.slice(i, i + 50).join('|'), props: 'labels|claims', languages: 'en' });
    for (const [id, e] of Object.entries(j.entities ?? {})) ents[id] = { label: e.labels?.en?.value, p131: item(best(e.claims, 'P131')), isState: (e.claims?.P31 ?? []).some((x) => STATE.includes(item(x))) };
  }
};
await fetchIds([...countryIds, ...adminIds]);
const cursor = new Map(Object.entries(places).map(([id, p]) => [id, p.admin]));
for (let level = 0; level < 4; level++) {
  await fetchIds([...cursor.values()]);
  for (const [id, a] of cursor) {
    if (!a || places[id].state) { cursor.delete(id); continue; }
    if (ents[a]?.isState) { places[id].state = ents[a].label; cursor.delete(id); } else cursor.set(id, ents[a]?.p131);
  }
}
for (const p of Object.values(places)) { p.countryLabel = ents[p.country]?.label; p.adminLabel = ents[p.admin]?.label; }
console.error(`${out.filter((o) => o.qid).length} matched, ${out.filter((o) => o.missing).length} not found`);
const blob = gzipSync(Buffer.from(JSON.stringify({ people: out, places }))).toString('base64');
for (let i = 0; i < blob.length; i += 4000) console.log('B64:' + blob.slice(i, i + 4000));
console.log('END');

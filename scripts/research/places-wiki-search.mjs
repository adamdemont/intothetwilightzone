#!/usr/bin/env node
// Read-only lookup for the Places pass, run on GitHub by research.yml: for every real place with no coordinates of
// its own or a single source, the top Wikipedia search results for its name and town, with each article's short
// description, coordinates and opening sentences. A person decides which article, if any, is about the place itself.
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { parse } from 'yaml';
const repo = resolve(dirname(new URL(import.meta.url).pathname), '../..');
const UA = 'IntoTheTwilightZoneFanSite/1.0 (non-commercial fan site; https://intothetwilightzone.com)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; i < 5; i++) {
    try { const r = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } }); if (r.status === 429 || r.status >= 500) { await sleep(4000 * 2 ** i); continue; } return r.ok ? await r.json() : null; } catch { await sleep(3000); }
  }
  return null;
}
const dir = join(repo, 'src/content/locations');
for (const f of readdirSync(dir).sort()) {
  const rec = parse(readFileSync(join(dir, f), 'utf8'));
  if (rec.kind === 'in-story' || rec.duplicate_of) continue;
  if (typeof rec.lat === 'number' && (rec.sources ?? []).length > 1) continue;
  const q = [rec.name.replace(/\s*\(.*?\)/g, ''), rec.city].filter(Boolean).join(' ');
  const s = await get(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', list: 'search', srsearch: q, srlimit: '4' })}`);
  const titles = (s?.query?.search ?? []).map((x) => x.title);
  const out = { id: f.slice(0, -5), name: rec.name, q, articles: [] };
  if (titles.length) {
    const j = await get(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'coordinates|description|extracts|info', inprop: 'url', exintro: '1', explaintext: '1', exsentences: '2', titles: titles.join('|') })}`);
    for (const p of j?.query?.pages ?? []) out.articles.push({ title: p.title, url: p.fullurl, coords: p.coordinates?.[0] ? [p.coordinates[0].lat, p.coordinates[0].lon] : null, description: p.description, extract: (p.extract ?? '').slice(0, 300) });
  }
  console.log(JSON.stringify(out));
  await sleep(400);
}

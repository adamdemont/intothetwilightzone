#!/usr/bin/env node
// Read-only lookup for the Places pass (docs/plans/overnight-media-places-2026-11-30.md), run on GitHub by
// research.yml. For every real place: the coordinates, short description and lead sentence of each Wikipedia
// article the record cites, and OpenStreetMap's geocode of its address (Nominatim, one request a second, as its
// usage policy asks). Prints one JSON line per place. A person decides which result describes the place itself.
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
const urlsIn = (o, acc = []) => { if (typeof o === 'string') { if (/^https?:\/\//.test(o)) acc.push(o); } else if (o && typeof o === 'object') for (const v of Object.values(o)) urlsIn(v, acc); return acc; };
const dir = join(repo, 'src/content/locations');
for (const f of readdirSync(dir).sort()) {
  const rec = parse(readFileSync(join(dir, f), 'utf8'));
  if (rec.kind === 'in-story') continue;
  const id = f.slice(0, -5);
  const titles = [...new Set(urlsIn(rec).map((u) => u.match(/^https?:\/\/en\.(?:m\.)?wikipedia\.org\/wiki\/([^#?]+)/)?.[1]).filter(Boolean).map((t) => decodeURIComponent(t).replace(/_/g, ' ')))];
  const out = { id, name: rec.name, address: rec.address, city: rec.city, articles: [] };
  if (titles.length) {
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'coordinates|description|extracts', exintro: '1', explaintext: '1', exsentences: '3', titles: titles.join('|') });
    const j = await get(`https://en.wikipedia.org/w/api.php?${q}`);
    for (const p of j?.query?.pages ?? []) out.articles.push({ title: p.title, coords: p.coordinates?.[0] ? [p.coordinates[0].lat, p.coordinates[0].lon] : null, description: p.description, extract: (p.extract ?? '').slice(0, 600) });
    await sleep(300);
  }
  const addr = rec.address ? [rec.address, rec.city, rec.region, rec.country].filter(Boolean).join(', ') : null;
  for (const q of [addr, [rec.name.replace(/\s*\(.*?\)/g, ''), rec.city, rec.region, rec.country].filter(Boolean).join(', ')].filter(Boolean)) {
    const j = await get(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=2&q=${encodeURIComponent(q)}`);
    (out.osm ??= []).push({ q, hits: (j ?? []).map((h) => ({ lat: +h.lat, lng: +h.lon, name: h.display_name, type: `${h.category}/${h.type}`, osm: `https://www.openstreetmap.org/${h.osm_type}/${h.osm_id}` })) });
    await sleep(1100);
  }
  console.log(JSON.stringify(out));
}

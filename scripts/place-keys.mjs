// Adds a commons place key (`place_key`) to every real-world place record: the town or city it is in, from Adam's
// places API (https://data.adamdemont.com, commons docs/PLACES.md). In-story places are skipped.
// Plan: docs/plans/commons-tables-2026-12-15.md, step 3; decision 0025.
//
// A key is written only when the API's answer is certain: a locality whose name is the record's `city`, in the same
// country, and within 25 miles of the record's own position (its lat/lng, else data/fan/geo.yaml). A record with no
// city (a whole region or country) takes the state or country of that name. Anything else is left without a key and
// listed in the report, never guessed. Existing keys are kept unless --refresh.
//
//   node scripts/place-keys.mjs            report only
//   node scripts/place-keys.mjs --write    also write place_key into the records
// Runs in GitHub Actions (.github/workflows/place-keys.yml), because cloud sessions cannot reach the API.
// PLACES_API_KEY is sent if set (the API only needs one if Adam turns its key on).
import { readFileSync, writeFileSync, readdirSync, appendFileSync } from 'node:fs';
import { parse } from 'yaml';

const API = process.env.PLACES_API ?? 'https://data.adamdemont.com';
const DIR = 'src/content/locations';
const write = process.argv.includes('--write');
const refresh = process.argv.includes('--refresh');
const MAX_MILES = 25;

const COUNTRY = { 'united states': 'US', usa: 'US', canada: 'CA', 'united kingdom': 'GB', uk: 'GB', france: 'FR', japan: 'JP', mexico: 'MX', philippines: 'PH', austria: 'AT', vietnam: 'VN' };
const code = (c) => (/^[A-Z]{2}$/.test(String(c ?? '')) ? c : COUNTRY[String(c ?? '').toLowerCase()]);
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^(the|city of|town of)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
const miles = (a, b, c, d) => {
  const r = (x) => (x * Math.PI) / 180;
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
};

async function search(q, params) {
  const u = new URL('/places/search', API);
  u.search = new URLSearchParams({ q, limit: '10', ...params }).toString();
  const headers = { 'User-Agent': 'place-keys-script' };
  if (process.env.PLACES_API_KEY) headers.Authorization = `Bearer ${process.env.PLACES_API_KEY}`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(u, { headers });
    if (res.ok) return res.json();
    if (attempt >= 3 || res.status < 500) throw new Error(`${u}: HTTP ${res.status} ${await res.text()}`);
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
}

const geo = parse(readFileSync('data/fan/geo.yaml', 'utf8')) ?? {};
const found = [], left = [], kept = [];
for (const file of readdirSync(DIR).filter((f) => f.endsWith('.yaml')).sort()) {
  const slug = file.replace(/\.yaml$/, '');
  const path = `${DIR}/${file}`;
  const text = readFileSync(path, 'utf8');
  const r = parse(text);
  if (r.kind === 'in-story') continue;
  if (r.place_key && !refresh) { kept.push(slug); continue; }
  const cc = code(r.country);
  const lat = r.lat ?? geo[slug]?.lat, lng = r.lng ?? geo[slug]?.lng;
  // "Los Angeles (Granada Hills)": the town is the part before the brackets.
  const city = r.city ? String(r.city).replace(/\s*\(.*\)\s*$/, '').trim() : '';
  let pick = null, why = '';
  if (!cc) why = `country "${r.country ?? ''}" not recognized`;
  else if (city) {
    const hits = (await search(city, { types: 'Locality', country: cc, ...(lat != null ? { lat, lon: lng } : {}) }))
      .filter((h) => norm(String(h.name).split(',')[0]) === norm(city));
    if (lat == null) why = 'no position to confirm which town of that name';
    else {
      const near = hits.map((h) => ({ h, d: h.lat == null ? Infinity : miles(lat, lng, h.lat, h.lon) })).sort((a, b) => a.d - b.d)[0];
      if (near && near.d <= MAX_MILES) pick = { ...near.h, miles: Math.round(near.d * 10) / 10 };
      else why = hits.length ? `nearest "${city}" is ${Math.round(near.d)} miles away` : `no town named "${city}" in ${cc}`;
    }
  } else if (r.region || r.country) {
    const name = r.region ?? r.country;
    const hits = (await search(name, { types: 'State,Country', country: cc })).filter((h) => norm(String(h.name).split(',')[0]) === norm(name));
    if (hits.length === 1) pick = hits[0];
    else why = hits.length ? `${hits.length} places named "${name}"` : `no state or country named "${name}"`;
  } else why = 'no city, region or country';
  if (!pick) { left.push({ slug, name: r.name, why }); continue; }
  found.push({ slug, name: r.name, key: pick.key, place: pick.name, miles: pick.miles });
  if (write) {
    const line = `place_key: ${pick.key}`;
    let out;
    if (/^place_key:.*$/m.test(text)) out = text.replace(/^place_key:.*$/m, line);
    else {
      // After the last of city / region / country, so it sits with the address fields.
      const lines = text.split('\n');
      const at = Math.max(...['city', 'region', 'country'].map((k) => lines.findIndex((l) => l.startsWith(`${k}:`))));
      lines.splice(at >= 0 ? at + 1 : 1, 0, line);
      out = lines.join('\n');
    }
    writeFileSync(path, out);
  }
}

const report = [
  `## Commons place keys`,
  ``,
  `${found.length} found${write ? ' and written' : ''}, ${kept.length} already had one, ${left.length} left without a key.`,
  ``,
  ...(left.length ? ['### Left without a key (not guessed)', '', '| Record | Why |', '| --- | --- |', ...left.map((x) => `| ${x.slug} | ${x.why} |`), ''] : []),
  '### Found',
  '',
  '| Record | Key | Place | Miles from the record |',
  '| --- | --- | --- | --- |',
  ...found.map((x) => `| ${x.slug} | \`${x.key}\` | ${x.place} | ${x.miles ?? ''} |`),
  '',
].join('\n');
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);

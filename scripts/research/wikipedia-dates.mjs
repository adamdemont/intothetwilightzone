#!/usr/bin/env node
// Reads the birth and death dates in the infobox of English Wikipedia articles, for people whose record and Wikidata
// disagree (scripts/research/wikidata-people.mjs). Read-only: prints, per article, the {{birth date}} / {{death date
// and age}} templates found and the dates they give, for a person to check. Input: scripts/research/wikipedia-dates.txt,
// one "slug | Article title" per line. Runs on GitHub (.github/workflows/research.yml).
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const UA = 'IntoTheTwilightZone research (non-commercial fan site; batched read-only lookups)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const list = (await readFile('scripts/research/wikipedia-dates.txt', 'utf8')).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => { const [slug, title] = l.split('|').map((x) => x.trim()); return { slug, title }; });
const pad = (n) => String(n).padStart(2, '0');
// {{birth date|1907|11|16}}, {{Birth date and age|df=y|1931|12|14}}, {{death date and age|1997|9|9|1907|11|16}}
function dates(text) {
  const out = {};
  for (const m of text.matchAll(/\{\{\s*(birth|death)[ _](?:date|year)(?:[ _]and[ _]age)?\s*\|([^}]*)\}\}/gi)) {
    const nums = m[2].split('|').map((x) => x.trim()).filter((x) => /^\d+$/.test(x));
    if (!nums.length) continue;
    const [y, mo, d] = nums;
    const v = d ? `${y}-${pad(mo)}-${pad(d)}` : mo ? `${y}-${pad(mo)}` : y;
    const k = m[1].toLowerCase() === 'birth' ? 'born' : 'died';
    out[k] ??= v;
  }
  const bd = text.match(/\|\s*birth_date\s*=([^\n]*)/), dd = text.match(/\|\s*death_date\s*=([^\n]*)/);
  return { ...out, birth_field: bd?.[1]?.trim().slice(0, 160), death_field: dd?.[1]?.trim().slice(0, 160) };
}
const all = [];
for (let i = 0; i < list.length; i += 20) {
  const batch = list.slice(i, i + 20);
  await sleep(1500);
  const url = 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', prop: 'revisions', rvprop: 'content|ids', rvslots: 'main', redirects: '1', titles: batch.map((b) => b.title).join('|') });
  let j = {};
  try { j = await (await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000) })).json(); } catch (e) { console.error(e.message); }
  const norm = new Map([...(j.query?.normalized ?? []), ...(j.query?.redirects ?? [])].map((x) => [x.from, x.to]));
  for (const b of batch) {
    let t = b.title; while (norm.has(t)) t = norm.get(t);
    const page = (j.query?.pages ?? []).find((p) => p.title === t);
    const rev = page?.revisions?.[0];
    const text = rev?.slots?.main?.content ?? '';
    const o = { slug: b.slug, title: t, revid: rev?.revid, ...dates(text) };
    all.push(o);
    console.log(JSON.stringify(o));
  }
}
// The whole result once more as one gzipped, base64-encoded block (lines starting B64:), easy to copy out of the log.
const blob = gzipSync(Buffer.from(JSON.stringify(all))).toString('base64');
for (let i = 0; i < blob.length; i += 4000) console.log('B64:' + blob.slice(i, i + 4000));

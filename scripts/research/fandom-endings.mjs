#!/usr/bin/env node
// Endings from the Twilight Zone Wiki (Adam, 2026-11-28 21:42 UTC: the fan wiki may be the main source for the endings
// no published review tells, each checked against its episode). For every episode with no entry in
// data/fan/endings.yaml, finds the episode's page on twilightzone.fandom.com and prints the end of its plot, so a person
// can write the ending in their own words and check it against the episode's synopsis. Nothing is copied into the site.
//
// Read-only: prints one JSON line per episode. Runs on GitHub (research.yml); the cloud sandbox cannot reach the wiki.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const UA = 'IntoTheTwilightZone.com research (non-commercial fan site; https://intothetwilightzone.com/)';
const API = 'https://twilightzone.fandom.com/api.php';
const endings = YAML.parse(fs.readFileSync(path.join(root, 'data/fan/endings.yaml'), 'utf8')) ?? {};
const YEARS = { 1985: /198[5-9]/, 2002: /200[23]/, 2019: /20(19|20)/ };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000) });
    if (res.status === 429 || res.status >= 500) { await sleep(3000 * (i + 1)); continue; }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  throw new Error('retries');
}
const norm = (s) => String(s).toLowerCase().replace(/&amp;/g, '&').replace(/\s*\(.*?\)\s*/g, ' ').replace(/[^a-z0-9]+/g, ' ').replace(/^(the|a|an) /, '').trim();

function plain(w) {
  let s = w.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[\s\S]*?<\/ref>/gi, '');
  for (let i = 0; i < 6; i++) s = s.replace(/\{\{[^{}]*\}\}/g, '');
  s = s.replace(/\[\[(?:File|Image|Category):[^\]]*\]\]/gi, '').replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2').replace(/\[\[([^\]]*)\]\]/g, '$1')
    .replace(/\[https?:\/\/\S+\s([^\]]*)\]/g, '$1').replace(/'''?/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
  return s.split(/\n{2,}|\n(?=[*#])/).map((p) => p.replace(/\s+/g, ' ').trim()).filter((p) => p && !p.startsWith('='));
}
function section(w, want) {
  const lines = w.split('\n');
  let start = -1, level = 0;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(={2,6})\s*(.*?)\s*\1\s*$/);
    if (!m) continue;
    if (start >= 0 && m[1].length <= level) return lines.slice(start + 1, i).join('\n');
    if (start < 0 && want(m[2])) { start = i; level = m[1].length; }
  }
  return start >= 0 ? lines.slice(start + 1).join('\n') : undefined;
}
const wikitext = async (title) => (await get(`${API}?action=parse&page=${encodeURIComponent(title)}&prop=wikitext&redirects=1&format=json&formatversion=2`)).parse?.wikitext ?? '';

async function findPage(title, series) {
  const tries = [title, `${title} (${series})`, `${title} (The Twilight Zone ${series})`, `${title} (${series} series)`];
  const hits = new Set();
  for (const q of [title, `${title} Twilight Zone ${series}`]) {
    try {
      const j = await get(`${API}?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=10&format=json&formatversion=2`);
      for (const x of j.query?.search ?? []) hits.add(x.title);
    } catch {}
  }
  const cands = [...new Set([...tries, ...[...hits].filter((h) => norm(h) === norm(title))])];
  let fallback;
  for (const c of cands) {
    let w = '';
    try { w = await wikitext(c); } catch { continue; }
    if (!w || /^#redirect/i.test(w.trim())) continue;
    if (YEARS[series].test(w.slice(0, 4000)) || c.includes(series)) return { page: c, w };
    fallback ??= { page: c, w };
  }
  return fallback ? { ...fallback, unsure: true } : { hits: [...hits].slice(0, 8) };
}

const out = [];
for (const s of ['1985', '2002', '2019']) {
  for (const f of fs.readdirSync(path.join(root, 'src/content/episodes', s)).filter((x) => x.endsWith('.yaml')).sort()) {
    const id = `${s}/${f.slice(0, -5)}`;
    if (endings[id]) continue;
    const d = YAML.parse(fs.readFileSync(path.join(root, 'src/content/episodes', s, f), 'utf8'));
    const row = { id, title: d.title };
    try {
      const p = await findPage(d.title, s);
      if (p.page) {
        row.page = `https://twilightzone.fandom.com/wiki/${encodeURIComponent(p.page.replace(/ /g, '_'))}`;
        if (p.unsure) row.unsure = true;
        const sec = section(p.w, (h) => /^(plot|synopsis|summary|story|plot summary|episode summary)$/i.test(h.trim()))
          ?? section(p.w, (h) => /plot|synopsis|summary/i.test(h));
        const paras = sec ? plain(sec).filter((x) => !/^(opening|closing) narration/i.test(x)) : [];
        if (paras.length) { let t = paras.slice(-3).join(' '); if (t.length > 1600) t = '…' + t.slice(-1600); row.plot = t; row.paras = paras.length; }
        else { row.heads = (p.w.match(/^={2,6}[^=\n]+={2,6}\s*$/gm) ?? []).slice(0, 12); row.len = p.w.length; }
        const cl = section(p.w, (h) => /closing narration/i.test(h)); if (cl) row.closing = plain(cl).join(' ').slice(0, 600);
      } else row.hits = p.hits;
    } catch (e) { row.error = String(e.message ?? e).slice(0, 80); }
    console.log(JSON.stringify(row));
    await sleep(400);
  }
}
console.error('done');

#!/usr/bin/env node
// Endings research (docs/plans/explore-framework-2026-11-28.md, section 7; Adam, 2026-11-28: endings cite a named,
// published review or guide). For every episode record, reads the plot its Wikipedia article gives (the "Plot"
// section, the section an anchor names, or the episode's summary in a season list) and prints its last paragraphs,
// where the ending is told. For the 1959 series it also finds the episode's review on The Twilight Zone Vortex (a
// published blog review, used as a second source). A person writes each ending in their own words from these and
// cites both; nothing here is copied into the site.
//
// Read-only: prints one JSON line per episode. Runs on GitHub (research.yml); the cloud sandbox cannot reach these sites.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const UA = 'IntoTheTwilightZone.com research (non-commercial fan site; https://intothetwilightzone.com/)';
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : undefined;
const endings = YAML.parse(fs.readFileSync(path.join(root, 'data/fan/endings.yaml'), 'utf8')) ?? {};

async function get(url) {
  for (let i = 0; i < 3; i++) {
    const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000) });
    if (res.status === 429 || res.status >= 500) { await new Promise((r) => setTimeout(r, 3000 * (i + 1))); continue; }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  }
  throw new Error('retries');
}

/** Wikitext to plain text, roughly: references, templates, files and markup removed. */
function plain(w) {
  let s = w.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[\s\S]*?<\/ref>/gi, '');
  for (let i = 0; i < 6; i++) s = s.replace(/\{\{[^{}]*\}\}/g, '');
  s = s.replace(/\[\[(?:File|Image):[^\]]*\]\]/gi, '').replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2').replace(/\[\[([^\]]*)\]\]/g, '$1')
    .replace(/\[https?:\/\/\S+\s([^\]]*)\]/g, '$1').replace(/'''?/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
  return s.split(/\n{2,}/).map((p) => p.replace(/\s+/g, ' ').trim()).filter((p) => p && !p.startsWith('='));
}
const raw = new Map();
// The parse API follows redirects (many episode articles moved), which action=raw does not.
const wikitext = async (title, host = 'en.wikipedia.org', api = '/w/api.php') => {
  const k = `${host}|${title}`;
  if (!raw.has(k)) raw.set(k, (async () => {
    // The API answers a throttled request with an error object and status 200: wait and ask again.
    for (let i = 0; i < 5; i++) {
      const j = JSON.parse(await get(`https://${host}${api}?action=parse&page=${encodeURIComponent(title)}&prop=wikitext&redirects=1&format=json&formatversion=2&maxlag=5`));
      if (j.parse?.wikitext != null) return j.parse.wikitext;
      if (j.error?.code === 'missingtitle') return '';
      await new Promise((r) => setTimeout(r, 4000 * (i + 1)));
    }
    throw new Error('wikipedia kept refusing');
  })());
  return raw.get(k);
};
/** The Twilight Zone Wiki (fan wiki, a second source only): the episode's page, found by search. */
async function fandom(title, series) {
  try {
    const j = JSON.parse(await get(`https://twilightzone.fandom.com/api.php?action=query&list=search&srsearch=${encodeURIComponent(title)}&srlimit=8&format=json&formatversion=2`));
    const hits = (j.query?.search ?? []).map((x) => x.title);
    const want = hits.find((h) => norm(h.replace(/\s*\(.*\)$/, '')) === norm(title) && h.includes(series)) ?? hits.find((h) => norm(h.replace(/\s*\(.*\)$/, '')) === norm(title));
    if (!want) return undefined;
    const w = await wikitext(want, 'twilightzone.fandom.com', '/api.php');
    const sec = section(w, (h) => /^(plot|synopsis|summary|story|plot summary)$/i.test(h.trim()));
    const paras = sec ? plain(sec).filter((p) => !/narration/i.test(p.slice(0, 40))) : [];
    if (!paras.length) return { page: `https://twilightzone.fandom.com/wiki/${encodeURIComponent(want.replace(/ /g, '_'))}` };
    let text = paras.slice(-2).join(' ');
    if (text.length > 1100) text = '…' + text.slice(-1100);
    return { page: `https://twilightzone.fandom.com/wiki/${encodeURIComponent(want.replace(/ /g, '_'))}`, plot: text };
  } catch { return undefined; }
}
const norm = (s) => String(s).toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]+/g, ' ').replace(/^(the|a|an) /, '').trim();

/** The section whose heading matches (Plot, Plot summary, Synopsis; or the anchor's own heading). */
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

/** A season list's summary for one episode ({{Episode list ... |Title=... |ShortSummary=...}}). */
function listSummary(w, title) {
  const blocks = w.split(/\{\{\s*Episode list/i).slice(1);
  for (const b of blocks) {
    const t = b.match(/\|\s*Title\s*=\s*([^\n|]*)/i)?.[1];
    if (!t || norm(plain(t).join(' ')) !== norm(title)) continue;
    const sm = b.match(/\|\s*ShortSummary\s*=\s*([\s\S]*?)(?:\n\s*\|\s*\w+\s*=|\n\}\})/i)?.[1];
    return sm ? plain(sm).join(' ') : undefined;
  }
  return undefined;
}

async function vortex(title) {
  try {
    const j = JSON.parse(await get(`https://twilightzonevortex.blogspot.com/feeds/posts/default?alt=json&max-results=25&q=${encodeURIComponent(title)}`));
    const posts = (j.feed?.entry ?? []).map((e) => ({ t: e.title?.$t ?? '', u: e.link?.find((l) => l.rel === 'alternate')?.href, d: e.published?.$t?.slice(0, 10), a: e.author?.[0]?.name?.$t }));
    const hit = posts.find((p) => norm(p.t.replace(/[“”"]/g, '')) === norm(title)) ?? posts.find((p) => norm(p.t).includes(norm(title)) && !/podcast|top \d|list|ranking|marathon|guide|season/i.test(p.t));
    return hit;
  } catch { return undefined; }
}

const dir = path.join(root, 'src/content/episodes');
const eps = [];
for (const s of fs.readdirSync(dir).sort()) for (const f of fs.readdirSync(path.join(dir, s)).filter((x) => x.endsWith('.yaml')).sort()) {
  const id = `${s}/${f.slice(0, -5)}`;
  if (only && !only.has(id) && !only.has(s)) continue;
  eps.push({ id, d: YAML.parse(fs.readFileSync(path.join(dir, s, f), 'utf8')) });
}
let next = 0;
async function worker() {
  while (next < eps.length) {
    const { id, d } = eps[next++];
    const out = { id, title: d.title, has: Boolean(endings[id]) };
    const wiki = d.links?.wikipedia ?? (d.sources ?? []).map((x) => x.url).find((u) => /en\.wikipedia\.org\/wiki\/List_of|en\.wikipedia\.org\/wiki\/The_Twilight_Zone_\(\d{4}/.test(u ?? ''));
    try {
      if (wiki) {
        const u = new URL(wiki);
        const title = decodeURIComponent(u.pathname.replace('/wiki/', '')).replace(/_/g, ' ');
        const anchor = decodeURIComponent(u.hash.slice(1)).replace(/_/g, ' ');
        const w = await wikitext(title);
        let paras;
        if (/^List of|^The Twilight Zone \(\d{4}/.test(title)) {
          const sm = listSummary(w, d.title);
          if (sm) paras = [sm];
          else if (/^The Twilight Zone \(\d{4}/.test(title)) {
            // Some series pages keep the episodes on a separate list page.
            const lt = `List of ${title} episodes`.replace('List of The Twilight Zone (2002 TV series) episodes', 'List of The Twilight Zone (2002 TV series) episodes');
            try { const s2 = listSummary(await wikitext(lt), d.title); if (s2) { paras = [s2]; out.wiki = `https://en.wikipedia.org/wiki/${encodeURIComponent(lt.replace(/ /g, '_'))}`; } } catch {}
          }
        } else {
          const sec = section(w, anchor ? (h) => norm(h) === norm(anchor) : (h) => /^(plot|plot summary|synopsis|summary|story|plot and narration)$/i.test(h.trim()))
            ?? (anchor ? undefined : section(w, (h) => /plot|synopsis/i.test(h)));
          if (sec) paras = plain(sec).filter((p) => !/^(Opening|Closing) narration/i.test(p));
          // Many revival episodes' articles redirect to the season list: read the episode's entry there.
          if (!paras?.length && /\{\{\s*Episode list/i.test(w)) { const sm = listSummary(w, d.title); if (sm) paras = [sm]; }
        }
        out.wiki ??= wiki;
        if (paras?.length) {
          let text = paras.slice(-2).join(' ');
          if (text.length > 1100) text = '…' + text.slice(-1100);
          out.plot = text;
          out.paras = paras.length;
        } else { out.plot_missing = true; out.heads = (w.match(/^={2,6}[^=\n]+={2,6}\s*$/gm) ?? []).slice(0, 12); out.len = w.length; }
      } else out.no_wiki = true;
    } catch (e) { out.error = String(e.message ?? e).slice(0, 80); }
    { const v = await vortex(d.title); if (v) out.vortex = v; }
    // No ending in Wikipedia (the revival lists give only a teaser): the fan wiki's plot, to be checked against a review.
    if (!out.plot || d.series === '2002' || d.series === '2019') { const f = await fandom(d.title, d.series); if (f) out.fandom = f; }
    console.log(JSON.stringify(out));
  }
}
await Promise.all(Array.from({ length: Number(process.env.WORKERS ?? 2) }, worker));
// Twilight Zone: The Movie (1983): every paragraph of its plot, one segment after another.
try {
  const w = await wikitext('Twilight Zone: The Movie');
  const sec = section(w, (h) => /^plot$/i.test(h.trim()));
  console.log(JSON.stringify({ id: 'films/twilight-zone-the-movie', title: 'Twilight Zone: The Movie', wiki: 'https://en.wikipedia.org/wiki/Twilight_Zone:_The_Movie', paras: sec ? plain(sec) : [] }));
} catch (e) { console.log(JSON.stringify({ id: 'films/twilight-zone-the-movie', error: String(e.message ?? e) })); }
console.error(`done: ${eps.length} episodes`);

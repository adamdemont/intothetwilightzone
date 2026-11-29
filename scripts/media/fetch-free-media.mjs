#!/usr/bin/env node
// Finds free pictures and checks embeddable media for records, where the network is open (GitHub Actions;
// cloud sessions can reach only a few hosts). Nothing here goes onto the site by itself: a person looks at every
// picture, writes its alt text and imports it with scripts/import-images.mjs (decision 0009).
//
//   node scripts/media/fetch-free-media.mjs <out-dir> [--images] [--embeds] [--limit N]
//
// --images: for people, places and organizations with no picture yet, reads the lead picture of the record's own
//   Wikipedia article (only pictures Wikipedia marks free), then the Commons file page's machine-readable license,
//   author, date and description. Keeps public domain, CC0, CC BY and CC BY-SA only; skips logos, posters, covers,
//   screenshots and anything flagged non-free. Saves a 640 px copy and writes <out-dir>/manifest.json.
// --embeds: for every YouTube, Vimeo, Spotify, SoundCloud and Internet Archive link in the records, asks the host's
//   oEmbed or metadata API who uploaded it, whether it can be embedded, and (Internet Archive) its license and
//   audio files. Writes <out-dir>/embeds.json.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { parse } from 'yaml';

const repo = resolve(dirname(new URL(import.meta.url).pathname), '../..');
const out = resolve(process.argv[2] ?? 'media-incoming');
const args = process.argv.slice(3);
const LIMIT = Number(args[args.indexOf('--limit') + 1]) || 100000;
mkdirSync(out, { recursive: true });
const UA = 'IntoTheTwilightZoneFanSite/1.0 (non-commercial fan site; https://intothetwilightzone.com)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, { json = true, tries = 6 } = {}) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
      if (r.status === 429 || r.status >= 500) { await sleep(5000 * 2 ** i); continue; }
      if (!r.ok) return { status: r.status };
      return { status: r.status, body: json ? await r.json() : Buffer.from(await r.arrayBuffer()) };
    } catch (e) { await sleep(3000 * 2 ** i); }
  }
  return { status: 0 };
}
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.yaml') ? [join(d, e.name)] : []);
const content = join(repo, 'src/content');
const strip = (h = '') => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const urlsIn = (o, acc = []) => { if (typeof o === 'string') { if (/^https?:\/\//.test(o)) acc.push(o); } else if (o && typeof o === 'object') for (const v of Object.values(o)) urlsIn(v, acc); return acc; };

if (args.includes('--images')) {
  const imgs = parse(readFileSync(join(repo, 'data/images/images.yaml'), 'utf8')) ?? [];
  const have = new Set(imgs.flatMap((i) => i.records));
  const usedFiles = new Set(imgs.map((i) => decodeURIComponent(i.source_url.split('/File:')[1] ?? '').replace(/_/g, ' ')));
  const cands = [];
  for (const [col, role] of [['people', 'portrait'], ['locations', 'place'], ['organizations', 'organization']]) {
    for (const f of walk(join(content, col))) {
      const key = `${col}/${f.slice(join(content, col).length + 1, -5)}`;
      if (have.has(key)) continue;
      const rec = parse(readFileSync(f, 'utf8')) ?? {};
      const name = rec.name ?? rec.title; if (!name) continue;
      // The record's own article: a Wikipedia link whose title is the record's name (a "(actor)" note is allowed).
      const wp = urlsIn(rec).map((u) => u.match(/^https?:\/\/en\.(?:m\.)?wikipedia\.org\/wiki\/([^#?]+)/)?.[1]).filter(Boolean).map((t) => decodeURIComponent(t).replace(/_/g, ' '));
      const own = wp.find((t) => norm(t) === norm(name)) ?? (col !== 'people' ? wp.find((t) => norm(t).startsWith(norm(name)) || norm(name).startsWith(norm(t))) : undefined);
      if (own) cands.push({ key, col, role, name, article: own });
    }
  }
  console.error(`${cands.length} records without a picture have their own Wikipedia article`);
  // 1. Lead pictures Wikipedia marks free.
  for (let i = 0; i < cands.length; i += 50) {
    const batch = cands.slice(i, i + 50);
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'pageimages|pageprops', piprop: 'name', pilicense: 'free', ppprop: 'disambiguation', titles: batch.map((c) => c.article).join('|') });
    const r = await get(`https://en.wikipedia.org/w/api.php?${q}`);
    const map = new Map();
    for (const n of r.body?.query?.normalized ?? []) map.set(n.from, n.to);
    for (const n of r.body?.query?.redirects ?? []) map.set(n.from, n.to);
    const pages = new Map((r.body?.query?.pages ?? []).map((p) => [p.title, p]));
    for (const c of batch) {
      let t = c.article; for (let k = 0; k < 3 && map.has(t); k++) t = map.get(t);
      const p = pages.get(t);
      if (p && !p.missing && !p.pageprops?.disambiguation && p.pageimage) { c.file = p.pageimage.replace(/_/g, ' '); c.articleUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}`; }
    }
    await sleep(500);
  }
  const withFile = cands.filter((c) => c.file && !usedFiles.has(c.file));
  console.error(`${withFile.length} have a free lead picture`);
  // 2. The Commons file page's license, author, date and description.
  const meta = new Map();
  const files = [...new Set(withFile.map((c) => c.file))];
  for (let i = 0; i < files.length; i += 40) {
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '640', iiextmetadatalanguage: 'en', titles: files.slice(i, i + 40).map((f) => `File:${f}`).join('|') });
    const r = await get(`https://commons.wikimedia.org/w/api.php?${q}`);
    for (const p of r.body?.query?.pages ?? []) if (p.imageinfo?.[0]) meta.set(p.title.replace(/^File:/, ''), p.imageinfo[0]);
    await sleep(500);
  }
  const manifest = [], skipped = [];
  let n = 0;
  for (const c of withFile) {
    if (n >= LIMIT) break;
    const ii = meta.get(c.file);
    const why = (s) => skipped.push({ key: c.key, file: c.file, why: s });
    if (!ii) { why('no Commons file page (local to Wikipedia)'); continue; }
    const m = Object.fromEntries(Object.entries(ii.extmetadata ?? {}).map(([k, v]) => [k, v?.value]));
    const lic = strip(m.LicenseShortName ?? '');
    let license = null;
    if (/^(public domain|pd\b|no restrictions)/i.test(lic)) license = 'Public domain';
    else if (/^cc0/i.test(lic)) license = 'CC0 1.0';
    else { const cc = lic.match(/^CC BY(-SA)? ([1-4]\.0)( [A-Za-z]{2,3})?$/i); if (cc) license = `CC BY${cc[1] ? '-SA' : ''} ${cc[2]}${cc[3] ? ' ' + cc[3].trim().toLowerCase() : ''}`; }
    if (!license) { why(`license "${lic}"`); continue; }
    if (String(m.NonFree ?? '').toLowerCase() === 'true') { why('marked non-free'); continue; }
    if (/logo|poster|cover|screenshot|screen shot|title card|dvd|blu-?ray|album|signature|autograph/i.test(c.file)) { why('logo, poster, cover, screenshot or signature'); continue; }
    if (/Screenshots|Logos|Posters|Album covers|Book covers|Signatures/i.test(m.Categories ?? '')) { why(`category ${m.Categories}`); continue; }
    if (!/^image\/(jpeg|png|webp|tiff|gif)$/.test(ii.mime)) { why(`type ${ii.mime}`); continue; }
    const creator = strip(m.Artist ?? '') || strip(m.Credit ?? '');
    if (!creator) { why('no author'); continue; }
    const thumb = ii.thumburl ?? ii.url;
    const ext = ii.mime === 'image/png' ? 'png' : 'jpg';
    const stem = c.key.split('/').slice(1).join('-');
    const dir = join(out, c.col); mkdirSync(dir, { recursive: true });
    const file = `${c.col}/${stem}.${ext}`;
    if (!existsSync(join(out, file))) {
      const r = await get(thumb, { json: false });
      if (!r.body) { why(`download ${r.status}`); continue; }
      writeFileSync(join(out, file), r.body);
      await sleep(1200);
    }
    const pdReason = (m.Categories ?? '').split('|').filter((x) => /^PD[- ]|public domain/i.test(x)).slice(0, 2).join('; ');
    const date = strip(m.DateTimeOriginal ?? '');
    manifest.push({
      file, records: [c.key], role: c.role, name: c.name, article: c.articleUrl, commons_file: c.file,
      description: strip(m.ImageDescription ?? '').slice(0, 400), date_raw: date.slice(0, 80),
      creator: creator.length > 100 ? creator.slice(0, 97) + '...' : creator, creator_full: creator.slice(0, 300),
      license, license_url: license.startsWith('CC') ? (m.LicenseUrl ?? null) : null, license_reason: license === 'Public domain' ? (strip(m.UsageTerms ?? '') + (pdReason ? ` (${pdReason})` : '')).trim() : null,
      source_url: ii.descriptionurl, credit: strip(m.Credit ?? '').slice(0, 200), width: ii.thumbwidth, height: ii.thumbheight,
      restrictions: m.Restrictions ?? null,
    });
    n++;
    if (n % 25 === 0) { console.error(`${n} saved`); writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 1)); }
  }
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 1));
  writeFileSync(join(out, 'skipped.json'), JSON.stringify(skipped, null, 1));
  console.error(`saved ${manifest.length}, skipped ${skipped.length}`);
}

if (args.includes('--embeds')) {
  const found = new Map();
  for (const f of walk(content)) {
    const rec = parse(readFileSync(f, 'utf8')) ?? {};
    const key = f.slice(content.length + 1, -5);
    const ids = [];
    const yt = rec.links?.youtube; if (typeof yt === 'string' && /^[\w-]{11}$/.test(yt)) ids.push(`https://www.youtube.com/watch?v=${yt}`);
    for (const u of [...urlsIn(rec), ...ids]) if (/youtube\.com\/watch|youtu\.be\/|vimeo\.com\/|open\.spotify\.com\/(track|album|episode|show|playlist)|soundcloud\.com\/|archive\.org\/details\//.test(u)) {
      const e = found.get(u) ?? { url: u, records: [] }; e.records.push(key); found.set(u, e);
    }
  }
  const res = [];
  for (const e of found.values()) {
    const u = e.url;
    let o = { ...e };
    if (/youtube|youtu\.be/.test(u)) {
      const r = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(u)}`);
      o = { ...o, host: 'youtube', status: r.status, title: r.body?.title, author: r.body?.author_name, author_url: r.body?.author_url };
    } else if (/vimeo/.test(u)) {
      const r = await get(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(u)}`);
      o = { ...o, host: 'vimeo', status: r.status, title: r.body?.title, author: r.body?.author_name, author_url: r.body?.author_url, video_id: r.body?.video_id };
    } else if (/spotify/.test(u)) {
      const r = await get(`https://open.spotify.com/oembed?url=${encodeURIComponent(u)}`);
      o = { ...o, host: 'spotify', status: r.status, title: r.body?.title };
    } else if (/soundcloud/.test(u)) {
      const r = await get(`https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(u)}`);
      o = { ...o, host: 'soundcloud', status: r.status, title: r.body?.title, author: r.body?.author_name };
    } else {
      const id = u.match(/details\/([^/?#]+)/)[1];
      const r = await get(`https://archive.org/metadata/${id}`);
      const md = r.body?.metadata ?? {};
      o = { ...o, host: 'archive', status: r.status, id, title: md.title, mediatype: md.mediatype, collection: md.collection, licenseurl: md.licenseurl, rights: typeof md.rights === 'string' ? md.rights.slice(0, 300) : md.rights, creator: md.creator, date: md.date,
        audio: (r.body?.files ?? []).filter((x) => /VBR MP3|128Kbps MP3|64Kbps MP3/.test(x.format)).map((x) => ({ name: x.name, length: x.length, title: x.title })).slice(0, 40),
        video: (r.body?.files ?? []).filter((x) => /MPEG4|h\.264/.test(x.format)).map((x) => x.name).slice(0, 10) };
    }
    res.push(o);
    await sleep(400);
  }
  writeFileSync(join(out, 'embeds.json'), JSON.stringify(res, null, 1));
  console.error(`checked ${res.length} embeddable links`);
}

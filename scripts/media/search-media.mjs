#!/usr/bin/env node
// Finds candidates for a person to check, where the network is open (GitHub Actions). Nothing goes onto the site
// by itself.
//
//   node scripts/media/search-media.mjs <out-dir> [--youtube] [--commons]
//
// --youtube: runs each query in scripts/media/youtube-queries.txt on YouTube's search page and lists the first
//   results with their channel, the channel's badges (verified, official artist) and length, then asks YouTube's
//   oEmbed who uploaded each one. Writes <out-dir>/youtube-search.json. A person keeps only uploads by the rights
//   holder (decision 0019).
// --commons: for real places, organizations and events with no picture, finds Wikimedia Commons files near the
//   place's coordinates, files named for the record, and the lead pictures of every Wikipedia article the record
//   cites; reads each file's license, author and description; saves a 330 px preview of the free ones for a
//   contact sheet. Writes <out-dir>/commons-candidates.json.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { parse } from 'yaml';

const repo = resolve(dirname(new URL(import.meta.url).pathname), '../..');
const out = resolve(process.argv[2] ?? 'media-incoming');
const args = process.argv.slice(3);
mkdirSync(out, { recursive: true });
const UA = 'IntoTheTwilightZoneFanSite/1.0 (non-commercial fan site; https://intothetwilightzone.com)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, { type = 'json', tries = 6, headers = {} } = {}) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA, ...headers } });
      if (r.status === 429 || r.status >= 500) { await sleep(5000 * 2 ** i); continue; }
      if (!r.ok) return { status: r.status };
      const body = type === 'json' ? await r.json() : type === 'text' ? await r.text() : Buffer.from(await r.arrayBuffer());
      return { status: r.status, body };
    } catch (e) { await sleep(3000 * 2 ** i); }
  }
  return { status: 0 };
}
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.yaml') ? [join(d, e.name)] : []);
const content = join(repo, 'src/content');
const strip = (h = '') => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const urlsIn = (o, acc = []) => { if (typeof o === 'string') { if (/^https?:\/\//.test(o)) acc.push(o); } else if (o && typeof o === 'object') for (const v of Object.values(o)) urlsIn(v, acc); return acc; };
const txt = (r) => (r?.runs ?? []).map((x) => x.text).join('') || r?.simpleText || '';

if (args.includes('--youtube')) {
  const queries = readFileSync(join(repo, 'scripts/media/youtube-queries.txt'), 'utf8').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
  const res = [];
  for (const q of queries) {
    const r = await get(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en&gl=US`, { type: 'text', headers: { 'Accept-Language': 'en-US,en;q=0.9', Cookie: 'CONSENT=YES+1' } });
    const m = r.body?.match(/var ytInitialData = (\{.*?\});<\/script>/s);
    const hits = [];
    if (m) {
      const data = JSON.parse(m[1]);
      const find = (o) => { if (!o || typeof o !== 'object') return; if (o.videoRenderer) { hits.push(o.videoRenderer); return; } for (const v of Object.values(o)) find(v); };
      find(data);
    }
    const items = hits.slice(0, 12).map((v) => ({
      id: v.videoId, url: `https://www.youtube.com/watch?v=${v.videoId}`, title: txt(v.title), channel: txt(v.ownerText),
      channel_url: v.ownerText?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.canonicalBaseUrl,
      badges: (v.ownerBadges ?? []).map((b) => b.metadataBadgeRenderer?.style).filter(Boolean),
      length: txt(v.lengthText), published: txt(v.publishedTimeText), views: txt(v.viewCountText),
    }));
    for (const it of items) {
      const o = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(it.url)}`);
      it.oembed_status = o.status; it.oembed_author = o.body?.author_name; it.oembed_author_url = o.body?.author_url;
      await sleep(250);
    }
    res.push({ query: q, status: r.status, items });
    console.error(`${q}: ${items.length}`);
    await sleep(1500);
  }
  writeFileSync(join(out, 'youtube-search.json'), JSON.stringify(res, null, 1));
}

if (args.includes('--commons')) {
  const imgs = parse(readFileSync(join(repo, 'data/images/images.yaml'), 'utf8')) ?? [];
  const have = new Set(imgs.flatMap((i) => i.records));
  const usedFiles = new Set(imgs.map((i) => decodeURIComponent(i.source_url.split('/File:')[1] ?? '').replace(/_/g, ' ')));
  const recs = [];
  const EVENT_KINDS = new Set(['event', 'convention', 'memorial', 'attraction', 'legal']);
  for (const col of ['locations', 'organizations', 'works']) {
    for (const f of walk(join(content, col))) {
      const key = `${col}/${f.slice(join(content, col).length + 1, -5)}`;
      if (have.has(key)) continue;
      const rec = parse(readFileSync(f, 'utf8')) ?? {};
      if (col === 'locations' && rec.kind === 'in-story') continue;
      if (col === 'works' && !EVENT_KINDS.has(rec.kind)) continue;
      if (rec.duplicate_of) continue;
      const name = rec.name ?? rec.title; if (!name) continue;
      const articles = [...new Set(urlsIn(rec).map((u) => u.match(/^https?:\/\/en\.(?:m\.)?wikipedia\.org\/wiki\/([^#?]+)/)?.[1]).filter(Boolean).map((t) => decodeURIComponent(t).replace(/_/g, ' ')))];
      recs.push({ key, name, kind: rec.kind, city: rec.city, lat: rec.lat, lng: rec.lng, articles, files: new Map() });
    }
  }
  console.error(`${recs.length} records to search`);
  const addFile = (r, file, via) => { file = file.replace(/^File:/, '').replace(/_/g, ' '); if (usedFiles.has(file)) return; if (!r.files.has(file)) r.files.set(file, via); };
  for (const r of recs) {
    // 1. Lead pictures of the Wikipedia articles the record cites.
    if (r.articles.length) {
      const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'pageimages', piprop: 'name', pilicense: 'free', titles: r.articles.slice(0, 20).join('|') });
      const a = await get(`https://en.wikipedia.org/w/api.php?${q}`);
      for (const p of a.body?.query?.pages ?? []) if (p.pageimage) addFile(r, p.pageimage, `lead picture of Wikipedia: ${p.title}`);
      await sleep(300);
    }
    // 2. Files within 300 m of the place.
    if (r.lat && r.lng) {
      const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', list: 'geosearch', gscoord: `${r.lat}|${r.lng}`, gsradius: '300', gsnamespace: '6', gslimit: '12' });
      const g = await get(`https://commons.wikimedia.org/w/api.php?${q}`);
      for (const p of g.body?.query?.geosearch ?? []) addFile(r, p.title, `${Math.round(p.dist)} m from the place`);
      await sleep(300);
    }
    // 3. Files whose title or description names the record.
    const s = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', list: 'search', srsearch: `"${r.name.replace(/\s*\(.*?\)/g, '').replace(/"/g, '')}" filetype:bitmap`, srnamespace: '6', srlimit: '6' });
    const sr = await get(`https://commons.wikimedia.org/w/api.php?${s}`);
    for (const p of sr.body?.query?.search ?? []) addFile(r, p.title, 'Commons search for the name');
    await sleep(300);
  }
  // Licenses.
  const all = [...new Set(recs.flatMap((r) => [...r.files.keys()]))];
  const meta = new Map();
  for (let i = 0; i < all.length; i += 40) {
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '330', iiextmetadatalanguage: 'en', titles: all.slice(i, i + 40).map((f) => `File:${f}`).join('|') });
    const r = await get(`https://commons.wikimedia.org/w/api.php?${q}`);
    for (const p of r.body?.query?.pages ?? []) if (p.imageinfo?.[0]) meta.set(p.title.replace(/^File:/, ''), p.imageinfo[0]);
    await sleep(400);
  }
  const cands = [];
  mkdirSync(join(out, 'cands'), { recursive: true });
  let n = 0;
  for (const r of recs) {
    for (const [file, via] of r.files) {
      const ii = meta.get(file); if (!ii) continue;
      const m = Object.fromEntries(Object.entries(ii.extmetadata ?? {}).map(([k, v]) => [k, v?.value]));
      const lic = strip(m.LicenseShortName ?? '');
      let license = null;
      if (/^(public domain|pd\b|no restrictions)/i.test(lic)) license = 'Public domain';
      else if (/^cc0/i.test(lic)) license = 'CC0 1.0';
      else { const cc = lic.match(/^CC BY(-SA)? ([1-4]\.0)( [A-Za-z]{2,3})?$/i); if (cc) license = `CC BY${cc[1] ? '-SA' : ''} ${cc[2]}${cc[3] ? ' ' + cc[3].trim().toLowerCase() : ''}`; }
      if (!license || String(m.NonFree ?? '').toLowerCase() === 'true') continue;
      if (!/^image\/(jpeg|png|webp|tiff|gif)$/.test(ii.mime)) continue;
      if (/logo|poster|cover|screenshot|screen shot|title card|dvd|blu-?ray|album|signature|autograph|map\b|locator/i.test(file)) continue;
      if (/Screenshots|Logos|Posters|Album covers|Book covers|Signatures|Locator maps/i.test(m.Categories ?? '')) continue;
      const creator = strip(m.Artist ?? '') || strip(m.Credit ?? '');
      if (!creator) continue;
      const id = `c${String(++n).padStart(4, '0')}`;
      const pr = await get(ii.thumburl ?? ii.url, { type: 'buf' });
      if (!pr.body) continue;
      writeFileSync(join(out, 'cands', `${id}.jpg`), pr.body);
      await sleep(600);
      cands.push({ id, key: r.key, name: r.name, via, commons_file: file, source_url: ii.descriptionurl, full_width: ii.width, full_height: ii.height,
        description: strip(m.ImageDescription ?? '').slice(0, 400), date_raw: strip(m.DateTimeOriginal ?? '').slice(0, 80),
        creator: creator.length > 100 ? creator.slice(0, 97) + '...' : creator, creator_full: creator.slice(0, 300), license,
        license_url: license.startsWith('CC') ? (m.LicenseUrl ?? null) : null,
        license_reason: license === 'Public domain' ? (strip(m.UsageTerms ?? '') + ` (${(m.Categories ?? '').split('|').filter((x) => /^PD[- ]|public domain/i.test(x)).slice(0, 2).join('; ')})`).trim() : null,
        credit: strip(m.Credit ?? '').slice(0, 200), categories: (m.Categories ?? '').slice(0, 300) });
    }
    if (n % 50 === 0) writeFileSync(join(out, 'commons-candidates.json'), JSON.stringify(cands, null, 1));
  }
  writeFileSync(join(out, 'commons-candidates.json'), JSON.stringify(cands, null, 1));
  console.error(`${cands.length} candidates for ${new Set(cands.map((c) => c.key)).size} records`);
}

if (args.includes('--describe')) {
  // For each YouTube id in scripts/media/youtube-ids.txt: the watch page's own details (uploader, channel, publish
  // date, description, whether the uploader allows embedding), for crediting the uploader and the label.
  const ids = readFileSync(join(repo, 'scripts/media/youtube-ids.txt'), 'utf8').split(/\s+/).filter((s) => /^[\w-]{11}$/.test(s));
  const res = [];
  for (const id of ids) {
    const r = await get(`https://www.youtube.com/watch?v=${id}&hl=en&gl=US`, { type: 'text', headers: { 'Accept-Language': 'en-US,en;q=0.9', Cookie: 'CONSENT=YES+1' } });
    const m = r.body?.match(/var ytInitialPlayerResponse = (\{.*?\});(?:var|<\/script>)/s);
    let o = { id, status: r.status };
    if (m) {
      try {
        const p = JSON.parse(m[1]);
        const v = p.videoDetails ?? {}, mf = p.microformat?.playerMicroformatRenderer ?? {};
        o = { ...o, title: v.title, author: v.author, channelId: v.channelId, seconds: Number(v.lengthSeconds), description: (v.shortDescription ?? '').slice(0, 1200),
          publishDate: mf.publishDate, uploadDate: mf.uploadDate, ownerProfileUrl: mf.ownerProfileUrl, category: mf.category,
          embeddable: p.playabilityStatus?.playableInEmbed, playable: p.playabilityStatus?.status };
      } catch (e) { o.error = String(e).slice(0, 200); }
    }
    res.push(o);
    await sleep(1200);
  }
  writeFileSync(join(out, 'youtube-details.json'), JSON.stringify(res, null, 1));
  console.error(`described ${res.length}`);
}

// --fetch: downloads 1280 px copies of chosen Commons files (pick-ids.txt: candidate ids from commons-candidates.json)
// into picked/<id>.jpg, so they can be imported at 640 px.
if (args.includes('--fetch')) {
  const cands = JSON.parse(readFileSync(join(out, 'commons-candidates.json'), 'utf8'));
  const ids = readFileSync(join(repo, 'scripts/media/pick-ids.txt'), 'utf8').split(/\s+/).filter(Boolean);
  mkdirSync(join(out, 'picked'), { recursive: true });
  for (const id of ids) {
    const c = cands.find((x) => x.id === id);
    if (!c) { console.error('missing', id); continue; }
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo', iiprop: 'url', iiurlwidth: '1280', titles: 'File:' + c.commons_file });
    const r = await get('https://commons.wikimedia.org/w/api.php?' + q);
    const ii = r.body?.query?.pages?.[0]?.imageinfo?.[0];
    const u = ii?.thumburl ?? ii?.url;
    if (!u) { console.error('no url', id); continue; }
    const img = await get(u, { type: 'buffer' });
    if (img.body) writeFileSync(join(out, 'picked', id + '.jpg'), img.body);
    console.error(id, img.status, img.body?.length);
    await sleep(1500);
  }
}

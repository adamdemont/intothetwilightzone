#!/usr/bin/env node
// Sources, Posts (docs/plans/explore-framework-2026-11-28.md, section 4): reads the feed of every site in
// data/sources/sites.yaml and keeps, for each post, only facts: the headline, the link, the date, the author and
// whether it is an article, an episode or a video. Post text, images and audio are never stored (link-only rule).
//
//   node scripts/source-posts.mjs            read the feeds and print a report (nothing is written)
//   node scripts/source-posts.mjs --write    also merge the posts into data/sources/posts.json
//   add --backfill                            also walk back through each feed's archive pages (see below)
//
// Which posts are kept: every post from a site about the show (about_show: true) or from a site's own Twilight Zone
// tag feed (tz_feed); from any other site, only posts whose headline or categories name The Twilight Zone, Rod
// Serling or Night Gallery. Podcasts are read by scripts/podcast-feeds.mjs (their episodes join Posts at build).
// Nothing is ever dropped (Adam, 2026-11-28: no age limit): a post stays when its feed stops listing it.
// Archives (Adam's review, 2026-12-10: "no limit to the number of posts that each feed should go back"): a feed lists
// only its newest posts, so with --backfill the script also reads the older pages of feeds that can be paged, which
// are WordPress (?paged=2, 3...) and Blogger (?start-index=). Only feeds whose every post is kept (a site's Twilight
// Zone tag feed, or a site about the show) are walked. It reads up to ARCHIVE_PAGES older pages per feed per run and
// remembers where it stopped (feeds[host].archive), so the whole archive arrives over a few runs; a feed whose
// archive has been read to the end is marked "done". Other feeds can't be paged by any standard.
// Runs every 6 hours on GitHub (.github/workflows/source-posts.yml); the cloud sandbox cannot reach the feeds.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const sitesFile = path.join(root, 'data/sources/sites.yaml');
const out = path.join(root, 'data/sources/posts.json');
const write = process.argv.includes('--write');
const today = new Date().toISOString().slice(0, 10);
const UA = 'IntoTheTwilightZone.com feed reader (non-commercial fan site; every 6 hours; https://intothetwilightzone.com/)';
export const TZ = /twilight\s*zone|rod\s+serling|serling'?s|night\s*gallery/i;

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”' };
const decode = (s = '') => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
  .replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i')); return m ? decode(m[1]) : undefined; };
const isoDate = (s) => { if (!s) return undefined; const d = new Date(s.trim()); return Number.isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10); };

/** Items of an RSS, RDF or Atom feed: headline, link, date, author, categories and type. */
export function parseItems(xml) {
  const items = [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map((m) => m[0]);
  return items.map((it) => {
    const atomLink = [...it.matchAll(/<link\s[^>]*>/gi)].map((m) => m[0]);
    const alt = atomLink.find((l) => /rel=["']alternate["']/i.test(l)) ?? atomLink.find((l) => !/rel=/i.test(l) && /href=/i.test(l));
    const link = tag(it, 'link') || (alt && decode(alt.match(/href=["']([^"']+)["']/i)?.[1])) || tag(it, 'guid');
    const cats = [...it.matchAll(/<category(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/category>)/gi)].map((m) => decode(m[1]?.match(/term=["']([^"']*)["']/i)?.[1] || m[2] || '')).filter(Boolean);
    const author = tag(it, 'dc:creator') || tag(it, 'itunes:author') || (it.match(/<author[^>]*>[\s\S]*?<name>([\s\S]*?)<\/name>/i)?.[1] && decode(it.match(/<author[^>]*>[\s\S]*?<name>([\s\S]*?)<\/name>/i)[1])) || tag(it, 'author');
    const type = /<yt:videoId|<enclosure[^>]*type=["']video|youtube\.com\/watch|vimeo\.com\//i.test(it) ? 'Video'
      : /<enclosure[^>]*type=["']audio/i.test(it) ? 'Episode' : 'Article';
    return {
      t: tag(it, 'title') || '(untitled)',
      u: link && /^https?:\/\//.test(link) ? link.trim() : undefined,
      d: isoDate(tag(it, 'pubDate') || tag(it, 'published') || tag(it, 'dc:date') || tag(it, 'updated')),
      // An author given as an email address ("x@y.com (Name)") keeps only the name; a bare address is dropped.
      a: author ? (author.match(/\(([^)]+)\)/)?.[1] ?? (author.includes('@') ? undefined : author)).slice(0, 80) : undefined,
      c: cats,
      y: type,
      g: tag(it, 'guid') || tag(it, 'id') || link,
    };
  }).filter((p) => p.u);
}

const ARCHIVE_PAGES = 25;
const backfill = process.argv.includes('--backfill');
/** The address of a feed's n-th page (n >= 2), or undefined when the feed can't be paged. */
export function pageUrl(url, xml, n) {
  const u = new URL(url);
  if (/<generator>[^<]*wordpress\.org/i.test(xml)) { u.searchParams.set('paged', String(n)); return u.href; }
  if (/blogger\.com|<generator[^>]*>Blogger</i.test(xml) && /\/feeds\//.test(u.pathname)) {
    u.searchParams.set('max-results', '25'); u.searchParams.set('start-index', String(1 + 25 * (n - 1))); return u.href;
  }
  return undefined;
}

async function get(url) {
  const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*' }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

async function main() {
  const sites = YAML.parse(fs.readFileSync(sitesFile, 'utf8')) ?? {};
  const prev = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : { feeds: {}, posts: [] };
  const feeds = { ...prev.feeds };
  const byKey = new Map(prev.posts.map((p) => [`${p.s}|${p.g}`, p]));
  const report = [];

  const jobs = Object.entries(sites).filter(([, s]) => (s.tz_feed || s.feed) && s.kind !== 'Podcast');
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const [host, s] = jobs[next++];
      const url = s.tz_feed || s.feed;
      const every = Boolean(s.tz_feed || s.about_show);
      try {
        const xml = await get(url);
        const items = parseItems(xml);
        // Older pages of the archive (--backfill), from where the last run stopped.
        const arch = feeds[host]?.archive;
        let archive = arch;
        if (backfill && every && arch !== 'done') {
          let n = typeof arch === 'number' ? arch : 2;
          for (let i = 0; i < ARCHIVE_PAGES; i++, n++) {
            const pu = pageUrl(url, xml, n);
            if (!pu) { archive = 'done'; break; }
            let older;
            // A page that fails (a timeout, a 404 past the end) ends this run's walk; a 404 ends the archive.
            try { older = parseItems(await get(pu)); } catch (e) { if (/HTTP 404|HTTP 410/.test(String(e.message))) archive = 'done'; break; }
            // An empty page, or one that repeats the first page (a site that ignores the page number), ends the archive.
            if (!older.length || older.every((p) => items.some((q) => q.g === p.g))) { archive = 'done'; break; }
            items.push(...older);
            archive = n + 1;
          }
        }
        let added = 0;
        for (const p of items) {
          if (!every && !TZ.test(`${p.t} ${p.c.join(' ')}`)) continue;
          // A post dated after today is a listing (a broadcaster's schedule page), not something published yet.
          if (p.d && p.d > today) continue;
          const key = `${host}|${p.g}`;
          const was = byKey.get(key);
          const row = { s: host, t: p.t, u: p.u, d: p.d ?? was?.d, a: p.a, y: p.y, g: p.g };
          for (const k of Object.keys(row)) if (row[k] === undefined) delete row[k];
          if (!was) added++;
          byKey.set(key, { ...was, ...row });
        }
        feeds[host] = { url, status: 'ok', last_read: today, items: items.length, ...(archive !== undefined ? { archive } : {}) };
        report.push(`${host}: ${items.length} items, ${added} new`);
      } catch (e) {
        // A feed that fails keeps its posts; it is marked with the error and the day it was last read well.
        feeds[host] = { ...feeds[host], url, status: String(e.message ?? e).slice(0, 80), failed: today };
        report.push(`${host}: FAILED ${e.message ?? e}`);
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));

  const posts = [...byKey.values()].filter((p) => !p.d || p.d <= today).sort((a, b) => (b.d ?? '').localeCompare(a.d ?? '') || a.s.localeCompare(b.s) || a.t.localeCompare(b.t));
  console.log(report.sort().join('\n'));
  console.log(`${posts.length} posts from ${Object.keys(feeds).length} feeds (${posts.length - prev.posts.length} new)`);
  if (write) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const sortedFeeds = Object.fromEntries(Object.entries(feeds).sort(([a], [b]) => a.localeCompare(b)));
    fs.writeFileSync(out, `${JSON.stringify({ feeds: sortedFeeds, posts }, null, 0).replace(/\},\{/g, '},\n{')}\n`);
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${path.resolve(process.argv[1])}`).href) await main();

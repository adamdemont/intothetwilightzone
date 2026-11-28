#!/usr/bin/env node
// Sources research (docs/plans/explore-framework-2026-11-28.md, section 4): for every site the site cites
// (source-hosts.txt), read its home page once and report what the site says about itself (its name, its
// publisher's copyright line, the software it runs on) and every RSS or Atom feed it offers, including a Twilight
// Zone tag or category feed where the site has one. Each feed found is read to confirm it is a working feed, with
// its item count, newest date and how many items name The Twilight Zone, Rod Serling or Night Gallery.
//
// Read-only: prints one JSON line per site; a person turns the report into data/sources/sites.yaml.
// Runs on GitHub (research.yml); the cloud sandbox cannot reach these sites.
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const hosts = fs.readFileSync(path.join(here, 'source-hosts.txt'), 'utf8').split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
const UA = 'Mozilla/5.0 (compatible; IntoTheTwilightZone.com source index; non-commercial fan site; https://intothetwilightzone.com/)';
const TZ = /twilight\s*zone|serling|night\s*gallery/i;
// Sites whose home page says nothing useful about feeds (search engines, stores, link shorteners and the like) are
// still read once: the report records what they are.

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', copy: '©' };
const decode = (s = '') => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
  .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const meta = (html, re) => { for (const m of html.matchAll(/<meta\s[^>]*>/gi)) if (re.test(m[0])) return decode(m[0].match(/content\s*=\s*["']([^"']*)["']/i)?.[1]); };

async function get(url, accept = 'text/html,application/xhtml+xml,*/*') {
  const res = await fetch(url, { headers: { 'user-agent': UA, accept }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
  const type = res.headers.get('content-type') ?? '';
  const body = res.ok ? (await res.text()).slice(0, 1_500_000) : '';
  return { status: res.status, url: res.url, type, body };
}

/** A working feed: RSS or Atom with at least one item. */
function readFeed(xml) {
  if (!/<rss[\s>]|<feed[\s>]|<rdf:RDF/i.test(xml.slice(0, 5000))) return undefined;
  const items = [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map((m) => m[0]);
  const dates = items.map((it) => it.match(/<(pubDate|published|updated|dc:date)>([^<]+)</i)?.[2]).map((d) => (d ? new Date(d.trim()) : undefined)).filter((d) => d && !Number.isNaN(d.getTime()));
  const newest = dates.length ? new Date(Math.max(...dates)).toISOString().slice(0, 10) : undefined;
  const tz = items.filter((it) => TZ.test(decode((it.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? [])[1]) + ' ' + [...it.matchAll(/<category[^>]*?(?:term="([^"]*)")?[^>]*>([\s\S]*?)<\/category>|<category[^>]*term="([^"]*)"/gi)].map((m) => decode(m[1] ?? m[2] ?? m[3])).join(' '))).length;
  const audio = items.filter((it) => /<enclosure[^>]*type="audio/i.test(it)).length;
  const video = items.filter((it) => /<enclosure[^>]*type="video|<yt:videoId|<media:group/i.test(it)).length;
  const title = decode(xml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
  return { title, items: items.length, newest, tz, audio, video };
}

async function tryFeed(u) {
  try {
    const r = await get(u, 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*');
    if (r.status !== 200) return undefined;
    const f = readFeed(r.body);
    return f ? { u: r.url, ...f } : undefined;
  } catch { return undefined; }
}

async function site(host) {
  const out = { host };
  let page;
  try { page = await get(`https://${host}/`); } catch (e) {
    try { page = await get(`http://${host}/`); } catch (e2) { out.error = String(e2.cause?.code ?? e2.message ?? e2).slice(0, 80); return out; }
  }
  out.status = page.status;
  if (page.url && new URL(page.url).hostname.replace(/^www\./, '') !== host) out.final = page.url;
  const html = page.body;
  out.title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]).slice(0, 140) || undefined;
  out.name = meta(html, /property=["']og:site_name["']|name=["']application-name["']/i)?.slice(0, 100);
  out.desc = meta(html, /name=["']description["']|property=["']og:description["']/i)?.slice(0, 160);
  out.gen = meta(html, /name=["']generator["']/i)?.slice(0, 60);
  if (!out.gen && /wp-content\//.test(html)) out.gen = 'WordPress (wp-content)';
  if (!out.gen && /blogger\.com|blogspot\.com/.test(host + html.slice(0, 20000))) out.gen = out.gen ?? (host.endsWith('blogspot.com') ? 'Blogger' : undefined);
  const copy = decode(html).match(/(?:©|\(c\)|Copyright)\s*(?:©\s*)?((?:19|20)\d\d(?:\s*[-–]\s*(?:19|20)?\d\d)?)?[,\s]*([^|.•·]{2,70})/i);
  if (copy) out.copy = `${copy[1] ?? ''} ${copy[2]}`.trim().slice(0, 90);
  // Feeds the page names.
  const base = page.url || `https://${host}/`;
  const named = [...html.matchAll(/<link\s[^>]*>/gi)].map((m) => m[0])
    .filter((l) => /rel=["']?alternate/i.test(l) && /type=["']?application\/(rss|atom)\+xml/i.test(l))
    .map((l) => { try { return new URL(decode(l.match(/href\s*=\s*["']([^"']+)["']/i)?.[1] ?? ''), base).href; } catch { return undefined; } })
    .filter(Boolean)
    .filter((u) => !/comments\/feed|\/wp-json\/|oembed/i.test(u));
  const cands = [...new Set(named)].slice(0, 4);
  const isWP = /wordpress/i.test(out.gen ?? '') || /\/wp-content\//.test(html);
  const isBlogger = /blogger/i.test(out.gen ?? '') || host.endsWith('blogspot.com');
  if (!cands.length) {
    for (const p of isBlogger ? ['/feeds/posts/default'] : isWP ? ['/feed/'] : ['/feed/', '/rss', '/rss.xml', '/feed.xml', '/atom.xml', '/index.xml']) cands.push(new URL(p, base).href);
  }
  const feeds = [];
  for (const u of cands) { const f = await tryFeed(u); if (f && !feeds.some((x) => x.u === f.u)) feeds.push(f); if (feeds.length && !named.length) break; }
  if (feeds.length) out.feeds = feeds;
  // A Twilight Zone tag or category feed, where the site's software offers one.
  const tzc = isWP ? ['/tag/twilight-zone/feed/', '/tag/the-twilight-zone/feed/', '/category/twilight-zone/feed/', '/tag/rod-serling/feed/', '/tag/night-gallery/feed/']
    : isBlogger ? ['/feeds/posts/default/-/Twilight%20Zone', '/feeds/posts/default/-/The%20Twilight%20Zone', '/feeds/posts/default/-/twilight%20zone']
      : [];
  if (feeds.length) for (const p of tzc) { const f = await tryFeed(new URL(p, base).href); if (f && f.items) { (out.tzfeeds ??= []).push(f); } }
  return out;
}

const N = 12;
let i = 0;
async function worker() {
  while (i < hosts.length) {
    const h = hosts[i++];
    let r;
    try { r = await site(h); } catch (e) { r = { host: h, error: String(e.message ?? e).slice(0, 80) }; }
    // One compact tab-separated line per site, so the whole report fits in the job log:
    // host, status or error, final address when it moved, name, title, software, copyright line, description,
    // feeds (url items newest tz-items audio video, joined by " ; "), Twilight Zone tag feeds (same).
    const fd = (l) => (l ?? []).map((f) => `${f.u} ${f.items} ${f.newest ?? '-'} tz${f.tz}${f.audio ? ` a${f.audio}` : ''}${f.video ? ` v${f.video}` : ''}`).join(' ; ');
    const c = (x, n) => String(x ?? '').replace(/\t|\n/g, ' ').slice(0, n);
    console.log(['@@', r.host, r.error ? `ERR ${c(r.error, 30)}` : r.status, c(r.final, 70), c(r.name, 50), c(r.title, 70), c(r.gen, 25), c(r.copy, 50), c(r.desc, 90), fd(r.feeds), fd(r.tzfeeds)].join('\t'));
  }
}
await Promise.all(Array.from({ length: N }, worker));
console.error(`done: ${hosts.length} sites`);

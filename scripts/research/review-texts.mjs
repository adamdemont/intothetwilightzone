#!/usr/bin/env node
// Reads published reviews (review-urls.txt) and prints, per episode, the review's headline, byline, date and its
// paragraphs, so a person can write the episode's ending in their own words and cite the review. Nothing is copied
// into the site. Read-only; runs on GitHub (research.yml).
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const UA = 'Mozilla/5.0 (compatible; IntoTheTwilightZone.com research; non-commercial fan site; https://intothetwilightzone.com/)';
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', mdash: '—', ndash: '–', hellip: '…' };
const text = (s = '') => s.replace(/<[^>]+>/g, '').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m).replace(/\s+/g, ' ').trim();
const lines = fs.readFileSync(path.join(here, 'review-urls.txt'), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#'));
for (const l of lines) {
  const [id, urls] = l.split('|').map((s) => s.trim());
  const out = { id };
  for (const u of urls.split(/\s+/)) {
    try {
      const res = await fetch(u, { headers: { 'user-agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
      if (!res.ok) { out.tried = [...(out.tried ?? []), `${u} ${res.status}`]; continue; }
      const html = await res.text();
      out.url = res.url;
      out.title = text(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]) || text(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]);
      out.author = html.match(/"author"\s*:\s*\[?\s*\{[^}]*"name"\s*:\s*"([^"]+)"/)?.[1] ?? html.match(/name=["']author["'][^>]*content=["']([^"']+)/i)?.[1];
      out.date = html.match(/"datePublished"\s*:\s*"([^"]+)"/)?.[1]?.slice(0, 10) ?? html.match(/article:published_time["'][^>]*content=["']([^"']+)/i)?.[1]?.slice(0, 10);
      out.paras = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => text(m[1])).filter((p) => p.length > 60 && !/cookie|newsletter|sign up|subscribe|advertis|©/i.test(p)).slice(0, 40);
      break;
    } catch (e) { out.tried = [...(out.tried ?? []), `${u} ${e.message}`]; }
  }
  console.log(JSON.stringify(out));
}

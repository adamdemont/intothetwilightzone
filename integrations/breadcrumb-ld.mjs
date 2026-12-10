// After a build, give every page that shows a breadcrumb the same trail as schema.org BreadcrumbList structured data
// (2026-12-10, docs/plans/reorganize-2026-12-10.md), so search engines show "Home › View › Television" under the
// result instead of the bare address. The visible trail (the first <p class="breadcrumb">) is the only input: the
// data can never disagree with the page. The page's own <h1> is the last step. Runs after unlink-hidden, so a link
// that was unwrapped there is left out here.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://intothetwilightzone.com';
async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}
const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

export default function breadcrumbLd() {
  return {
    name: 'breadcrumb-ld',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        let n = 0;
        for (const file of await htmlFiles(root)) {
          let html = await readFile(file, 'utf8');
          if (html.includes('"BreadcrumbList"') || /http-equiv="refresh"/.test(html)) continue;
          const bc = html.match(/<p class="breadcrumb"[^>]*>([\s\S]*?)<\/p>/);
          if (!bc) continue;
          const steps = [...bc[1].matchAll(/<a [^>]*href="(\/[^"#?]*)[^"]*"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ href: m[1], name: text(m[2]) })).filter((s) => s.name);
          const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
          const canon = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
          if (!steps.length || !h1) continue;
          const items = [...steps.map((s) => ({ name: s.name, item: SITE + s.href })), { name: text(h1[1]), item: canon }];
          // A trail that already ends at this page (some pages link themselves last) keeps one step for it.
          const seen = new Set();
          const uniq = items.filter((x) => { const k = x.item ?? x.name; if (seen.has(k)) return false; seen.add(k); return true; });
          if (uniq.length < 2) continue;
          const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: uniq.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, ...(x.item ? { item: x.item } : {}) })) };
          const tag = `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
          html = html.replace('</head>', `${tag}</head>`);
          await writeFile(file, html);
          n++;
        }
        logger.info(`BreadcrumbList structured data on ${n} pages`);
      },
    },
  };
}

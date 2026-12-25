// After a build, turn internal links to pages that were not built into plain text.
//
// Review hides records (see src/lib/review.ts), but included records still mention hidden ones:
// a person credited on a hidden episode, a book that lists episodes, a film adapting an episode.
// Rather than teach every page about review status, this pass checks every <a href="/...">
// against the built output (and its #fragment against the target page's ids) and unwraps
// links that would 404. Links into /api/ (the accounts API in functions/) are left alone. It logs how many it
// unwrapped.
//
// A credit under a name a person was once billed by (Mark Richman) links to that name's address, which has no page:
// the credit folds into the person's own page through the record's `aka` (src/lib/data.ts). Those links are pointed there.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { slugify } from '../src/lib/slug.ts';

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (entry.name.endsWith('.html')) out.push(p);
  }
  return out;
}

/** /people/<other name>/ -> /people/<record id>/ for every `aka` on a person's record. */
async function otherNames() {
  const dir = new URL('../src/content/people/', import.meta.url);
  const out = new Map();
  for (const file of await readdir(dir)) {
    if (!file.endsWith('.yaml')) continue;
    const text = await readFile(new URL(file, dir), 'utf8');
    if (!/^aka:/m.test(text)) continue;
    for (const name of parse(text).aka ?? []) out.set(`/people/${slugify(name)}/`, `/people/${file.slice(0, -5)}/`);
  }
  return out;
}

const pagePath = (file, root) => {
  const rel = '/' + relative(root, file).split(sep).join('/');
  return rel.endsWith('/index.html') ? rel.slice(0, -'index.html'.length) : rel;
};
const normalize = (path) => {
  if (path.endsWith('.html')) return path;
  return path.endsWith('/') ? path : path + '/';
};

export default function unlinkHidden() {
  return {
    name: 'unlink-hidden-records',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = await htmlFiles(root);
        const pages = new Map(); // path -> { file, html, ids }
        for (const file of files) {
          const html = await readFile(file, 'utf8');
          const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
          pages.set(pagePath(file, root), { file, html, ids });
        }
        const exists = (href) => {
          const [pathPart, frag] = href.split('#');
          const path = pathPart.split('?')[0];
          if (/\.[a-z0-9]+$/i.test(path) && !path.endsWith('.html')) return true; // assets, feeds
          if (path.startsWith('/pagefind/')) return true;
          if (path.startsWith('/api/')) return true; // served by the accounts API (functions/api), not a built page
          const page = pages.get(normalize(path));
          if (!page) return false;
          return !frag || page.ids.has(decodeURIComponent(frag));
        };
        const aliases = await otherNames();
        let unlinked = 0;
        const missing = new Map(); // target -> count, for the build log
        for (const page of pages.values()) {
          const next = page.html.replace(/<a\b([^>]*?)\shref="(\/[^"]*)"([^>]*)>([\s\S]*?)<\/a>/g, (whole, _pre, href, _post, inner) => {
            if (exists(href)) return whole;
            const own = aliases.get(href);
            if (own && exists(own)) return whole.replace(`href="${href}"`, `href="${own}"`);
            unlinked++;
            missing.set(href, (missing.get(href) ?? 0) + 1);
            return `<span class="unlinked">${inner}</span>`;
          });
          if (next !== page.html) await writeFile(page.file, next);
        }
        logger.info(`Unlinked ${unlinked} links to hidden or missing pages`);
        const top = [...missing.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
        if (top.length) logger.info(`Most-linked missing targets: ${top.map(([h, n]) => `${h} (${n})`).join(', ')}`);
      },
    },
  };
}

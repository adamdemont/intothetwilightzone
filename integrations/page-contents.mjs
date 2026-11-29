// After a build, fill each page's "On this page" bar (design pass 2026-11-29): a template marks the spot with
//   <nav class="page-tabs" aria-label="On this page" data-auto-contents><ul></ul></nav>
// and this lists every h2 that follows it in the page, in order, giving a heading an id when it has none. Built into
// the HTML, so the bar costs no script and nothing moves when the page loads. Fewer than four sections: the bar is
// removed. The series pages write their own bar (src/pages/series/[series].astro).
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MARK = /<nav class="page-tabs"([^>]*) data-auto-contents([^>]*)><ul><\/ul><\/nav>/;
const text = (html) => html.replace(/<span class="muted small">[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/\s+/g, ' ').trim();
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function fillContents(html) {
  const m = MARK.exec(html);
  if (!m) return html;
  const before = html.slice(0, m.index), after = html.slice(m.index + m[0].length);
  const main = after.split('</main>')[0];
  const used = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]));
  const items = [];
  const body = main.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (all, attrs, inner, at) => {
    const label = text(inner);
    if (!label) return all;
    // A heading that opens a section with an id links to the section.
    const opener = /<section[^>]*\sid="([^"]+)"[^>]*>\s*$/.exec(main.slice(Math.max(0, at - 300), at));
    let id = /\sid="([^"]+)"/.exec(attrs)?.[1] ?? opener?.[1];
    if (!id) {
      id = slug(label) || 'section';
      let n = 2; while (used.has(id)) id = `${slug(label)}-${n++}`;
      used.add(id);
      attrs += ` id="${id}"`;
    }
    items.push([id, label]);
    return `<h2${attrs}>${inner}</h2>`;
  });
  if (items.length < 4) return before + after;
  const nav = `<nav class="page-tabs"${m[1]}${m[2]}><ul>${items.map(([id, l]) => `<li><a href="#${id}">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</a></li>`).join('')}</ul></nav>`;
  return before + nav + body + after.slice(main.length);
}

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

export default function pageContents() {
  return {
    name: 'page-contents',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        let n = 0;
        for (const f of await htmlFiles(fileURLToPath(dir))) {
          const html = await readFile(f, 'utf8');
          if (!html.includes('data-auto-contents')) continue;
          const out = fillContents(html);
          if (out !== html) { await writeFile(f, out); n++; }
        }
        logger.info(`Filled the "On this page" bar on ${n} pages`);
      },
    },
  };
}

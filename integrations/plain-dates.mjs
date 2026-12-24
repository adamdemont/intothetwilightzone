// After a build, write every date a visitor reads the American way (Adam's convention, 2026-11-21): the records keep
// 2026-12-24, the page says December 24, 2026. Only visible text inside <main> changes. Addresses, attributes, scripts,
// code and the words of links to other sites (often somebody else's title) stay as they are, except a date we added
// after the title in parentheses.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = /(?<![\w/.-])((?:18|19|20)\d\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(?![\w/-])/g;
// A year and month only where nothing else fits ("Variety · 2002-09"): "1985-86" elsewhere is a season.
const MONTH = /(^|· )((?:18|19|20)\d\d)-(0[1-9]|1[0-2])(?=\s*$|\s+(?:to|·)\s)/g;

/** One run of text. */
export function plainText(text) {
  return text.replace(DAY, (_, y, m, d) => `${MONTHS[m - 1]} ${Number(d)}, ${y}`).replace(MONTH, (_, before, y, m) => `${before}${MONTHS[m - 1]} ${y}`);
}

/** A whole page. */
export function plainDates(html) {
  const a = html.indexOf('<main'), b = html.lastIndexOf('</main>');
  if (a < 0 || b < a) return html;
  const body = html.slice(a, b).split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<code[\s\S]*?<\/code>|<option[\s\S]*?<\/option>|<a\b[^>]*target="_blank"[\s\S]*?<\/a>)/)
    .map((part, i) => (i % 2 ? (part.startsWith('<a') ? part.replace(/\(([\d-]{10})\)(?=[^<>]*<)/g, (_, t) => `(${plainText(t)})`) : part) : part.replace(/(^|>)([^<>]*\d{4}-\d\d[^<>]*)(?=<|$)/g, (_, start, t) => `${start}${plainText(t)}`)));
  return html.slice(0, a) + body.join('') + html.slice(b);
}

export default function plainDatesIntegration() {
  return {
    name: 'plain-dates',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        let n = 0;
        const walk = async (d) => {
          for (const e of await readdir(d, { withFileTypes: true })) {
            const p = join(d, e.name);
            if (e.isDirectory()) await walk(p);
            else if (e.name.endsWith('.html')) {
              const html = await readFile(p, 'utf8');
              const next = plainDates(html);
              if (next !== html) { await writeFile(p, next); n++; }
            }
          }
        };
        await walk(fileURLToPath(dir));
        logger.info(`dates written out on ${n} pages`);
      },
    },
  };
}

#!/usr/bin/env node
// Refreshes the counts and the left-out list in docs/INCLUDED.md from the review ledger. Run `npm run included` after a batch of
// new records. The checks that keep included records on the site are in check-data.mjs and check-site.mjs, not here.
import fs from 'node:fs';
import YAML from 'yaml';

const LABEL = { archives: 'Archive holdings', books: 'Books and short stories', characters: 'Characters', comics: 'Comics', connections: 'Links between works', episodes: 'Twilight Zone episodes', essays: 'Articles, essays and reviews', films: 'Films and other television', locations: 'Places', magazines: 'Magazines', organizations: 'Organizations', people: 'People', podcasts: 'Podcasts', quotes: 'Quotes', radio: 'Radio', series: 'Twilight Zone series', songs: 'Songs', works: 'Games, stage, events, lectures, artwork, merchandise and more' };
const FILE = 'docs/INCLUDED.md';
const ledger = JSON.parse(fs.readFileSync('data/review/decisions.json', 'utf8'));
const read = (key) => YAML.parse(fs.readFileSync(`src/content/${key}.yaml`, 'utf8'));
const counts = {}, out = [];
let shown = 0, copies = 0;
for (const [key, d] of Object.entries(ledger)) {
  if (!fs.existsSync(`src/content/${key}.yaml`)) continue;
  const col = key.split('/')[0], r = read(key);
  if (d.status === 'include' && !r.duplicate_of) { counts[col] = (counts[col] ?? 0) + 1; shown++; }
  else if (r.duplicate_of || /^(Duplicate|Replaced|The same link)/.test(d.notes ?? '')) copies++;
  else out.push(`- ${r.title ?? r.name ?? key} (\`${key}\`): ${(d.notes || 'no reason noted').replace(/\s+/g, ' ')}`);
}
const n = (x) => x.toLocaleString('en-US');
const table = ['| Kind | Shown |', '|---|---:|', ...Object.entries(counts).sort((a, b) => LABEL[a[0]].localeCompare(LABEL[b[0]])).map(([c, x]) => `| ${LABEL[c]} | ${n(x)} |`), `| **All** | **${n(shown)}** |`];
const day = new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' });
const block = `Counted ${day}. Another ${copies} entries are second copies of these, kept so old addresses work.\n\n${table.join('\n')}\n\n## Left out\n\n${out.sort().join('\n')}`;
const text = fs.readFileSync(FILE, 'utf8');
fs.writeFileSync(FILE, text.replace(/(<!-- counts -->\n)[\s\S]*(\n<!-- \/counts -->)/, (_, a, b) => a + block + b));
console.log(`${shown} shown, ${copies} copies, ${out.length} left out.`);

#!/usr/bin/env node
// One step to add a page. Writes the record, its publish decision and its reason, or a draft blog post.
//
//   npm run new -- records.yaml              one or more records, separated by ---
//   npm run new -- blog "The title" [author]
//   npm run new -- review 1959/walking-distance     a draft review with every section (docs/REVIEW_TEMPLATE.md)
//
// Each record in the file has the collection's own fields (src/content.config.ts) plus three that are taken out again:
//   collection: books          where it goes
//   why: One sentence on its tie to the show (required; shown to Adam, data/review/assessments.json)
//   tier: core | related | tangential (required; also saved as the record's relevance)
//   id: the-file-name          optional; made from the title or name otherwise
// Nothing is written unless every record passes. Then run npm run check:data and npm run build.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const slugify = (t) => t.replace(/['’‘]/g, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const today = new Date().toISOString().slice(0, 10);
const stop = (m) => { console.error(`✗ ${m}`); process.exit(1); };
const [what, title, author = 'Adam'] = process.argv.slice(2);
if (!what) stop('Name a YAML file, or: blog "The title"');

if (what === 'blog') {
  if (!title) stop('A post needs a title');
  const file = path.join(root, 'src/content/blog', `${slugify(title)}.md`);
  if (fs.existsSync(file)) stop(`${path.relative(root, file)} already exists`);
  fs.writeFileSync(file, `---\n${YAML.stringify({ title, date: today, author, summary: 'One or two sentences.', about: [], draft: true }, { version: '1.1' })}---\n\n`);
  console.log(`✓ ${path.relative(root, file)} (a draft: set draft: false to publish)`);
  process.exit(0);
}

if (what === 'review') {
  const file = title?.startsWith('films/') ? `src/content/${title}.yaml` : `src/content/episodes/${title}.yaml`;
  if (!title || !fs.existsSync(path.join(root, file))) stop(`No record at ${file}. Name an episode (1959/walking-distance) or a film (films/the-mist)`);
  const name = YAML.parse(fs.readFileSync(path.join(root, file), 'utf8')).title;
  const out = path.join(root, 'src/content/blog', `${slugify(name)}-review.md`);
  if (fs.existsSync(out)) stop(`${path.relative(root, out)} already exists`);
  const plan = fs.readFileSync(path.join(root, 'docs/REVIEW_TEMPLATE.md'), 'utf8').split('<!-- template -->')[1].trim();
  const head = { title: `“${name}”: the point in one line`, date: today, author, summary: 'One or two sentences for search results.', review: { of: title, verdict: 'recommended', line: 'The verdict in one or two sentences, with no spoilers.', for: 'Who will enjoy it.' }, about: [], sources: [], draft: true };
  fs.writeFileSync(out, `---\n${YAML.stringify(head, { version: '1.1' })}---\n${plan}\n`);
  console.log(`✓ ${path.relative(root, out)} (a draft: set draft: false to publish)`);
  process.exit(0);
}

const TIERS = {
  core: 'Part of The Twilight Zone itself, or wholly about it.',
  related: "One step from the show: Rod Serling's other work, Night Gallery, the show's writers, or a work that adapts or is documented as drawing on a specific episode.",
  tangential: 'Mentions the show, borrows its name, or is only compared to it.',
};
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const save = (f, v, indent) => fs.writeFileSync(path.join(root, f), JSON.stringify(v, null, indent) + '\n');
const DECISIONS = 'data/review/decisions.json', REASONS = 'data/review/assessments.json';
const decisions = read(DECISIONS), reasons = read(REASONS);
const docs = YAML.parseAllDocuments(fs.readFileSync(what, 'utf8'));
const out = [], problems = [];
for (const [i, doc] of docs.entries()) {
  if (doc.errors.length) { problems.push(`record ${i + 1}: ${doc.errors[0].message.split('\n')[0]}`); continue; }
  const { collection, why, tier, id: given, ...record } = doc.toJS() ?? {};
  const name = record.title ?? record.name;
  const at = `record ${i + 1}${name ? ` (${name})` : ''}`;
  const dir = path.join(root, 'src/content', String(collection));
  if (!/^[a-z]+$/.test(collection ?? '') || collection === 'blog' || !fs.existsSync(dir)) { problems.push(`${at}: collection "${collection}" does not exist`); continue; }
  const id = given ?? slugify(String(name ?? ''));
  if (!/^[a-z0-9][a-z0-9/-]*$/.test(id)) problems.push(`${at}: needs a title, a name or an id`);
  if (!why) problems.push(`${at}: needs why`);
  if (!TIERS[tier]) problems.push(`${at}: tier must be core, related or tangential`);
  if (!record.sources?.some((s) => s.url && s.title)) problems.push(`${at}: needs a source with a title and a link`);
  const key = `${collection}/${id}`, file = path.join(dir, `${id}.yaml`);
  if (fs.existsSync(file) || out.some((o) => o.key === key)) problems.push(`${at}: ${key} already exists`);
  out.push({ key, file, record: { ...record, relevance: tier, last_verified: record.last_verified ?? today }, why, tier, name });
}
if (problems.length) stop(problems.join('\n✗ '));
for (const { key, file, record, why, tier, name } of out) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, YAML.stringify(record, { lineWidth: 120, version: '1.1' }));
  decisions[key] = { status: 'include', notes: why, date: today };
  const s = record.sources.find((x) => x.url && x.title);
  reasons[key] = { connection: why, tier, tier_reason: TIERS[tier], recommendation: 'include', reason: 'A sourced record inside the agreed scope.', source_title: s.title, source_url: s.url, title: name, sort: String(name).toLowerCase().replace(/^(the|an?) /, '') };
  console.log(`✓ ${key}`);
}
save(DECISIONS, decisions, 1); save(REASONS, reasons, 1);

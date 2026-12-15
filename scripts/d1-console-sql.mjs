// Writes the one-line SQL files that Adam pastes into the Cloudflare dashboard's D1 console, which takes a single line
// (and where a "--" comment swallows everything after it):
//   migrations/console/all-in-one-line.sql   every migration, for a brand-new database (docs/ACCOUNTS_SETUP.md)
//   migrations/console/<migration>.sql      one migration on its own, for a database that already has the earlier ones
//   migrations/console/upgrade-from-<NNNN>.sql every migration after NNNN in one paste, so a multi-step upgrade of the
//                                            live database is a single transaction (LIVE below: the last one pasted)
//   migrations/console/undo-<migration>.sql  takes a migration back out, during its switch-over only (migrations/undo/)
// `node scripts/d1-console-sql.mjs --check` fails if any file is out of date (run in CI).
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const dir = 'migrations';

function stripComments(line) {
  let res = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "'") quoted = !quoted;
    if (!quoted && line.startsWith('--', i)) break;
    res += line[i];
  }
  return res.trim();
}
const oneLine = (text) => text.split('\n').map(stripComments).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();

const files = readdirSync(dir).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort();
const outputs = { [`${dir}/console/all-in-one-line.sql`]: files.map((f) => oneLine(readFileSync(`${dir}/${f}`, 'utf8'))).join(' ') + '\n' };
for (const f of files) outputs[`${dir}/console/${f}`] = oneLine(readFileSync(`${dir}/${f}`, 'utf8')) + '\n';
// The last migration pasted into the live database. Update it after each paste.
const LIVE = '0008';
const pending = files.filter((f) => f.slice(0, 4) > LIVE);
if (pending.length > 1) outputs[`${dir}/console/upgrade-from-${LIVE}.sql`] = pending.map((f) => oneLine(readFileSync(`${dir}/${f}`, 'utf8'))).join(' ') + '\n';
const undo = existsSync(`${dir}/undo`) ? readdirSync(`${dir}/undo`).filter((f) => f.endsWith('.sql')) : [];
for (const f of undo) outputs[`${dir}/console/undo-${f}`] = oneLine(readFileSync(`${dir}/undo/${f}`, 'utf8')) + '\n';

if (process.argv.includes('--check')) {
  const stale = Object.entries(outputs).filter(([out, sql]) => !existsSync(out) || readFileSync(out, 'utf8') !== sql).map(([out]) => out);
  if (stale.length) {
    console.error(`Out of date: ${stale.join(', ')}. Run: node scripts/d1-console-sql.mjs`);
    process.exit(1);
  }
  console.log(`${Object.keys(outputs).length} console files are up to date.`);
} else {
  mkdirSync(`${dir}/console`, { recursive: true });
  for (const [out, sql] of Object.entries(outputs)) writeFileSync(out, sql);
  console.log(`Wrote ${Object.keys(outputs).map((o) => `${o} (${outputs[o].length} characters)`).join(', ')}.`);
}

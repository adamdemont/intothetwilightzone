// After a build, write the content security policy into dist/_headers (docs/archive/plan-2026-12-24.md, T2). It names the only places a
// page may load code, players and pictures from, so a script slipped into a page doesn't run.
//
// Inline scripts are allowed by fingerprint. A header line may hold 2,000 characters, so only the scripts found on
// COMMON pages or more stay inline and are named; every other one moves, unchanged, to a file under /_inline/.
// A blocking file runs at the same point in the page as the inline script it replaces.
// scripts/check-csp.cjs opens a page of every type under the policy and fails on anything blocked.
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const COMMON = 1000;
const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;
/** True for a <script> tag that holds code: not a file, and not data such as JSON-LD. */
const isCode = (attrs) => !/\ssrc=/.test(attrs) && (!/\stype=/.test(attrs) || /\stype="?(module|text\/javascript)"?/.test(attrs));
const sha = (code) => createHash('sha256').update(code).digest('base64');

export const policy = (hashes) => [
  "default-src 'self'",
  // wasm-unsafe-eval: site search (Pagefind) runs WebAssembly. It does not allow eval of JavaScript.
  `script-src 'self' 'wasm-unsafe-eval' https://challenges.cloudflare.com ${hashes.map((h) => `'sha256-${h}'`).join(' ')}`.trim(),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org",
  "font-src 'self'",
  "connect-src 'self'",
  // The players in public/media-players.js, and the "I am human" check.
  'frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://archive.org https://open.spotify.com https://w.soundcloud.com https://challenges.cloudflare.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (entry.name.endsWith('.html')) out.push(p);
  }
  return out;
}

export async function applyPolicy(root) {
  const seen = new Map();
  const files = await htmlFiles(root);
  for (const f of files) {
    const html = await readFile(f, 'utf8');
    for (const [, attrs, code] of html.matchAll(SCRIPT)) if (isCode(attrs) && code) seen.set(code, (seen.get(code) ?? 0) + 1);
  }
  const min = Math.min(COMMON, Math.ceil(files.length / 2));
  const moved = new Map();
  const kept = [];
  for (const [code, n] of seen) {
    if (n >= min) kept.push(sha(code));
    else moved.set(code, `/_inline/${createHash('sha256').update(code).digest('hex').slice(0, 16)}.js`);
  }
  await mkdir(join(root, '_inline'), { recursive: true });
  for (const [code, url] of moved) await writeFile(join(root, url), code);
  for (const f of files) {
    const html = await readFile(f, 'utf8');
    const next = html.replace(SCRIPT, (all, attrs, code) => (isCode(attrs) && moved.has(code) ? `<script${attrs} src="${moved.get(code)}"></script>` : all));
    if (next !== html) await writeFile(f, next);
  }
  const line = policy(kept.sort());
  if (line.length > 1900) throw new Error(`The security policy is ${line.length} characters; a header line may hold 2,000.`);
  const headers = join(root, '_headers');
  await writeFile(headers, (await readFile(headers, 'utf8')).replace(': __POLICY__', `: ${line}`));
  return { kept: kept.length, moved: moved.size, length: line.length };
}

export default function securityPolicy() {
  return {
    name: 'security-policy',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const r = await applyPolicy(fileURLToPath(dir));
        logger.info(`policy of ${r.length} characters; ${r.kept} inline scripts named, ${r.moved} moved to files`);
      },
    },
  };
}

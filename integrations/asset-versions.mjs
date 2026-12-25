// After a build, give the site's own style and script files an address that changes whenever the file does:
// /site.css becomes /site.css?v=1a2b3c4d. Cloudflare can tell browsers on the main domain to keep these files for hours, so
// without it a returning visitor gets a new page with old styles and scripts (Adam saw no opening animation, 2026-12-25).
// Runs before the security policy, which fingerprints the inline scripts this may change. `npm run check:site` enforces it.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The first characters of a file's fingerprint. */
export const versionOf = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 8);
/** A quoted address of a style or script at the top of the site: ="/site.css" or import('/search-best.js'). */
export const ASSET = /(["'])\/([a-z0-9-]+\.(?:css|js))(\?v=[0-9a-f]*)?\1/g;

export default function assetVersions() {
  return {
    name: 'asset-versions',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir), versions = new Map();
        for (const name of await readdir(root)) if (/\.(css|js)$/.test(name)) versions.set(name, versionOf(await readFile(join(root, name))));
        let pages = 0;
        for (const name of await readdir(root, { recursive: true })) {
          if (!name.endsWith('.html')) continue;
          const html = await readFile(join(root, name), 'utf8');
          const next = html.replace(ASSET, (all, q, file) => (versions.has(file) ? `${q}/${file}?v=${versions.get(file)}${q}` : all));
          if (next !== html) { await writeFile(join(root, name), next); pages++; }
        }
        logger.info(`${versions.size} style and script files versioned on ${pages} pages`);
      },
    },
  };
}

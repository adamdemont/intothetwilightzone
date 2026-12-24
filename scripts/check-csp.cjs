#!/usr/bin/env node
// Opens one page of every type with the built content security policy switched on for real, whatever the header is
// called, and fails if the policy blocks anything the site uses. Then checks that it does block an injected script.
//
//   node scripts/check-csp.cjs [distDir]     (after `npm run build`; needs Playwright, as check-a11y.cjs does)
//
// Other websites are never contacted: their addresses get an empty answer, after the policy has let them through.
const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');
const PAGES = require('./page-types.cjs');

const dist = path.resolve(process.argv[2] ?? 'dist');
const csp = /Content-Security-Policy(?:-Report-Only)?:\s*(.+)/.exec(fs.readFileSync(path.join(dist, '_headers'), 'utf8'))?.[1];
if (!csp || csp.includes('__POLICY__')) { console.log('✗ dist/_headers has no finished security policy'); process.exit(1); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const INJECTED = '<script>window.__injected = true</script><img src="x" onerror="window.__injected = true">';
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = path.join(dist, decodeURIComponent(url.pathname));
  if (url.pathname.startsWith('/api/')) { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"user":null,"config":{"features":{"accounts":true,"uploads":true,"email":true},"turnstileSiteKey":"1x00000000000000000000AA"}}'); }
  if (file.endsWith('/')) file += 'index.html';
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  let body = fs.readFileSync(file);
  if (url.searchParams.has('inject')) body = body.toString().replace('</main>', INJECTED + '</main>');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'content-security-policy': csp });
  res.end(body);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route((u) => u.hostname !== 'localhost', (r) => (r.request().resourceType() === 'script'
    ? r.fulfill({ contentType: 'text/javascript', body: 'window.turnstile = { render: () => "w", reset() {}, remove() {}, getResponse: () => "t" };' })
    : r.fulfill({ contentType: 'text/html', body: '' })));
  await ctx.addInitScript(() => {
    window.__blocked = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__blocked.push(`${e.effectiveDirective}: ${e.blockedURI} ${e.sample ?? ''}`.trim()));
  });
  const failures = [];
  const visit = async (url, act) => {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => failures.push(`${url}: script error, ${e.message}`));
    await page.goto(base + url, { waitUntil: 'load' });
    await act?.(page);
    await page.waitForTimeout(400);
    for (const b of new Set(await page.evaluate(() => window.__blocked))) failures.push(`${url}: blocked ${b}`);
    await page.close();
  };
  const queue = [...PAGES];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await visit(queue.shift()); }));

  // Things that load only when used: search, and each kind of player.
  await visit('/about/', async (p) => {
    const n = await p.evaluate(async () => { const pf = await import('/pagefind/pagefind.js'); return (await pf.search('serling')).results.length; });
    if (!n) failures.push('site search found nothing under the policy');
  });
  for (const src of ['https://www.youtube-nocookie.com/embed/x', 'https://player.vimeo.com/video/1', 'https://archive.org/embed/x', 'https://open.spotify.com/embed/x', 'https://w.soundcloud.com/player/?url=x']) {
    await visit('/about/', (p) => p.evaluate((s) => { const f = document.createElement('iframe'); f.src = s; document.body.append(f); }, src));
  }

  const page = await ctx.newPage();
  await page.goto(`${base}/about/?inject`, { waitUntil: 'load' });
  if (await page.evaluate(() => window.__injected === true)) failures.push('an injected script ran');
  if (!(await page.evaluate(() => window.__blocked.length))) failures.push('the injected script was not reported as blocked');

  await browser.close();
  server.close();
  for (const f of failures) console.log(`✗ ${f}`);
  console.log(failures.length ? `${failures.length} finding(s).` : `✓ ${PAGES.length} pages, search and 5 players work under the security policy; an injected script is blocked.`);
  process.exit(failures.length ? 1 : 0);
})();

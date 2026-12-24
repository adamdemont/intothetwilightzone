#!/usr/bin/env node
// Opens pages of the live site, as visitors get them, and fails if the security headers are missing or the content
// security policy meets anything it didn't expect. scripts/check-csp.cjs checks the build; this also sees whatever
// Cloudflare adds to a page on its way out. It signs nobody in and changes nothing.
//
//   node scripts/check-live.cjs [address]     (default https://intothetwilightzone.com; needs Playwright)
const { chromium } = require('playwright');
const base = (process.argv[2] ?? 'https://intothetwilightzone.com').replace(/\/$/, '');
const PAGES = ['/', '/search/?q=serling', '/episodes/1959/time-enough-at-last/', '/people/rod-serling/', '/songs/iron-maiden-twilight-zone/', '/media/', '/map/', '/quiz/', '/community/', '/account/', '/copyright/', '/about/'];

// Cloudflare adds its visitor-counting script to every page unless Web Analytics is turned off in the dashboard. The
// privacy notice promises no analytics, so the policy blocks it on purpose: reported, but not a failure.
const BLOCKED_ON_PURPOSE = 'https://static.cloudflareinsights.com/';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const findings = [];
  const onPurpose = new Set();
  await page.addInitScript(() => {
    addEventListener('securitypolicyviolation', (e) => console.log(`BLOCKED ${e.effectiveDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber} ${e.sample}`));
  });
  page.on('console', (m) => {
    if (!m.text().startsWith('BLOCKED ')) return;
    const where = new URL(page.url()).pathname;
    if (m.text().includes(` ${BLOCKED_ON_PURPOSE}`)) onPurpose.add(where);
    else findings.push(`${where}: ${m.text()}`);
  });
  for (const p of PAGES) {
    const res = await page.goto(base + p, { waitUntil: 'load', timeout: 30000 });
    const h = res.headers();
    const mode = h['content-security-policy'] ? 'enforced' : h['content-security-policy-report-only'] ? 'watched' : 'missing';
    if (res.status() !== 200) findings.push(`${p}: HTTP ${res.status()}`);
    if (mode === 'missing') findings.push(`${p}: no security policy`);
    if (!h['strict-transport-security']) findings.push(`${p}: no Strict-Transport-Security`);
    await page.waitForTimeout(1500);
    console.log(`${p}: HTTP ${res.status()}, policy ${mode}`);
  }
  // Prove that this check can see a violation, so a silent pass means something.
  const before = findings.length;
  await page.evaluate(() => { const s = document.createElement('script'); s.textContent = '1'; document.body.append(s); });
  await page.waitForTimeout(300);
  if (findings.length === before) findings.push('An injected script raised no violation, so this check saw nothing');
  else findings.length = before;
  await browser.close();
  if (onPurpose.size) console.log(`Cloudflare Web Analytics tried to load on ${onPurpose.size} pages; the policy covers it (docs/log.md, task 6).`);
  for (const f of findings) console.log(`✗ ${f}`);
  console.log(findings.length ? `${findings.length} findings.` : `✓ ${PAGES.length} live pages, nothing unexpected.`);
  process.exit(findings.length ? 1 : 0);
})();

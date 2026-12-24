// The things to do on the site really work (npm run check:play, against `astro preview`): the marathon ends its chosen
// episode at midnight and its link reopens the same program; the guessing game scores a right answer and hides the title
// from its clues; every episode in /echoes/ shows its works.
const { chromium } = require('playwright');
const base = process.argv[2] ?? 'http://localhost:4321';
const fails = [];
const ok = (what, cond, got = '') => { if (!cond) fails.push(`${what}${got !== '' ? ` (got ${got})` : ''}`); };
const minutes = (t) => { const [, h, m, ap] = /(\d+):(\d+) (AM|PM)/.exec(t); return (Number(h) % 12) * 60 + Number(m) + (ap === 'PM' ? 720 : 0); };

async function marathon(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await p.goto(`${base}/marathon/`);
  await p.waitForSelector('#mar-list li');
  const pinned = async () => {
    const start = minutes(await p.textContent('.pin .mar-time'));
    const run = Number(/(\d+) min/.exec(await p.textContent('.pin .mar-meta'))[1]);
    return (start + run) % 1440;
  };
  ok('marathon: the chosen episode ends at midnight', (await pinned()) === 0, await pinned());
  await p.locator('[data-act=down]').first().click();
  await p.selectOption('[name=gap]', '10');
  await p.selectOption('#mar-pin', { index: 5 });
  await p.selectOption('[name=n]', '10');
  ok('marathon: still midnight after changes', (await pinned()) === 0, await pinned());
  const titles = await p.locator('#mar-list a').allTextContents();
  ok('marathon: 13 episodes, none twice', titles.length === 13 && new Set(titles).size === 13, titles.length);
  const again = await ctx.newPage();
  await again.goto(p.url());
  await again.waitForSelector('#mar-list li');
  ok('marathon: the link reopens the same program', JSON.stringify(await again.locator('#mar-list a').allTextContents()) === JSON.stringify(titles));
  await ctx.close();
}

async function guess(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await p.goto(`${base}/guess/`);
  await p.waitForSelector('#gs-clues strong');
  const rows = await p.evaluate(() => fetch('/fan/guess.json').then((r) => r.json()));
  ok('guess: no clue gives away a title of two words or more', !rows.some((r) => r.t.includes(' ') && r.c.some(([, v]) => v.toLowerCase().includes(r.t.toLowerCase()))));
  await p.click('#gs-next');
  while (await p.isEnabled('#gs-next')) await p.click('#gs-next');
  const clues = JSON.stringify(await p.locator('#gs-clues strong').allTextContents());
  const right = rows.find((r) => r.s === '1959' && JSON.stringify(r.c.map((c) => c[1])) === clues);
  ok('guess: the day has an episode of the 1959 series', !!right);
  if (right) {
    await p.fill('#gs-in', right.t.toUpperCase());
    await p.keyboard.press('Enter');
    ok('guess: the right title on the last clue scores 1', /You scored 1 point\./.test(await p.textContent('#gs-msg')), await p.textContent('#gs-msg'));
    await p.reload();
    await p.waitForSelector('#gs-clues strong');
    ok('guess: the day\'s result is kept', /A new one arrives tomorrow/.test(await p.textContent('#gs-msg')));
  }
  await ctx.close();
}

async function echoes(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await p.goto(`${base}/echoes/?ep=1959/to-serve-man`);
  await p.waitForSelector('.echo-decade');
  const rows = await p.evaluate(() => fetch('/fan/echoes.json').then((r) => r.json()));
  const e = rows.find((r) => r.id === '1959/to-serve-man');
  ok('echoes: the address picks the episode and all its works show', (await p.locator('.echo-list details').count()) === e.l.length);
  ok('echoes: every work says why', rows.every((r) => r.l.every((x) => x.w)));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  await Promise.all([marathon(browser), guess(browser), echoes(browser)]);
  await browser.close();
  fails.forEach((f) => console.log(`✗ ${f}`));
  console.log(fails.length ? `${fails.length} findings.` : '✓ The marathon planner, the guessing game and the echoes page work.');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

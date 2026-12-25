// The things to do on the site really work (npm run check:play, against `astro preview`): the marathon ends its chosen
// episode at midnight and its link reopens the same program; the guessing game scores a right answer and hides the title
// from its clues; every episode in /echoes/ shows its works; search puts the thing itself first.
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

// Search puts the thing itself first, by name, with a slip of spelling, or as people remember it.
async function search(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  for (const [q, want] of [['to serve man', 'To Serve Man'], ['rod sterling', 'Rod Serling'], ['the one with the gremlin', 'Nightmare at 20,000 Feet'], ['broken glasses', 'Time Enough at Last'], ['shatner', 'William Shatner'], ['twilight zone movie', 'Twilight Zone: The Movie']]) {
    await p.goto(`${base}/search/?q=${encodeURIComponent(q)}`);
    const got = await p.locator('.best strong').first().textContent({ timeout: 10000 }).catch(() => 'nothing');
    ok(`search: "${q}" puts ${want} first`, got === want, got);
  }
  // The episode finder opens its extra filters when the address uses one.
  await p.goto(`${base}/finder/?season=2&series=1959`);
  await p.waitForSelector('#finder-results li');
  ok('finder: a shared filter is applied and shown', (await p.locator('#finder-results li').count()) === 29 && (await p.locator('#finder-more').getAttribute('open')) !== null, await p.textContent('#finder-count'));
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

// The pictures table keeps most rows in a file of their own: they must arrive, be searchable and be reachable by link.
async function pictures(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 844 } });
  const p = await ctx.newPage();
  await p.goto(`${base}/media/images/`);
  const total = Number(await p.getAttribute('#lib', 'data-total'));
  const all = await p.waitForFunction((n) => document.querySelectorAll('#lib tbody tr').length === n, total, { timeout: 10000 }).then(() => true, () => false);
  ok('pictures: every row arrives', all, `${await p.locator('#lib tbody tr').count()} of ${total}`);
  const id = await p.locator('#lib tbody tr').last().getAttribute('id');
  await p.goto(`${base}/media/`);
  await p.goto(`${base}/media/images/#${id}`);
  ok('pictures: a link to the last one finds it', await p.locator('tr.hit').waitFor({ timeout: 10000 }).then(() => true, () => false), id);
  // The thumbs in a record's bar show at once and wait for their counts.
  await ctx.route('**/api/votes*', () => {});
  await p.goto(`${base}/people/rod-serling/`);
  ok('votes: the thumbs show while their counts load', (await p.locator('.record-actions .vote-btn:visible').count()) === 2);
  await ctx.unroute('**/api/votes*');
  await ctx.route('**/api/votes*', (r) => r.fulfill({ json: { votes: { 'people/rod-serling': { up: 3, down: 1, mine: 0 } } } }));
  await p.goto(`${base}/people/rod-serling/`);
  ok('votes: the counts arrive and the thumbs can be pressed', await p.locator('.record-actions .vote-btn:enabled', { hasText: '3' }).waitFor({ timeout: 10000 }).then(() => true, () => false));
  await ctx.close();
}

// A type's page (decision 0026): its table loads its own rows, and a person's page links to every type they are on.
async function types(browser) {
  const p = await browser.newPage();
  await p.goto(`${base}/people/burgess-meredith/`);
  const links = await p.locator('.role-links a').evaluateAll((l) => l.map((a) => a.getAttribute('href')));
  ok('types: a person links to each kind of work', ['actors', 'narrators-hosts'].every((s) => links.includes(`/discover/people/${s}/`)), links.join(' '));
  await p.goto(`${base}/discover/people/actors/?q=burgess+meredith`);
  const row = p.locator('#gt tbody tr', { hasText: 'Burgess Meredith' });
  await row.first().waitFor({ timeout: 10000 }).catch(() => {});
  ok('types: the row names his parts', /Time Enough at Last \(Henry Bemis\)/.test(await row.first().textContent().catch(() => '')), await p.textContent('.gt-count'));
  await p.goto(`${base}/discover/organizations/?real=In+the+stories&q=whipple`);
  ok('types: the filter finds an organization of the stories', await p.waitForFunction(() => { const r = document.querySelectorAll('#gt tbody tr'); return r.length === 1 && /Whipple/.test(r[0].textContent); }, null, { timeout: 10000 }).then(() => true, () => false));
  await p.close();
}

// Motion (decision 0027): the switch remembers, the room changes when out of sight, a story opening ends on its title, and
// a device set to reduce motion gets a still page.
async function zone(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 844 } });
  const p = await ctx.newPage();
  await p.goto(`${base}/`);
  // The room, seen for a moment and then scrolled away from.
  const step = () => p.getAttribute('[data-room]', 'data-step');
  const before = await step();
  await p.locator('[data-room]').scrollIntoViewIfNeeded();
  await p.waitForTimeout(2600);
  ok('room: nothing changes while you look', (await step()) === before);
  await p.evaluate(() => scrollTo(0, 0));
  ok('room: it changes when you look away', await p.waitForFunction((b) => document.querySelector('[data-room]').dataset.step !== b, before, { timeout: 4000 }).then(() => true, () => false));
  ok('sky: the home page has one', (await p.locator('.zone-sky').count()) === 1);
  await p.click('[data-motion]');
  await p.goto(`${base}/episodes/1959/time-enough-at-last/`);
  ok('switches: the choice is kept', await p.evaluate(() => document.documentElement.classList.contains('still') && !document.querySelector('.zone-sky')));
  await p.click('[data-tale-open]');
  ok('opening: with motion off every line shows at once', (await p.locator('.tale-lines p:visible').count()) === 5);
  await p.keyboard.press('Escape');
  await p.click('[data-motion]');
  ok('switches: motion comes back on', !(await p.evaluate(() => document.documentElement.classList.contains('still'))));
  ok('sky: only the home page has one', !(await p.locator('.zone-sky').count()));
  await p.click('[data-tale-open]');
  ok('opening: one line at a time, the title last', (await p.locator('.tale-lines p:visible').count()) === 1 && await p.locator('.tale-title').waitFor({ state: 'visible', timeout: 25000 }).then(() => true, () => false));
  await ctx.close();
  const c = await browser.newContext({ reducedMotion: 'reduce' }), q = await c.newPage();
  await q.goto(`${base}/`);
  ok('motion: a device set to reduce motion gets a still page', !(await q.locator('.zone-sky').count()));
  await c.close();
}

// Calm pages (decision 0029): a table opens with search, sort and one Filters button; an episode opens with its story.
async function calm(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 844 } }), p = await ctx.newPage();
  await p.goto(`${base}/view/`);
  ok('table: the filters start folded', !(await p.locator('#gt-form .gt-f:visible').count()) && await p.isHidden('.gt-reset'));
  await p.click('.gt-toggle');
  await p.locator('#gt-form .gt-f:visible select').first().selectOption({ index: 1 });
  await p.waitForFunction(() => document.querySelector('.gt-on').textContent.includes('(1)'));
  ok('table: Clear appears with something to clear', await p.isVisible('.gt-reset'));
  await p.click('.gt-reset');
  ok('table: Clear puts everything back', await p.waitForFunction(() => !document.querySelector('.gt-on').textContent && document.querySelector('.gt-reset').hidden, null, { timeout: 5000 }).then(() => true, () => false));
  await p.goto(`${base}/episodes/1959/time-enough-at-last/`);
  const top = (q) => p.locator(q).first().evaluate((e) => e.getBoundingClientRect().top);
  ok('episode: the story comes before the checklist', (await top('.ep-story')) < (await top('.track')));
  await ctx.close();
}

// The opening animation (decision 0028): it plays by itself on arrival, ends by itself, and stays out of the way.
async function intro(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage();
  const playing = (q = p) => q.locator('.zone-intro').count().then((n) => n > 0);
  const gone = (ms, q = p) => q.waitForFunction(() => !document.querySelector('.zone-intro, .at-intro'), null, { timeout: ms }).then(() => true, () => false);
  await p.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  ok('intro: it plays on arrival', await playing());
  ok('intro: it ends by itself', await gone(8000));
  await p.reload();
  ok('intro: once a visit', !(await playing()));
  for (const era of ['1959', '1983', '1985', '2002', '2019']) {
    await p.goto(`${base}/?intro=${era}`, { waitUntil: 'domcontentloaded' });
    ok(`intro: ${era} plays in its own theme`, await playing() && (await p.evaluate(() => document.documentElement.dataset.theme || '1959')) === era);
    await p.keyboard.press('Shift');
    ok(`intro: a key ends ${era} at once`, await gone(1500));
    // Each era's drawing covers the page at the start and has uncovered nearly all of it by the end.
    const seen = await p.evaluate((e) => {
      const skip = window.zoneIntro(e), c = document.querySelector('.zone-intro'), g = c.getContext('2d');
      const covered = (u) => { skip.at(u); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i]; return n / (d.length / 4) / 255; };
      const out = [covered(0.4), covered(0.99)]; skip(); return out;
    }, era);
    ok(`intro: ${era} covers the page, then uncovers it (${seen.map((n) => n.toFixed(2))})`, seen[0] > 0.99 && seen[1] < 0.1);
    await gone(1500);
  }
  await ctx.close();
  const c = await browser.newContext(), q = await c.newPage();
  await q.goto(`${base}/discover/`);
  await q.click('.site-header a[href="/"]');
  ok('intro: not when coming from another page of the site', !(await playing(q)));
  await c.close();
  const s = await browser.newContext({ reducedMotion: 'reduce' }), r = await s.newPage();
  await r.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
  ok('intro: never by itself with reduced motion', !(await playing(r)));
  await r.goto(`${base}/?intro=1985`, { waitUntil: 'domcontentloaded' });
  ok('intro: a link that asks for it plays even then', await playing(r) && await gone(8000, r));
  await s.close();
}

(async () => {
  const browser = await chromium.launch();
  await Promise.all([marathon(browser), guess(browser), echoes(browser), search(browser), pictures(browser), types(browser), zone(browser), intro(browser), calm(browser)]);
  await browser.close();
  fails.forEach((f) => console.log(`✗ ${f}`));
  console.log(fails.length ? `${fails.length} findings.` : '✓ The marathon planner, the guessing game, the echoes page, search, the finder, the pictures table, the vote buttons, the type pages, the motion features and the opening animations work.');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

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

// Sights and sounds (decision 0027): the door opens the home page once and only for someone arriving from outside, the
// switches remember, each era makes a sound that is neither silent nor too loud, the room changes when out of sight, and
// a story opening ends on its title. A device set to reduce motion gets a still page and no door.
async function zone(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 844 } });
  const p = await ctx.newPage();
  const door = (q = p) => q.locator('#zone-door').isVisible();
  await p.goto(`${base}/`);
  ok('door: it meets a first visit', await door());
  ok('door: the page behind it can\'t be reached', await p.evaluate(() => document.querySelector('.site-header').inert));
  await p.keyboard.press('Escape');
  ok('door: Escape goes straight in', await p.locator('#zone-door').waitFor({ state: 'hidden', timeout: 5000 }).then(() => p.evaluate(() => !document.querySelector('.site-header').inert), () => false));
  await p.goto(`${base}/`);
  ok('door: it does not come back', !(await door()));
  await p.goto(`${base}/?door`);
  await p.click('[data-enter=sound]');
  ok('door: it opens when asked for, and lets you in', await p.locator('#zone-door').waitFor({ state: 'hidden', timeout: 8000 }).then(() => true, () => false));
  ok('sound: the door turned it on', await p.evaluate(() => window.zone.soundOn() && localStorage.getItem('tz-sound') === 'on'));
  // The room, seen for a moment and then scrolled away from.
  const step = () => p.getAttribute('[data-room]', 'data-step');
  const before = await step();
  await p.locator('[data-room]').scrollIntoViewIfNeeded();
  await p.waitForTimeout(2600);
  ok('room: nothing changes while you look', (await step()) === before);
  await p.evaluate(() => scrollTo(0, 0));
  ok('room: it changes when you look away', await p.waitForFunction((b) => document.querySelector('[data-room]').dataset.step !== b, before, { timeout: 4000 }).then(() => true, () => false));
  await p.click('.util-end [data-sound]');
  await p.click('.util-end [data-motion]');
  await p.goto(`${base}/episodes/1959/time-enough-at-last/`);
  ok('switches: both choices are kept', await p.evaluate(() => !window.zone.soundOn() && !window.zone.moving() && !document.querySelector('.zone-sky')));
  await p.click('[data-tale-open]');
  ok('opening: with motion off every line shows at once', (await p.locator('.tale-lines p:visible').count()) === 5);
  await p.keyboard.press('Escape');
  await p.click('.util-end [data-motion]');
  ok('switches: motion comes back on', (await p.locator('.zone-sky').count()) === 1);
  await p.click('[data-tale-open]');
  ok('opening: one line at a time, the title last', (await p.locator('.tale-lines p:visible').count()) === 1 && await p.locator('.tale-title').waitFor({ state: 'visible', timeout: 25000 }).then(() => true, () => false));
  const levels = await p.evaluate(async () => {
    const { zoneAudio } = await import('/zone-audio.js'), out = {};
    for (const era of ['1959', '1983', '1985', '2002', '2019']) {
      const c = new OfflineAudioContext(1, 22050 * 10, 22050), z = zoneAudio(c);
      z.volume(1); z.play(era, 9);
      const d = (await c.startRendering()).getChannelData(0);
      let peak = 0, sum = 0; for (const x of d) { peak = Math.max(peak, Math.abs(x)); sum += x * x; }
      out[era] = [peak, Math.sqrt(sum / d.length)];
    }
    return out;
  });
  for (const [era, [peak, rms]] of Object.entries(levels)) ok(`sound: ${era} can be heard and never clips`, peak < 0.99 && rms > 0.01, `peak ${peak.toFixed(2)}, average ${rms.toFixed(3)}`);
  await ctx.close();
  const from = async (opts, referer) => { const c = await browser.newContext(opts), q = await c.newPage(); await q.goto(`${base}/`, { referer }); const r = [await door(q), await q.evaluate(() => window.zone.moving())]; await c.close(); return r; };
  ok('door: someone from a search engine goes straight to the page', !(await from({}, 'https://www.google.com/'))[0]);
  ok('door: someone from another site meets it', (await from({}, 'https://example.com/'))[0]);
  const [d, m] = await from({ reducedMotion: 'reduce' });
  ok('motion: a device set to reduce motion gets a still page and no door', !d && !m);
}

(async () => {
  const browser = await chromium.launch();
  await Promise.all([marathon(browser), guess(browser), echoes(browser), search(browser), pictures(browser), types(browser), zone(browser)]);
  await browser.close();
  fails.forEach((f) => console.log(`✗ ${f}`));
  console.log(fails.length ? `${fails.length} findings.` : '✓ The marathon planner, the guessing game, the echoes page, search, the finder, the pictures table, the vote buttons, the type pages, and the sights and sounds work.');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

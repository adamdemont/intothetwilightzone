// Google and Microsoft sign-in only finish in the browser that started them. Against `wrangler pages dev` with
// GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET set to anything (--binding). The made-up code is refused by Google (or the
// network), so "google_failed" means the state was accepted and "expired" means it was not.
const B = process.env.BASE ?? 'http://localhost:8788';
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'PASS' : 'FAIL'} ${m}`); if (!c) fails++; };
const get = (path, cookie = '') => fetch(B + path, { redirect: 'manual', headers: cookie ? { Cookie: cookie } : {} });
const start = async () => {
  const r = await get('/api/auth/google/start');
  const set = r.headers.getSetCookie().find((c) => c.startsWith('__Host-tz_o='));
  return { state: new URL(r.headers.get('location')).searchParams.get('state'), set, cookie: set?.split(';')[0] ?? '' };
};
const finish = async (state, cookie) => {
  const r = await get(`/api/auth/google/callback?code=made-up&state=${state}`, cookie);
  return { to: r.headers.get('location') ?? '', cleared: r.headers.getSetCookie().some((c) => c.startsWith('__Host-tz_o=;') && c.includes('Max-Age=0')) };
};

const a = await start();
ok(a.state && /HttpOnly/.test(a.set) && /Secure/.test(a.set) && /SameSite=Lax/.test(a.set), 'starting sets a private cookie');
ok((await finish(a.state, '')).to.endsWith('#error=expired'), 'a browser that did not start it is refused');
const b = await start();
ok((await finish(a.state, b.cookie)).to.endsWith('#error=expired'), "another flow's cookie is refused");
const done = await finish(a.state, a.cookie);
ok(done.to.endsWith('#error=google_failed'), `the browser that started it goes on to Google (${done.to})`);
ok(done.cleared, 'the cookie is cleared afterwards');
ok((await finish(a.state, a.cookie)).to.endsWith('#error=expired'), 'a flow works once');
process.exit(fails ? 1 : 0);

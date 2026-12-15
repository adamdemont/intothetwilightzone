// Fan accounts API checks against `wrangler pages dev` on the commons tables (migration 0003, decision 0025): profile,
// lists, suggestions, contributions, forums, reports, moderation, copyright notices, data export and old ids.
// Turnstile uses Cloudflare's always-pass test keys from wrangler.example.toml. Setup (members adam, bea, cal and dot with sessions "tok-<handle>"): see scripts/e2e/votes-seed.py, or seed the old
// tables and apply migrations/console/0003_commons_accounts.sql to test the move itself. Run on a fresh database.
const B = 'http://localhost:8788';
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'PASS' : 'FAIL'} ${m}`); if (!c) fails++; };
const call = async (who, path, body, method) => {
  const h = { Cookie: who ? `__Host-tz_s=tok-${who}` : '' };
  if (body !== undefined || (method && method !== 'GET')) { h['Content-Type'] = 'application/json'; h.Origin = B; }
  const r = await fetch(B + path, { method: method ?? (body ? 'POST' : 'GET'), headers: h, body: body ? JSON.stringify({ turnstile: 'XXXX.DUMMY.TOKEN.XXXX', ...body }) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { s: r.status, j };
};

// Who am I
let r = await call('adam', '/api/me');
ok(r.s === 200 && r.j.user?.handle === 'adam' && r.j.user.role === 'admin' && typeof r.j.user.id === 'number' && r.j.user.createdAt > 1.7e12, `admin signed in on Users + Profiles (${JSON.stringify(r.j.user)})`);
ok(r.j.queue && r.j.queue.suggestions === 0, 'editor queue counts read from the new tables');
r = await call(null, '/api/me'); ok(r.s === 200 && r.j.user === null, 'signed out /api/me');

// Profile
r = await call('bea', '/api/account/profile', { displayName: 'Bea B', bio: 'Fan since 1985', showFavorites: true });
ok(r.s === 200, 'update profile');
r = await call('bea', '/api/me'); ok(r.j.user.displayName === 'Bea B' && r.j.user.bio === 'Fan since 1985' && r.j.user.showFavorites === true, 'profile saved to Profiles');

// Lists
r = await call('bea', '/api/lists', { list: 'favorite', key: 'episodes/1959/walking-distance', on: true }); ok(r.s === 200, 'add to favorites');
r = await call('bea', '/api/lists', { list: 'favorite', key: 'episodes/1959/walking-distance', on: true }); ok(r.s === 200, 'adding twice is harmless');
r = await call('bea', '/api/lists/merge', { watched: { 'episodes/1959/the-hitch-hiker': '2026-01-02' }, later: { 'films/twilight-zone-the-movie': 'bad-date' } });
ok(r.s === 200 && r.j.merged === 2, `merge the browser checklist (${r.j.merged})`);
r = await call('bea', '/api/lists');
ok(r.j.favorite['episodes/1959/walking-distance'] && r.j.watched['episodes/1959/the-hitch-hiker'] === '2026-01-02' && /^\d{4}-\d{2}-\d{2}$/.test(r.j.later['films/twilight-zone-the-movie']), 'lists read back with their dates');
r = await call('bea', '/api/lists', { list: 'watched', key: 'episodes/1959/the-hitch-hiker', on: false }); r = await call('bea', '/api/lists');
ok(!r.j.watched['episodes/1959/the-hitch-hiker'], 'remove from a list');

// Public profile shows favorites only when asked
r = await call(null, '/api/members/bea'); ok(r.s === 200 && r.j.member.display_name === 'Bea B' && r.j.favorites?.[0]?.item_key === 'episodes/1959/walking-distance', 'public profile with favorites');
r = await call(null, '/api/members/BEA'); ok(r.s === 200, 'handles match ignoring case');

// Suggestions -> Feedback
r = await call('bea', '/api/suggestions', { kind: 'correction', title: 'Wrong air date', body: 'The air date should be 1959.', sources: 'A book', credit: false });
ok(r.s === 200 && typeof r.j.id === 'number', `suggestion saved (${r.j.id})`);
const sid = r.j.id;
r = await call('adam', '/api/mod/queue?q=suggestions'); const sq = r.j.items?.find((x) => x.id === sid);
ok(sq && sq.kind === 'correction' && sq.status === 'pending' && sq.credit === 0 && sq.handle === 'bea', 'suggestion in the moderation queue');
r = await call('adam', '/api/mod/action', { type: 'suggestion', id: String(sid), action: 'accepted', note: 'Fixed, thanks' }); ok(r.s === 200, 'accept suggestion');
r = await call('bea', '/api/account/contributions'); ok(r.j.suggestions?.[0]?.status === 'accepted' && r.j.suggestions[0].review_note === 'Fixed, thanks', 'member sees it accepted');

// Contributions -> Attachments
r = await call('cal', '/api/uploads', { kind: 'text', title: 'My essay', body: 'x'.repeat(60), rights: 'own', agree: true, itemKey: 'episodes/1959/walking-distance' });
ok(r.s === 200 && typeof r.j.id === 'number' && r.j.uploadUrl === null, 'written piece saved');
const uid = r.j.id;
r = await call(null, `/api/uploads/${uid}`); ok(r.s === 404, 'pending contribution hidden from the public');
r = await call('cal', `/api/uploads/${uid}`); ok(r.s === 200 && r.j.upload.mine === true && r.j.upload.status === 'pending', 'author sees their pending piece');
r = await call('adam', '/api/mod/action', { type: 'upload', id: String(uid), action: 'approved' }); ok(r.s === 200, 'approve contribution');
r = await call(null, '/api/uploads?item=episodes/1959/walking-distance'); ok(r.j.uploads?.[0]?.id === uid && r.j.uploads[0].handle === 'cal', 'approved piece listed on its record');
r = await call(null, `/api/uploads?before=${Date.now() + 1000}`); ok(r.j.uploads?.length === 1, 'paging by time');
r = await call('cal', '/api/uploads', { kind: 'link', title: 'A link', linkUrl: 'https://example.test/', rights: 'licensed', license: 'CC BY 4.0', agree: true });
const lid = r.j.id; r = await call('cal', `/api/uploads/${lid}`, undefined, 'DELETE'); ok(r.s === 200, 'withdraw a contribution');

// Forums: a member's first two posts wait for review
r = await call(null, '/api/forum/categories'); ok(r.j.categories?.length === 10 && r.j.categories[0].id === 'general', 'ten forum sections, in order');
r = await call('dot', '/api/forum/topics', { category: 'general', title: 'Hello there', body: 'My first post', itemKey: 'people/rod-serling' });
ok(r.s === 200 && r.j.held === true && typeof r.j.id === 'number', 'new member topic held for review');
const tid = r.j.id;
r = await call(null, `/api/forum/topics/${tid}`); ok(r.s === 404, 'held topic hidden from the public');
r = await call('dot', `/api/forum/topics/${tid}`); ok(r.s === 200 && r.j.topic.mine && r.j.posts.length === 1 && r.j.posts[0].mine === 1, 'author sees their held topic');
r = await call('adam', '/api/mod/queue?q=posts'); const hp = r.j.items?.find((x) => x.topic_id === tid);
ok(hp && hp.topic_status === 'pending' && hp.handle === 'dot', 'held post in the moderation queue');
r = await call('adam', '/api/mod/action', { type: 'post', id: String(hp.id), action: 'visible' }); ok(r.s === 200, 'approve the post');
r = await call(null, `/api/forum/topics/${tid}`); ok(r.s === 200 && r.j.topic.status === 'visible' && r.j.topic.post_count === 1 && r.j.topic.category_id === 'general', 'topic published with its post');
r = await call('adam', `/api/forum/topics/${tid}/posts`, { body: 'Welcome!' }); ok(r.s === 200 && r.j.held === false, 'admin reply not held');
const pid = r.j.id;
r = await call('adam', `/api/forum/posts/${pid}`, { body: 'Welcome aboard!' }, 'PATCH'); ok(r.s === 200, 'edit own post');
r = await call('bea', `/api/forum/posts/${pid}`, { body: 'Hijack' }, 'PATCH'); ok(r.s === 404, "can't edit someone else's post");
r = await call(null, `/api/forum/topics/${tid}`); const ed = r.j.posts.find((p) => p.id === pid);
ok(ed?.body === 'Welcome aboard!' && ed.edited_at > 0 && r.j.topic.post_count === 2, 'edit shows, count is 2');
r = await call(null, '/api/forum/topics?category=general'); ok(r.j.topics?.[0]?.id === tid && r.j.topics[0].handle === 'dot', 'topic listed in its section');
r = await call(null, '/api/forum/topics?item=people/rod-serling'); ok(r.j.topics?.length === 1, 'topic listed on its record');
r = await call('adam', `/api/forum/posts/${pid}`, undefined, 'DELETE'); r = await call(null, `/api/forum/topics/${tid}`);
ok(r.j.posts.find((p) => p.id === pid)?.status === 'deleted' && r.j.topic.post_count === 1, 'delete own post');
r = await call('adam', '/api/mod/action', { type: 'topic', id: String(tid), action: 'pin' }); r = await call('adam', '/api/mod/action', { type: 'topic', id: String(tid), action: 'lock' });
r = await call('bea', `/api/forum/topics/${tid}/posts`, { body: 'Too late' }); ok(r.s === 403, 'locked topic refuses member replies');
r = await call('adam', '/api/mod/action', { type: 'topic', id: String(tid), action: 'move', category: 'site-feedback' });
r = await call(null, `/api/forum/topics/${tid}`); ok(r.j.topic.category_id === 'site-feedback' && r.j.topic.pinned === 1 && r.j.topic.locked === 1, 'pin, lock and move');

// Reports
r = await call('bea', '/api/reports', { targetType: 'topic', targetId: String(tid), reason: 'off-topic', note: 'Wrong place' }); ok(r.s === 200, 'report a topic');
r = await call('bea', '/api/reports', { targetType: 'user', targetId: 'umemberd000001', reason: 'abuse' }); ok(r.s === 200, 'report a member by their old id');
r = await call('bea', '/api/reports', { targetType: 'post', targetId: '999999', reason: 'spam' }); ok(r.s === 404, 'report on a missing post refused');
r = await call('adam', '/api/mod/queue?q=reports'); const rep = r.j.items?.find((x) => x.target_type === 'user');
ok(rep && rep.reason === 'abuse' && rep.target_text === 'dot' && rep.handle === 'bea' && r.j.items.some((x) => x.target_type === 'topic' && x.topic_id === tid && x.reason === 'off-topic'), 'reports in the queue with their targets');
r = await call('adam', '/api/mod/action', { type: 'report', id: String(rep.id), action: 'dismissed' }); ok(r.s === 200, 'dismiss a report');
r = await call('adam', '/api/mod/queue?q=reports&status=done'); ok(r.j.items?.some((x) => x.id === rep.id && x.status === 'dismissed'), 'dismissed report in the done list');

// Members, roles, log
r = await call('adam', '/api/mod/members?handle=b'); ok(r.j.members?.[0]?.handle === 'bea' && r.j.members[0].status === 'active', 'find a member');
r = await call('adam', '/api/mod/action', { type: 'user', id: 'umemberc000001', action: 'make-moderator' }); ok(r.s === 200, 'make cal a moderator (old id)');
r = await call('cal', '/api/me'); ok(r.j.user.role === 'moderator', 'cal is a moderator');
r = await call('cal', '/api/mod/action', { type: 'user', id: String((await call('adam', '/api/me')).j.user.id), action: 'suspend' }); ok(r.s === 403, "a moderator can't suspend the admin");
r = await call('adam', '/api/mod/log'); ok(r.j.log?.some((x) => x.action === 'user:make-moderator' && x.handle === 'adam') && r.j.log.some((x) => x.action === 'suggestion:accepted'), 'moderation log');

// Copyright notices
r = await call(null, '/api/takedowns', { name: 'A Holder', email: 'legal@example.test', work: 'A photograph of mine', urls: 'https://intothetwilightzone.com/x/', signature: 'A Holder', goodFaith: true, accurate: true });
ok(r.s === 200, 'copyright notice without an account');
r = await call('adam', '/api/mod/queue?q=takedowns'); const td = r.j.items?.[0];
ok(td?.name === 'A Holder' && td.status === 'open' && td.statement_good_faith === 1, 'notice in the queue');
r = await call('adam', '/api/mod/action', { type: 'takedown', id: String(td.id), action: 'actioned', note: 'Removed' }); ok(r.s === 200, 'notice handled');

// Account security, export, sign out everywhere
r = await call('bea', '/api/account/security'); ok(Array.isArray(r.j.passkeys) && r.j.sessions?.length >= 1 && r.j.sessions.some((x) => x.current), 'devices list');
r = await call('bea', '/api/account/export'); ok(r.j.account?.handle === 'bea' && r.j.lists?.length === 2 && r.j.suggestions?.length === 1 && r.j.suggestions[0].kind === 'correction', 'data export');

// Delete dot: topic stays without an author, posts are deleted
r = await call('dot', '/api/account/delete', { confirm: 'dot' }); ok(r.s === 200, 'dot deletes the account');
r = await call(null, `/api/forum/topics/${tid}`); ok(r.s === 200 && r.j.topic.handle === null && r.j.posts[0].status === 'deleted', "deleted member's topic kept, their post deleted");
r = await call('dot', '/api/me'); ok(r.j.user === null, 'deleted member is signed out');

console.log(fails ? `${fails} FAILED` : 'ALL PASS');
process.exit(fails ? 1 : 0);

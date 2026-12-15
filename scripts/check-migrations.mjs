// Proves migration 0003 (commons tables) copies every row of the old fan-account tables without loss.
// Builds a throwaway SQLite database with 0001 and 0002, fills it with synthetic rows that cover every table and the
// awkward cases (a passkey-only member, a deleted member's posts, a report on a deleted target, a suspended member),
// applies 0003 twice (it must be safe to re-run), and compares counts and values. Run in CI by `npm run check:server`.
// node:sqlite is built into Node 22.13 and later.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';

const dir = 'migrations';
const files = readdirSync(dir).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort();
const read = (prefix) => readFileSync(`${dir}/${files.find((f) => f.startsWith(prefix))}`, 'utf8');
let fails = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`); if (!cond) fails++; };

// 1. Every migration applies, in order, to an empty database.
{
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (const f of files) db.exec(readFileSync(`${dir}/${f}`, 'utf8'));
  ok(true, `all ${files.length} migrations apply to an empty database`);
  db.close();
}

// 2. The copy: old tables with synthetic rows, then 0003.
const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys = ON');
db.exec(read('0001'));
db.exec(read('0002'));
const T = Date.UTC(2026, 10, 25, 12, 0, 0, 123); // 2026-11-25 12:00:00.123 UTC
const run = (sql, ...a) => db.prepare(sql).run(...a);
// Members: an admin with email and Google, a passkey-only member, a moderator with Microsoft, a suspended member.
run("INSERT INTO users VALUES ('uadam', 'AdamdeMont', 'Adam', 'adam@example.test', 1, 'Site editor', 'admin', 'active', 1, ?, ?)", T, T + 1000);
run("INSERT INTO users VALUES ('ubea', 'bea_fan', 'Bea', NULL, 0, '', 'member', 'active', 0, ?, ?)", T + 1, T + 1);
run("INSERT INTO users VALUES ('ucal', 'Cal', 'Cal M', 'cal@example.test', 0, 'Hi', 'moderator', 'active', 0, ?, ?)", T + 2, T + 2);
run("INSERT INTO users VALUES ('udot', 'dot', 'Dot', 'dot@example.test', 1, '', 'member', 'suspended', 0, ?, ?)", T + 3, T + 3);
run("INSERT INTO passkeys VALUES ('cred-adam', 'uadam', 'pk1', 5, 'internal,hybrid', 'multiDevice', 1, 'iPhone', ?, ?)", T, T + 50);
run("INSERT INTO passkeys VALUES ('cred-bea', 'ubea', 'pk2', 0, '', '', 0, '', ?, NULL)", T + 1);
run("INSERT INTO identities VALUES ('google', 'g-123', 'uadam', ?)", T);
run("INSERT INTO identities VALUES ('microsoft', 'm-456', 'ucal', ?)", T);
run("INSERT INTO sessions VALUES ('hash-adam', 'uadam', ?, ?, ?, 'Safari on iPhone')", T, T + 5, T + 30 * 864e5);
run("INSERT INTO sessions VALUES ('hash-bea', 'ubea', ?, ?, ?, '')", T, T, T + 864e5);
run("INSERT INTO challenges VALUES ('ch1', 'signup', '{}', ?)", T + 600000);
run("INSERT INTO list_items VALUES ('uadam', 'favorite', 'episodes/1959/walking-distance', '2026-11-25')");
run("INSERT INTO list_items VALUES ('uadam', 'watched', 'episodes/1959/walking-distance', '2026-11-26')");
run("INSERT INTO list_items VALUES ('ubea', 'later', 'films/twilight-zone-the-movie', '2026-11-27')");
run("INSERT INTO list_items VALUES ('ubea', 'wanted', 'works/some-collectible', '2026-11-28')");
run("INSERT INTO list_items VALUES ('ucal', 'owned', 'books/stories-from-the-twilight-zone', '2026-11-29')");
run("INSERT INTO suggestions VALUES ('s1', 'ubea', 'new', '', 'A new film', 'Details here', 'A source', 1, 'pending', '', NULL, NULL, ?)", T);
run("INSERT INTO suggestions VALUES ('s2', 'ucal', 'correction', 'https://intothetwilightzone.com/x/', 'Wrong year', 'It was 1960', '', 0, 'accepted', 'Fixed', 'uadam', ?, ?)", T + 9, T + 1);
run("INSERT INTO suggestions VALUES ('s3', NULL, 'idea', '', 'An idea', 'From a deleted member', '', 1, 'declined', '', 'ucal', ?, ?)", T + 9, T + 2);
run("INSERT INTO uploads VALUES ('up1', 'ubea', 'file', 'My photo', 'At the Bradbury', 'places/bradbury-building', 'own', '', '', '', 'uploads/ubea/up1', 'p.jpg', 'image/jpeg', 12345, 'approved', '', 'ucal', ?, ?)", T + 9, T);
run("INSERT INTO uploads VALUES ('up2', 'ucal', 'text', 'An essay', '', '', 'own', '', 'Long text body', '', '', '', '', 0, 'pending', '', NULL, NULL, ?)", T + 1);
run("INSERT INTO uploads VALUES ('up3', 'ubea', 'link', 'A link', '', 'episodes/1959/walking-distance', 'licensed', 'CC BY 4.0', '', 'https://example.test/', '', '', '', 0, 'rejected', 'Off topic', 'uadam', ?, ?)", T + 9, T + 2);
run("INSERT INTO topics VALUES ('tp1', 'general', 'ubea', 'Hello', '', 'visible', 0, 1, 3, ?, ?)", T, T + 20);
run("INSERT INTO topics VALUES ('tp2', 'original-series', NULL, 'About Walking Distance', 'episodes/1959/walking-distance', 'pending', 1, 0, 0, ?, ?)", T + 1, T + 1);
run("INSERT INTO posts VALUES ('ps1', 'tp1', 'ubea', 'First', 'visible', ?, NULL)", T);
run("INSERT INTO posts VALUES ('ps2', 'tp1', 'ucal', 'Reply', 'visible', ?, ?)", T + 10, T + 15);
run("INSERT INTO posts VALUES ('ps3', 'tp1', NULL, '', 'deleted', ?, NULL)", T + 20);
run("INSERT INTO posts VALUES ('ps4', 'tp2', NULL, 'Held post by a member who left', 'pending', ?, NULL)", T + 1);
run("INSERT INTO posts VALUES ('ps5', 'tp1', 'udot', 'Spam', 'hidden', ?, NULL)", T + 30);
run("INSERT INTO reports VALUES ('r1', 'ucal', 'post', 'ps5', 'spam', 'Spam link', 'actioned', ?, 'uadam', ?)", T + 31, T + 40);
run("INSERT INTO reports VALUES ('r2', 'ubea', 'user', 'ugone', 'abuse', '', 'open', ?, NULL, NULL)", T + 32);
run("INSERT INTO reports VALUES ('r3', 'ubea', 'topic', 'tp2', 'off-topic', '', 'dismissed', ?, 'ucal', ?)", T + 33, T + 34);
run("INSERT INTO reports VALUES ('r4', NULL, 'upload', 'up1', 'copyright', 'Not theirs', 'open', ?, NULL, NULL)", T + 35);
run("INSERT INTO takedowns VALUES ('d1', 'A Rights Holder', 'Studio', 'legal@example.test', 'A film still', 'https://intothetwilightzone.com/y/', 1, 1, 'A R Holder', 'open', '', ?, NULL)", T);
run("INSERT INTO rate_limits VALUES ('post:ubea', 100, 2)");
run("INSERT INTO audit_log (actor_id, action, target_type, target_id, note, at) VALUES ('uadam', 'post:hidden', 'post', 'ps5', 'spam', ?)", T + 41);
run("INSERT INTO audit_log (actor_id, action, target_type, target_id, note, at) VALUES ('uadam', 'vote-alert:keep', 'record', 'people/rod-serling', '', ?)", T + 42);
run("INSERT INTO votes VALUES ('uadam', 'episodes/1959/walking-distance', 1, ?, ?)", T, T);
run("INSERT INTO votes VALUES ('ubea', 'episodes/1959/walking-distance', -1, ?, ?)", T, T + 5);
run("INSERT INTO votes VALUES ('udot', 'people/rod-serling', -1, ?, ?)", T, T);
run("INSERT INTO vote_totals VALUES ('episodes/1959/walking-distance', 1, 1, ?)", T + 5);
run("INSERT INTO vote_totals VALUES ('people/rod-serling', 0, 0, ?)", T + 5);
run("INSERT INTO vote_alerts VALUES ('people/rod-serling', 'Rod Serling', '/people/rod-serling/', 'kept', 0, 1, 2, ?, ?, 'uadam', ?, 'Fine')", T, T + 1, T + 2);

const before = Object.fromEntries(['users', 'passkeys', 'identities', 'sessions', 'list_items', 'suggestions', 'uploads', 'forum_categories', 'topics', 'posts', 'reports', 'takedowns', 'audit_log', 'votes', 'vote_totals', 'vote_alerts']
  .map((t) => [t, db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n]));

const schemaOf = () => db.prepare("SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").all().map((r) => `${r.type} ${r.name}: ${r.sql}`).join('\n');
const oldSchema = schemaOf();
const m3 = read('0003');
db.exec(m3);
let again = '';
try { db.exec(m3); } catch (e) { again = String(e.message); }
ok(/already another table.*legacy_users/.test(again), `running 0003 a second time stops at its first statement (${again})`);
const n = (sql) => db.prepare(sql).get().n;
const pairs = [['users', 'Users'], ['users', 'Profiles'], ['passkeys', 'UserPasskeys'], ['identities', 'UserIdentities'], ['sessions', 'Sessions'], ['list_items', 'ListItems'],
  ['suggestions', 'Feedback'], ['uploads', 'Attachments'], ['forum_categories', 'Communities'], ['topics', 'SocialPosts'], ['posts', 'Comments'], ['reports', 'ModerationReports'],
  ['takedowns', 'TakedownNotices'], ['audit_log', 'AuditEvents'], ['votes', 'Reactions'], ['vote_totals', 'VoteTotals'], ['vote_alerts', 'VoteAlerts']];
for (const [o, nw] of pairs) ok(n(`SELECT COUNT(*) AS n FROM ${nw}`) === before[o], `${o} (${before[o]}) -> ${nw} (${n(`SELECT COUNT(*) AS n FROM ${nw}`)})`);
ok(n('SELECT COUNT(*) AS n FROM Lists') === 5 * before.users, 'five lists per member');
ok(db.prepare('PRAGMA foreign_key_check').all().length === 0, 'no broken links between the new tables');

const one = (sql, ...a) => db.prepare(sql).get(...a);
const adam = one("SELECT U.*, P.Handle, P.Bio, P.ShowFavorites FROM Users U JOIN Profiles P ON P.UserID = U.ID WHERE U.LegacyID = 'uadam'");
ok(adam.Email === 'adam@example.test' && adam.Role === 'Admin' && adam.Status === 'Active' && adam.IsEmailVerified === 1 && adam.AuthProvider === 'Google'
  && adam.WebAuthnUserID === 'uadam' && adam.Handle === 'AdamdeMont' && adam.Bio === 'Site editor' && adam.ShowFavorites === 1, 'admin account, profile and sign-up method carried over');
ok(adam.CreatedAt === '2026-11-25 12:00:00.123' && adam.UpdatedAt === '2026-11-25 12:00:01.123', `times become UTC text with milliseconds (${adam.CreatedAt})`);
const bea = one("SELECT U.*, P.Handle FROM Users U JOIN Profiles P ON P.UserID = U.ID WHERE U.LegacyID = 'ubea'");
ok(bea.Email === null && bea.AuthProvider === 'Passkey' && bea.Role === 'Member', 'passkey-only member has no email and AuthProvider Passkey');
ok(one("SELECT Role, AuthProvider FROM Users WHERE LegacyID = 'ucal'").Role === 'Moderator' && one("SELECT AuthProvider FROM Users WHERE LegacyID = 'ucal'").AuthProvider === 'Microsoft', 'moderator role and Microsoft sign-up');
ok(one("SELECT Status FROM Users WHERE LegacyID = 'udot'").Status === 'Suspended', 'suspended member stays suspended');
ok(n("SELECT COUNT(*) AS n FROM Profiles WHERE Handle = 'adamdemont'") === 1, 'handles stay unique ignoring case');
const pk = one("SELECT * FROM UserPasskeys WHERE CredentialID = 'cred-adam'");
ok(pk.UserID === adam.ID && pk.PublicKey === 'pk1' && pk.SignCount === 5 && pk.Transports === 'internal,hybrid' && pk.IsBackedUp === 1 && pk.Nickname === 'iPhone', 'passkey copied');
const ss = one("SELECT * FROM Sessions WHERE SessionHash = 'hash-adam'");
ok(ss.UserID === adam.ID && ss.DeviceName === 'Safari on iPhone' && ss.ExpiresAt > ss.StartedAt, 'sessions copied, so nobody is signed out');
ok(n(`SELECT COUNT(*) AS n FROM ListItems I JOIN Lists L ON L.ID = I.ListID WHERE L.UserID = ${adam.ID} AND L.ListKey = 'watched' AND I.EntityKey = 'episodes/1959/walking-distance' AND I.AddedOn = '2026-11-26' AND I.EntityType = 'episodes'`) === 1, 'list item kept its list, record and date');
const s2 = one("SELECT * FROM Feedback WHERE LegacyID = 's2'");
ok(s2.FeedbackType === 'Correction' && s2.Status === 'Done' && s2.WantsCredit === 0 && s2.ReviewedByUserID === adam.ID && s2.ReviewNote === 'Fixed', 'suggestion mapped to Feedback');
ok(one("SELECT UserID FROM Feedback WHERE LegacyID = 's3'").UserID === null, "deleted member's suggestion kept without an author");
const up1 = one("SELECT * FROM Attachments WHERE LegacyID = 'up1'");
ok(up1.Kind === 'File' && up1.FileURL === 'uploads/ubea/up1' && up1.SizeBytes === 12345 && up1.Status === 'Approved' && up1.EntityKey === 'places/bradbury-building' && up1.EntityType === 'places', 'file upload copied with its R2 key');
ok(one("SELECT EntityKey, FileURL FROM Attachments WHERE LegacyID = 'up2'").EntityKey === null, 'contribution about no record has no EntityKey');
const tp2 = one("SELECT S.*, C.Slug FROM SocialPosts S JOIN Communities C ON C.ID = S.CommunityID WHERE S.LegacyID = 'tp2'");
ok(tp2.ProfileID === null && tp2.Status === 'Pending' && tp2.IsLocked === 1 && tp2.Slug === 'original-series' && tp2.EntityKey === 'episodes/1959/walking-distance', 'topic copied into its community');
const ps3 = one("SELECT * FROM Comments WHERE LegacyID = 'ps3'");
ok(ps3.Status === 'Deleted' && ps3.IsDeleted === 1 && ps3.UserID === null && ps3.EntityType === 'SocialPosts', 'deleted post kept as deleted');
ok(one("SELECT IsEdited FROM Comments WHERE LegacyID = 'ps2'").IsEdited === 1, 'edited post marked edited');
const r1 = one("SELECT * FROM ModerationReports WHERE LegacyID = 'r1'");
ok(r1.EntityType === 'Comments' && r1.EntityID === one("SELECT ID FROM Comments WHERE LegacyID = 'ps5'").ID && r1.Status === 'Action Taken' && r1.Reason === 'Spam', 'report points at the new post id');
const r2 = one("SELECT * FROM ModerationReports WHERE LegacyID = 'r2'");
ok(r2.EntityID === null && r2.LegacyTargetID === 'ugone' && r2.Reason === 'Harassment', 'report on a target that no longer exists is kept with its old id');
ok(one("SELECT Reason, Status FROM ModerationReports WHERE LegacyID = 'r3'").Reason === 'Off-topic', 'off-topic reason kept');
ok(one("SELECT Status FROM TakedownNotices WHERE LegacyID = 'd1'").Status === 'Open', 'copyright notice copied');
ok(n("SELECT COUNT(*) AS n FROM AuditEvents WHERE Summary = 'vote-alert:keep' AND EntityKey = 'people/rod-serling'") === 1, 'moderation log copied');
ok(one(`SELECT Reaction FROM Reactions WHERE UserID = ${bea.ID}`).Reaction === 'Down', 'votes become Up and Down reactions');
const va = one("SELECT * FROM VoteAlerts WHERE EntityKey = 'people/rod-serling'");
ok(va.Status === 'Kept' && va.TimesBelowZero === 2 && va.DecidedByUserID === adam.ID && va.Note === 'Fine', 'vote alert copied');
ok(n('SELECT COUNT(*) AS n FROM AuthChallenges') === 0 && n('SELECT COUNT(*) AS n FROM RateLimits') === 0, 'short-lived challenges and rate limits are not copied');
ok(before.users === n('SELECT COUNT(*) AS n FROM legacy_users') && before.sessions === n('SELECT COUNT(*) AS n FROM legacy_sessions') && before.votes === n('SELECT COUNT(*) AS n FROM votes'), 'old tables are left as they were (users and sessions renamed legacy_*)');
ok(n("SELECT COUNT(*) AS n FROM pragma_foreign_key_list('passkeys') WHERE \"table\" = 'legacy_users'") === 1, 'old tables still point at the renamed legacy_users');

// 3. The undo file (for the switch-over only) puts the old schema back exactly, with every old row.
db.exec(readFileSync(`${dir}/undo/0003_commons_accounts.sql`, 'utf8'));
ok(schemaOf().replace(/"(\w+)"/g, "$1") === oldSchema, 'undo-0003 restores the old tables, indexes and foreign keys (SQLite only adds quotes around renamed names)');
ok(before.users === n('SELECT COUNT(*) AS n FROM users') && before.sessions === n('SELECT COUNT(*) AS n FROM sessions') && db.prepare('PRAGMA foreign_key_check').all().length === 0, 'undo-0003 keeps every old row and leaves no broken foreign key');

// 4. The later migrations (0004 onward: old tables dropped, commons 1.12 upgrade, rebuilds) keep every row of the
// commons tables. A rebuild drops and recreates a table that others point at, so this also proves no ON DELETE
// CASCADE fired on the way.
db.exec(m3);
const later = files.filter((f) => f >= '0004');
const tables = () => db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '%\\_\\_%' ESCAPE '\\' AND name GLOB '[A-Z]*'").all().map((r) => r.name);
const counts = () => Object.fromEntries(tables().map((t) => [t, n(`SELECT COUNT(*) AS n FROM "${t}"`)]));
db.exec("INSERT INTO RateLimits (RateKey, WindowStart, Count) VALUES ('signin:ip:abc', 1765800000, 3)");
const mid = counts();
for (const f of later) db.exec(readFileSync(`${dir}/${f}`, 'utf8'));
const end = counts();
const renamed = { TakedownNotices: 'TakedownRequests' };
for (const [t, c] of Object.entries(mid)) {
  const now = end[renamed[t] ?? t];
  ok(now === c, `after ${later.join(', ')}: ${renamed[t] ?? t} keeps its ${c} rows (${now})`);
}
ok(one("SELECT Status, ClaimantName, ReceivedAt FROM TakedownRequests WHERE LegacyID = 'd1'").Status === 'Received', 'an open copyright notice becomes a Received takedown request');
ok(one("SELECT WindowStart FROM RateLimits WHERE LimitKey = 'signin:ip:abc'").WindowStart === '2025-12-15 12:00:00.000', 'rate-limit windows become UTC times');
ok(n("SELECT COUNT(*) AS n FROM pragma_table_info('AuthChallenges') WHERE name IN ('ChallengeHash', 'Purpose', 'UsedAt', 'Attempts', 'UserID', 'Email', 'Kind')") === 7, 'AuthChallenges has the commons columns and keeps Kind');
ok(n("SELECT COUNT(*) AS n FROM pragma_table_info('Users') WHERE name = 'Email' AND \"notnull\" = 0") === 1, 'Users.Email is optional');
ok(!tables().some((t) => /^[a-z]/.test(t)) && !db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND (name GLOB '[a-z]*' AND name NOT LIKE 'sqlite_%')").get(), 'the old lower-case tables are gone');
ok(db.prepare('PRAGMA foreign_key_check').all().length === 0, 'no broken foreign key after the later migrations');

console.log(fails ? `${fails} FAILED` : 'ALL PASS');
process.exit(fails ? 1 : 0);

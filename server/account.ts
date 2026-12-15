// The signed-in member's own account: profile, lists, devices, data export and deletion.
import { features } from './env';
import { HttpError, itemKey, oneOf, readJson, str, today } from './http';
import { rateLimit } from './guard';
import { type Ctx, endSession, publicUser, requireUser } from './session';
import { memberVoteKeys, recountForMember } from './votes';
import { entityType, feedbackStatusSql, feedbackTypeSql, ms, reportReasonSql, reportStatusSql, reportTargetSql, ts } from './db';

export const LISTS = ['favorite', 'later', 'watched', 'owned', 'wanted'] as const;
type ListName = (typeof LISTS)[number];
const MAX_ITEMS_PER_LIST = 5000;

export async function me(ctx: Ctx) {
  const f = features(ctx.env);
  const config = {
    features: { accounts: f.accounts, uploads: f.uploads, email: f.email, google: f.google, microsoft: f.microsoft },
    turnstileSiteKey: f.turnstile ? ctx.env.TURNSTILE_SITE_KEY : null,
  };
  if (!ctx.user) return { user: null, config };
  const u = ctx.user;
  const out: Record<string, unknown> = {
    user: { ...publicUser(u), email: u.email, emailVerified: !!u.email_verified, bio: u.bio, showFavorites: !!u.show_favorites, createdAt: u.created_at },
    config,
  };
  if (u.role !== 'member') {
    const db = ctx.env.DB!;
    const [s, up, p, t, r, d, v] = await db.batch([
      db.prepare("SELECT COUNT(*) AS n FROM Feedback WHERE Status = 'New'"),
      db.prepare("SELECT COUNT(*) AS n FROM Attachments WHERE Status = 'Pending'"),
      db.prepare("SELECT COUNT(*) AS n FROM Comments WHERE Status = 'Pending'"),
      db.prepare("SELECT COUNT(*) AS n FROM SocialPosts WHERE Status = 'Pending'"),
      db.prepare("SELECT COUNT(*) AS n FROM ModerationReports WHERE Status = 'Open'"),
      db.prepare("SELECT COUNT(*) AS n FROM TakedownRequests WHERE Status IN ('Received', 'Reviewing')"),
      db.prepare("SELECT COUNT(*) AS n FROM VoteAlerts WHERE Status = 'Open'"),
    ]);
    const n = (x: D1Result) => (x.results[0] as { n: number }).n;
    out.queue = { suggestions: n(s), uploads: n(up), posts: n(p) + n(t), reports: n(r), takedowns: n(d), votes: n(v) };
  }
  return out;
}

export async function updateProfile(ctx: Ctx) {
  const u = requireUser(ctx);
  const body = await readJson(ctx.req);
  const displayName = str(body, 'displayName', { max: 50, required: true, label: 'display name' });
  const bio = str(body, 'bio', { max: 500, label: 'about you' });
  const showFavorites = body.showFavorites === true ? 1 : 0;
  const db = ctx.env.DB!;
  await db.batch([
    db.prepare('UPDATE Profiles SET DisplayName = ?1, Bio = ?2, ShowFavorites = ?3, UpdatedAt = ?4 WHERE UserID = ?5').bind(displayName, bio || null, showFavorites, ts(), u.id),
    db.prepare('UPDATE Users SET DisplayName = ?1, UpdatedAt = ?2 WHERE ID = ?3').bind(displayName, ts(), u.id),
  ]);
  return { ok: true };
}

export async function security(ctx: Ctx) {
  const u = requireUser(ctx);
  const db = ctx.env.DB!;
  const [pk, ss, ids] = await db.batch([
    db.prepare(`SELECT ID AS id, COALESCE(Name, '') AS nickname, COALESCE(DeviceType, '') AS device_type, IsBackedUp AS backed_up, ${ms('CreatedAt')} AS created_at, ${ms('LastUsedAt')} AS last_used_at
      FROM UserPasskeys WHERE UserID = ?1 ORDER BY CreatedAt`).bind(u.id),
    db.prepare(`SELECT SessionHash AS id_hash, COALESCE(DeviceName, '') AS label, ${ms('StartedAt')} AS created_at, ${ms('LastSeenAt')} AS seen_at FROM Sessions WHERE UserID = ?1 AND ExpiresAt > ?2 ORDER BY LastSeenAt DESC`).bind(u.id, ts()),
    db.prepare(`SELECT Provider AS provider, ${ms('CreatedAt')} AS created_at FROM UserIdentities WHERE UserID = ?1`).bind(u.id),
  ]);
  return {
    passkeys: pk.results,
    sessions: (ss.results as { id_hash: string; label: string; created_at: number; seen_at: number }[]).map((s) => ({ id: s.id_hash.slice(0, 12), label: s.label, createdAt: s.created_at, seenAt: s.seen_at, current: s.id_hash === ctx.sessionHash })),
    identities: ids.results,
  };
}

export async function endOtherSession(ctx: Ctx, idPrefix: string) {
  const u = requireUser(ctx);
  if (!/^[0-9a-f]{12}$/.test(idPrefix)) throw new HttpError(400, 'bad_value');
  await ctx.env.DB!.prepare('DELETE FROM Sessions WHERE UserID = ?1 AND substr(SessionHash, 1, 12) = ?2').bind(u.id, idPrefix).run();
  return { ok: true };
}

export async function signOut(ctx: Ctx) {
  await endSession(ctx);
  return { ok: true };
}

export async function signOutEverywhere(ctx: Ctx) {
  const u = requireUser(ctx);
  await ctx.env.DB!.prepare('DELETE FROM Sessions WHERE UserID = ?1').bind(u.id).run();
  await endSession(ctx);
  return { ok: true };
}

export async function removeEmail(ctx: Ctx) {
  const u = requireUser(ctx);
  const pk = await ctx.env.DB!.prepare('SELECT COUNT(*) AS n FROM UserPasskeys WHERE UserID = ?1').bind(u.id).first<{ n: number }>();
  const ids = await ctx.env.DB!.prepare('SELECT COUNT(*) AS n FROM UserIdentities WHERE UserID = ?1').bind(u.id).first<{ n: number }>();
  if (!pk?.n && !ids?.n) throw new HttpError(400, 'last_sign_in', 'Your email is your only way to sign in. Add a passkey first.');
  await ctx.env.DB!.prepare('UPDATE Users SET Email = NULL, IsEmailVerified = 0, UpdatedAt = ?1 WHERE ID = ?2').bind(ts(), u.id).run();
  return { ok: true };
}

export async function unlinkIdentity(ctx: Ctx, provider: string) {
  const u = requireUser(ctx);
  const pk = await ctx.env.DB!.prepare('SELECT COUNT(*) AS n FROM UserPasskeys WHERE UserID = ?1').bind(u.id).first<{ n: number }>();
  const others = await ctx.env.DB!.prepare('SELECT COUNT(*) AS n FROM UserIdentities WHERE UserID = ?1 AND Provider <> ?2').bind(u.id, provider).first<{ n: number }>();
  if (!pk?.n && !others?.n && !(u.email && u.email_verified)) throw new HttpError(400, 'last_sign_in', 'This is your only way to sign in. Add a passkey or an email address first.');
  await ctx.env.DB!.prepare('DELETE FROM UserIdentities WHERE UserID = ?1 AND Provider = ?2').bind(u.id, provider).run();
  return { ok: true };
}

// ---------- Lists ----------
// Each member has five commons Lists (ListKey favorite, later, watched, owned, wanted), made the first time they're needed.

const LIST_ROWS: Record<ListName, [name: string, type: string]> = {
  favorite: ['Favorites', 'Favorites'], later: ['Watch, read or hear later', 'Watchlist'], watched: ['Watched, read or heard', 'Checklist'],
  owned: ['Owned', 'Other'], wanted: ['Wanted', 'Wishlist'],
};
function ensureLists(db: D1Database, userId: number) {
  return LISTS.map((k) => db.prepare("INSERT OR IGNORE INTO Lists (UserID, ListKey, Name, ListType, Visibility) VALUES (?1, ?2, ?3, ?4, 'Private')").bind(userId, k, ...LIST_ROWS[k]));
}
const addItem = (db: D1Database, userId: number, list: ListName, key: string, date: string) =>
  db.prepare('INSERT OR IGNORE INTO ListItems (ListID, EntityType, EntityKey, AddedOn) SELECT ID, ?3, ?4, ?5 FROM Lists WHERE UserID = ?1 AND ListKey = ?2').bind(userId, list, entityType(key), key, date);
const ITEMS_OF = 'ListItems I JOIN Lists L ON L.ID = I.ListID';

export async function getLists(ctx: Ctx) {
  const u = requireUser(ctx);
  const rows = await ctx.env.DB!.prepare(`SELECT L.ListKey AS list, I.EntityKey AS item_key, I.AddedOn AS added_on FROM ${ITEMS_OF} WHERE L.UserID = ?1 AND I.EntityKey IS NOT NULL`).bind(u.id).all<{ list: ListName; item_key: string; added_on: string }>();
  const out: Record<ListName, Record<string, string>> = { favorite: {}, later: {}, watched: {}, owned: {}, wanted: {} };
  for (const r of rows.results) if (out[r.list]) out[r.list][r.item_key] = r.added_on;
  return out;
}

export async function setListItem(ctx: Ctx) {
  const u = requireUser(ctx);
  const body = await readJson(ctx.req);
  const list = oneOf(body.list, LISTS, 'list');
  const key = itemKey(body.key, true);
  await rateLimit(ctx.env, `list:${u.id}`, 600, 3600);
  const db = ctx.env.DB!;
  if (body.on === true) {
    const n = await db.prepare(`SELECT COUNT(*) AS n FROM ${ITEMS_OF} WHERE L.UserID = ?1 AND L.ListKey = ?2`).bind(u.id, list).first<{ n: number }>();
    if ((n?.n ?? 0) >= MAX_ITEMS_PER_LIST) throw new HttpError(400, 'list_full', `Lists can hold up to ${MAX_ITEMS_PER_LIST} items.`);
    await db.batch([...ensureLists(db, u.id), addItem(db, u.id, list, key, today())]);
  } else {
    await db.prepare('DELETE FROM ListItems WHERE EntityKey = ?3 AND ListID = (SELECT ID FROM Lists WHERE UserID = ?1 AND ListKey = ?2)').bind(u.id, list, key).run();
  }
  return { ok: true };
}

/** Bring the browser-only checklist into the account. Items already in the account are kept. */
export async function mergeLists(ctx: Ctx) {
  const u = requireUser(ctx);
  const body = await readJson(ctx.req, 1024 * 1024);
  await rateLimit(ctx.env, `merge:${u.id}`, 20, 3600);
  const db = ctx.env.DB!;
  await db.batch(ensureLists(db, u.id));
  const stmts: D1PreparedStatement[] = [];
  for (const list of LISTS) {
    const items = body[list];
    if (!items || typeof items !== 'object') continue;
    let count = 0;
    for (const [key, date] of Object.entries(items as Record<string, unknown>)) {
      if (++count > MAX_ITEMS_PER_LIST) break;
      let k: string;
      try { k = itemKey(key, true); } catch { continue; }
      const d = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today();
      stmts.push(addItem(db, u.id, list, k, d));
    }
  }
  for (let i = 0; i < stmts.length; i += 100) await db.batch(stmts.slice(i, i + 100));
  return { ok: true, merged: stmts.length, lists: await getLists(ctx) };
}

// ---------- Your data ----------

export async function exportData(ctx: Ctx) {
  const u = requireUser(ctx);
  const db = ctx.env.DB!;
  const q = (sql: string) => db.prepare(sql).bind(u.id);
  const [pk, ss, ids, li, sg, up, tp, ps, rp, vt] = await db.batch([
    q(`SELECT Name AS nickname, AAGUID AS aaguid, DeviceType AS device_type, IsBackedUp AS backed_up, ${ms('CreatedAt')} AS created_at, ${ms('LastUsedAt')} AS last_used_at FROM UserPasskeys WHERE UserID = ?1`),
    q(`SELECT DeviceName AS label, ${ms('StartedAt')} AS created_at, ${ms('LastSeenAt')} AS seen_at, ${ms('ExpiresAt')} AS expires_at FROM Sessions WHERE UserID = ?1`),
    q(`SELECT Provider AS provider, Email AS email, ${ms('CreatedAt')} AS created_at, ${ms('LastUsedAt')} AS last_used_at FROM UserIdentities WHERE UserID = ?1`),
    q(`SELECT L.ListKey AS list, I.EntityKey AS item_key, I.AddedOn AS added_on FROM ${ITEMS_OF} WHERE L.UserID = ?1`),
    q(`SELECT ID AS id, ${feedbackTypeSql('FeedbackType')} AS kind, PageURL AS page_url, Title AS title, Message AS body, Sources AS sources, WantsCredit AS credit, ${feedbackStatusSql('Status')} AS status, ReviewNote AS review_note, ${ms('CreatedAt')} AS created_at FROM Feedback WHERE UserID = ?1`),
    q(`SELECT ID AS id, lower(Kind) AS kind, Title AS title, Description AS description, EntityKey AS item_key, Rights AS rights, License AS license, Body AS body, LinkURL AS link_url, FileName AS filename, MediaType AS media_type, SizeBytes AS size, lower(Status) AS status, ReviewNote AS review_note, ${ms('CreatedAt')} AS created_at FROM Attachments WHERE UserID = ?1`),
    q(`SELECT S.ID AS id, C.Slug AS category_id, S.Title AS title, S.EntityKey AS item_key, lower(S.Status) AS status, ${ms('S.CreatedAt')} AS created_at FROM SocialPosts S JOIN Communities C ON C.ID = S.CommunityID JOIN Profiles P ON P.ID = S.ProfileID WHERE P.UserID = ?1`),
    q(`SELECT ID AS id, EntityID AS topic_id, Body AS body, lower(Status) AS status, ${ms('CreatedAt')} AS created_at, ${ms('EditedAt')} AS edited_at FROM Comments WHERE UserID = ?1`),
    q(`SELECT ${reportTargetSql('R.EntityType')} AS target_type, COALESCE(R.EntityID, R.LegacyTargetID) AS target_id, ${reportReasonSql('R.Reason')} AS reason, R.Details AS note, ${reportStatusSql('R.Status')} AS status, ${ms('R.CreatedAt')} AS created_at FROM ModerationReports R JOIN Profiles P ON P.ID = R.ReporterProfileID WHERE P.UserID = ?1`),
    q(`SELECT EntityKey AS item_key, CASE Reaction WHEN 'Up' THEN 1 ELSE -1 END AS value, ${ms('CreatedAt')} AS created_at, ${ms('UpdatedAt')} AS updated_at FROM Reactions WHERE UserID = ?1`),
  ]);
  const data = {
    site: 'intothetwilightzone.com',
    exported: new Date().toISOString(),
    account: { handle: u.handle, displayName: u.display_name, email: u.email, emailVerified: !!u.email_verified, bio: u.bio, role: u.role, showFavorites: !!u.show_favorites, createdAt: new Date(u.created_at).toISOString() },
    passkeys: pk.results, sessions: ss.results, linkedSignIns: ids.results, lists: li.results,
    suggestions: sg.results, uploads: up.results, topics: tp.results, posts: ps.results, reports: rp.results,
    votes: (vt.results as { item_key: string; value: number; created_at: number; updated_at: number }[]).map((v) => ({ item: v.item_key, vote: v.value === 1 ? 'up' : 'down', createdAt: v.created_at, updatedAt: v.updated_at })),
    note: 'Uploaded files themselves are not included; open each one from your account page to download it.',
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="intothetwilightzone-${u.handle}-${today()}.json"`, 'Cache-Control': 'no-store' },
  });
}

/** Delete the account. Lists, devices and uploads go; forum posts are deleted too, or kept as "deleted member" if asked. */
export async function deleteAccount(ctx: Ctx) {
  const u = requireUser(ctx);
  const body = await readJson(ctx.req);
  if (typeof body.confirm !== 'string' || body.confirm.trim().toLowerCase() !== u.handle.toLowerCase()) throw new HttpError(400, 'confirm', 'Type your username to confirm.', { field: 'confirm' });
  const keepPosts = body.keepPosts === true;
  const db = ctx.env.DB!;
  const voted = await memberVoteKeys(ctx.env, u.id);
  const files = await db.prepare("SELECT FileURL AS r2_key FROM Attachments WHERE UserID = ?1 AND FileURL IS NOT NULL AND FileURL != ''").bind(u.id).all<{ r2_key: string }>();
  if (ctx.env.UPLOADS && files.results.length) await ctx.env.UPLOADS.delete(files.results.map((f) => f.r2_key));
  const stmts = [
    db.prepare('DELETE FROM Attachments WHERE UserID = ?1').bind(u.id),
    keepPosts ? db.prepare('UPDATE Comments SET UserID = NULL WHERE UserID = ?1').bind(u.id) : db.prepare("UPDATE Comments SET Status = 'Deleted', IsDeleted = 1, Body = '', UserID = NULL WHERE UserID = ?1").bind(u.id),
    // Deleting the user cascades to Profiles, UserPasskeys, UserIdentities, Sessions, Lists (and their items) and
    // Reactions; topics, suggestions and reports are kept without an author (ON DELETE SET NULL).
    db.prepare('DELETE FROM Users WHERE ID = ?1').bind(u.id),
  ];
  await db.batch(stmts);
  // Their votes went with the account (ON DELETE CASCADE): recount those records.
  await recountForMember(ctx, voted);
  await endSession(ctx);
  return { ok: true };
}

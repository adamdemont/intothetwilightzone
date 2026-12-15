// Forums: categories, topics and posts, with reporting. Posts are plain text (no HTML), rendered safely by the page.
import { HttpError, itemKey, oneOf, readJson, str } from './http';
import { rateLimit, verifyTurnstile } from './guard';
import { type Ctx, requireUser } from './session';
import { REPORT_REASON, REPORT_TARGET, byId, idParam, ms, ts } from './db';

const PAGE = 30;
// Topics are commons SocialPosts in a Community (forum section); their posts are Comments on them.
const AUTHOR = "M.Handle AS handle, COALESCE(M.DisplayName, M.Handle) AS display_name, lower(MU.Role) AS role";
/** Author of a topic (SocialPosts S). */
const TOPIC_AUTHOR = 'LEFT JOIN Profiles M ON M.ID = S.ProfileID LEFT JOIN Users MU ON MU.ID = M.UserID';
/** Author of a post (Comments C). */
const POST_AUTHOR = 'LEFT JOIN Users MU ON MU.ID = C.UserID LEFT JOIN Profiles M ON M.UserID = MU.ID';
const ON_TOPIC = "C.EntityType = 'SocialPosts' AND C.EntityID";

export async function categories(ctx: Ctx) {
  const rows = await ctx.env.DB!.prepare(`
    SELECT G.Slug AS id, G.Name AS title, COALESCE(G.Description, '') AS description,
      (SELECT COUNT(*) FROM SocialPosts S WHERE S.CommunityID = G.ID AND S.Status = 'Visible') AS topics,
      (SELECT COALESCE(SUM(S.PostCount), 0) FROM SocialPosts S WHERE S.CommunityID = G.ID AND S.Status = 'Visible') AS posts,
      (SELECT ${ms('MAX(S.LastPostAt)')} FROM SocialPosts S WHERE S.CommunityID = G.ID AND S.Status = 'Visible') AS last_post_at
    FROM Communities G ORDER BY G.SortOrder, G.Name`).all();
  return { categories: rows.results };
}

const TOPIC_COLS = `S.ID AS id, G.Slug AS category_id, S.Title AS title, COALESCE(S.EntityKey, '') AS item_key, S.IsLocked AS locked, S.IsPinned AS pinned, S.PostCount AS post_count,
  ${ms('S.CreatedAt')} AS created_at, ${ms('S.LastPostAt')} AS last_post_at`;

export async function listTopics(ctx: Ctx) {
  const url = new URL(ctx.req.url);
  const cat = url.searchParams.get('category');
  const item = itemKey(url.searchParams.get('item'));
  const before = Number(url.searchParams.get('before') ?? '0') || Number.MAX_SAFE_INTEGER;
  const where = ["S.Status = 'Visible'", 'S.LastPostAt < ?1'];
  const binds: unknown[] = [ts(before)];
  if (cat) { binds.push(cat); where.push(`G.Slug = ?${binds.length}`); if (before !== Number.MAX_SAFE_INTEGER) where.push('S.IsPinned = 0'); }
  if (item) { binds.push(item); where.push(`S.EntityKey = ?${binds.length}`); }
  const order = cat ? 'S.IsPinned DESC, S.LastPostAt DESC' : 'S.LastPostAt DESC';
  const rows = await ctx.env.DB!.prepare(`SELECT ${TOPIC_COLS}, ${AUTHOR}
    FROM SocialPosts S JOIN Communities G ON G.ID = S.CommunityID ${TOPIC_AUTHOR} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ${PAGE}`).bind(...binds).all();
  const category = cat ? await ctx.env.DB!.prepare("SELECT Slug AS id, Name AS title, COALESCE(Description, '') AS description FROM Communities WHERE Slug = ?1").bind(cat).first() : null;
  if (cat && !category) throw new HttpError(404, 'not_found', 'That forum was not found.');
  return { category, topics: rows.results, more: rows.results.length === PAGE };
}

export async function getTopic(ctx: Ctx, id: string) {
  const db = ctx.env.DB!;
  const isMod = !!ctx.user && ctx.user.role !== 'member';
  const topic = await db.prepare(`SELECT ${TOPIC_COLS}, lower(S.Status) AS status, G.Name AS category_title, M.UserID AS user_id, ${AUTHOR}
    FROM SocialPosts S JOIN Communities G ON G.ID = S.CommunityID ${TOPIC_AUTHOR} WHERE ${byId('S')}`).bind(id).first<Record<string, unknown>>();
  if (!topic || (topic.status !== 'visible' && !isMod && topic.user_id !== ctx.user?.id)) throw new HttpError(404, 'not_found', 'That topic was not found.');
  const url = new URL(ctx.req.url);
  const after = Number(url.searchParams.get('after') ?? '0');
  // Everyone sees visible posts; you also see your own held posts; moderators see everything but deleted.
  const posts = await db.prepare(`SELECT C.ID AS id, C.Body AS body, lower(C.Status) AS status, ${ms('C.CreatedAt')} AS created_at, ${ms('C.EditedAt')} AS edited_at, C.UserID = ?2 AS mine, ${AUTHOR}
    FROM Comments C ${POST_AUTHOR}
    WHERE ${ON_TOPIC} = ?1 AND C.CreatedAt > ?3 AND (C.Status = 'Visible' OR C.Status = 'Deleted' OR (C.Status = 'Pending' AND C.UserID = ?2) OR ?4)
    ORDER BY C.CreatedAt LIMIT 200`).bind(topic.id, ctx.user?.id ?? 0, ts(after), isMod ? 1 : 0).all<Record<string, unknown>>();
  const { user_id, ...t } = topic;
  return {
    topic: { ...t, mine: !!ctx.user && user_id === ctx.user.id },
    posts: posts.results.map((p) => (p.status === 'deleted' ? { ...p, body: '', handle: null, display_name: null } : p)),
  };
}

async function shouldHold(ctx: Ctx, userId: number) {
  const mode = ctx.env.FORUM_PREMODERATE ?? 'new';
  if (ctx.user!.role !== 'member' || mode === 'none') return false;
  if (mode === 'all') return true;
  const n = await ctx.env.DB!.prepare("SELECT COUNT(*) AS n FROM Comments WHERE UserID = ?1 AND Status = 'Visible'").bind(userId).first<{ n: number }>();
  return (n?.n ?? 0) < 2;
}

export async function createTopic(ctx: Ctx) {
  const u = requireUser(ctx);
  const body = await readJson(ctx.req);
  await rateLimit(ctx.env, `topic:${u.id}`, 5, 86400);
  await verifyTurnstile(ctx.env, ctx.req, body.turnstile);
  const cat = typeof body.category === 'string' ? body.category : '';
  const community = await ctx.env.DB!.prepare('SELECT ID FROM Communities WHERE Slug = ?1').bind(cat).first<{ ID: number }>();
  if (!community) throw new HttpError(400, 'bad_value', 'Please choose a forum.', { field: 'category' });
  const title = str(body, 'title', { max: 120, min: 4, required: true, label: 'a title' });
  const text = str(body, 'body', { max: 10000, min: 2, required: true, label: 'your post' });
  const key = itemKey(body.itemKey);
  const hold = await shouldHold(ctx, u.id);
  const t = ts(), status = hold ? 'Pending' : 'Visible';
  const db = ctx.env.DB!;
  // One transaction: the topic, then its first post. Inside it, this member's newest topic is the one just made.
  const [made] = await db.batch([
    db.prepare('INSERT INTO SocialPosts (ProfileID, CommunityID, Title, EntityKey, Status, PostCount, PostedAt, LastPostAt, CreatedAt, UpdatedAt) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7, ?7, ?7) RETURNING ID')
      .bind(u.profile_id, community.ID, title, key || null, status, hold ? 0 : 1, t),
    db.prepare("INSERT INTO Comments (UserID, EntityType, EntityID, Body, Status, CreatedAt, UpdatedAt) SELECT ?1, 'SocialPosts', MAX(ID), ?2, ?3, ?4, ?4 FROM SocialPosts WHERE ProfileID = ?5")
      .bind(u.id, text, status, t, u.profile_id),
  ]);
  return { ok: true, id: (made.results[0] as { ID: number }).ID, held: hold };
}

export async function createPost(ctx: Ctx, topicId: string) {
  const u = requireUser(ctx);
  const body = await readJson(ctx.req);
  await rateLimit(ctx.env, `post:${u.id}`, 30, 3600);
  const topic = await ctx.env.DB!.prepare(`SELECT S.ID AS id, lower(S.Status) AS status, S.IsLocked AS locked FROM SocialPosts S WHERE ${byId('S')}`).bind(topicId).first<{ id: number; status: string; locked: number }>();
  if (!topic || topic.status === 'hidden') throw new HttpError(404, 'not_found', 'That topic was not found.');
  if (topic.locked && u.role === 'member') throw new HttpError(403, 'locked', 'This topic is closed to new replies.');
  const text = str(body, 'body', { max: 10000, min: 2, required: true, label: 'your reply' });
  const hold = topic.status === 'pending' || (await shouldHold(ctx, u.id));
  const t = ts();
  const db = ctx.env.DB!;
  const stmts = [db.prepare("INSERT INTO Comments (UserID, EntityType, EntityID, Body, Status, CreatedAt, UpdatedAt) VALUES (?1, 'SocialPosts', ?2, ?3, ?4, ?5, ?5) RETURNING ID")
    .bind(u.id, topic.id, text, hold ? 'Pending' : 'Visible', t)];
  if (!hold) stmts.push(db.prepare('UPDATE SocialPosts SET PostCount = PostCount + 1, LastPostAt = ?1 WHERE ID = ?2').bind(t, topic.id));
  const [made] = await db.batch(stmts);
  return { ok: true, id: (made.results[0] as { ID: number }).ID, held: hold };
}

export async function editPost(ctx: Ctx, postId: string) {
  const u = requireUser(ctx);
  const body = await readJson(ctx.req);
  const text = str(body, 'body', { max: 10000, min: 2, required: true, label: 'your post' });
  const r = await ctx.env.DB!.prepare(`UPDATE Comments AS C SET Body = ?1, EditedAt = ?2, IsEdited = 1 WHERE ${byId('C', 3)} AND C.UserID = ?4 AND C.Status IN ('Visible', 'Pending')`).bind(text, ts(), postId, u.id).run();
  if (!r.meta.changes) throw new HttpError(404, 'not_found', 'You can only edit your own posts.');
  return { ok: true };
}

export async function deletePost(ctx: Ctx, postId: string) {
  const u = requireUser(ctx);
  const post = await ctx.env.DB!.prepare(`SELECT C.ID AS id, C.EntityID AS topic_id, lower(C.Status) AS status FROM Comments C WHERE ${byId('C')} AND C.UserID = ?2`).bind(postId, u.id).first<{ id: number; topic_id: number; status: string }>();
  if (!post) throw new HttpError(404, 'not_found', 'You can only delete your own posts.');
  const stmts = [ctx.env.DB!.prepare("UPDATE Comments SET Status = 'Deleted', IsDeleted = 1, Body = '' WHERE ID = ?1").bind(post.id)];
  if (post.status === 'visible') stmts.push(ctx.env.DB!.prepare('UPDATE SocialPosts SET PostCount = MAX(PostCount - 1, 0) WHERE ID = ?1').bind(post.topic_id));
  await ctx.env.DB!.batch(stmts);
  return { ok: true };
}

export async function report(ctx: Ctx) {
  const u = requireUser(ctx);
  const body = await readJson(ctx.req);
  await rateLimit(ctx.env, `report:${u.id}`, 20, 86400);
  const targetType = oneOf(body.targetType, ['post', 'topic', 'upload', 'user'] as const, 'what you are reporting');
  const reason = oneOf(body.reason, ['spam', 'abuse', 'copyright', 'privacy', 'off-topic', 'other'] as const, 'reason');
  const note = str(body, 'note', { max: 1000, label: 'the note' });
  const targetId = idParam(body.targetId);
  if (!targetId) throw new HttpError(400, 'bad_value');
  const table = REPORT_TARGET[targetType];
  const target = await ctx.env.DB!.prepare(`SELECT X.ID FROM ${table} X WHERE ${byId('X')}`).bind(targetId).first<{ ID: number }>();
  if (!target) throw new HttpError(404, 'not_found');
  const t = ts();
  await ctx.env.DB!.prepare("INSERT INTO ModerationReports (ReporterProfileID, EntityType, EntityID, Reason, Details, Status, CreatedAt, UpdatedAt) VALUES (?1, ?2, ?3, ?4, ?5, 'Open', ?6, ?6)")
    .bind(u.profile_id, table, target.ID, REPORT_REASON[reason], note || null, t).run();
  return { ok: true };
}

export async function profile(ctx: Ctx, handle: string) {
  const db = ctx.env.DB!;
  const m = await db.prepare(`SELECT U.ID AS id, P.Handle AS handle, COALESCE(P.DisplayName, P.Handle) AS display_name, COALESCE(P.Bio, '') AS bio, lower(U.Role) AS role,
    ${ms('U.CreatedAt')} AS created_at, P.ShowFavorites AS show_favorites FROM Profiles P JOIN Users U ON U.ID = P.UserID WHERE P.Handle = ?1 AND U.Status = 'Active'`)
    .bind(handle).first<{ id: number; show_favorites: number } & Record<string, unknown>>();
  if (!m) throw new HttpError(404, 'not_found', 'There is no member with that username.');
  const [posts, uploads, favs, count] = await db.batch([
    db.prepare(`SELECT C.ID AS id, ${ms('C.CreatedAt')} AS created_at, substr(C.Body, 1, 240) AS excerpt, S.ID AS topic_id, S.Title AS title
      FROM Comments C JOIN SocialPosts S ON ${ON_TOPIC} = S.ID WHERE C.UserID = ?1 AND C.Status = 'Visible' AND S.Status = 'Visible' ORDER BY C.CreatedAt DESC LIMIT 10`).bind(m.id),
    db.prepare(`SELECT ID AS id, lower(Kind) AS kind, Title AS title, COALESCE(MediaType, '') AS media_type, ${ms('CreatedAt')} AS created_at FROM Attachments WHERE UserID = ?1 AND Status = 'Approved' ORDER BY CreatedAt DESC LIMIT 24`).bind(m.id),
    db.prepare("SELECT I.EntityKey AS item_key, I.AddedOn AS added_on FROM ListItems I JOIN Lists L ON L.ID = I.ListID WHERE L.UserID = ?1 AND L.ListKey = 'favorite' AND I.EntityKey IS NOT NULL AND ?2 ORDER BY I.AddedOn DESC LIMIT 100").bind(m.id, m.show_favorites),
    db.prepare("SELECT COUNT(*) AS n FROM Comments WHERE UserID = ?1 AND Status = 'Visible'").bind(m.id),
  ]);
  const { id, show_favorites, ...pub } = m;
  return { member: { ...pub, id, postCount: (count.results[0] as { n: number }).n }, posts: posts.results, uploads: uploads.results, favorites: show_favorites ? favs.results : null };
}

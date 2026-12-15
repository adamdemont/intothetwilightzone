// The moderation queue: suggestions, uploads, held forum posts, reports and copyright notices.
import { HttpError, oneOf, readJson, str } from './http';
import { ipKey, rateLimit, verifyTurnstile } from './guard';
import { checkEmail } from './auth';
import { type Ctx, requireAdmin, requireMod } from './session';
import { memberVoteKeys, recountForMember } from './votes';
import { FEEDBACK_STATUS, REPORT_STATUS, byId, cap, feedbackStatusSql, feedbackTypeSql, idParam, ms, reportReasonSql, reportStatusSql, reportTargetSql, ts } from './db';

const QUEUES = ['suggestions', 'uploads', 'posts', 'reports', 'takedowns'] as const;

export async function queue(ctx: Ctx) {
  requireMod(ctx);
  const url = new URL(ctx.req.url);
  const which = oneOf(url.searchParams.get('q') ?? 'suggestions', QUEUES, 'queue');
  const status = url.searchParams.get('status') === 'done' ? 'done' : 'open';
  const db = ctx.env.DB!;
  const by = 'M.Handle AS handle, COALESCE(M.DisplayName, M.Handle) AS display_name';
  const open = status === 'open';
  let sql: string;
  switch (which) {
    case 'suggestions':
      sql = `SELECT F.ID AS id, ${feedbackTypeSql('F.FeedbackType')} AS kind, COALESCE(F.PageURL, '') AS page_url, F.Title AS title, F.Message AS body, COALESCE(F.Sources, '') AS sources,
        F.WantsCredit AS credit, ${feedbackStatusSql('F.Status')} AS status, COALESCE(F.ReviewNote, '') AS review_note, ${ms('F.ReviewedAt')} AS reviewed_at, ${ms('F.CreatedAt')} AS created_at, ${by}
        FROM Feedback F LEFT JOIN Profiles M ON M.UserID = F.UserID WHERE F.Status ${open ? "= 'New'" : "!= 'New'"} ORDER BY F.CreatedAt ${open ? 'ASC' : 'DESC'} LIMIT 100`;
      break;
    case 'uploads':
      sql = `SELECT A.ID AS id, lower(A.Kind) AS kind, A.Title AS title, COALESCE(A.Description, '') AS description, COALESCE(A.EntityKey, '') AS item_key, A.Rights AS rights,
        COALESCE(A.License, '') AS license, COALESCE(A.Body, '') AS body, COALESCE(A.LinkURL, '') AS link_url, COALESCE(A.FileName, '') AS filename, COALESCE(A.MediaType, '') AS media_type,
        A.SizeBytes AS size, lower(A.Status) AS status, COALESCE(A.ReviewNote, '') AS review_note, ${ms('A.CreatedAt')} AS created_at, ${by}
        FROM Attachments A LEFT JOIN Profiles M ON M.UserID = A.UserID WHERE A.Status ${open ? "= 'Pending'" : "IN ('Approved', 'Rejected', 'Removed')"} ORDER BY A.CreatedAt ${open ? 'ASC' : 'DESC'} LIMIT 100`;
      break;
    case 'posts':
      sql = `SELECT C.ID AS id, C.Body AS body, lower(C.Status) AS status, ${ms('C.CreatedAt')} AS created_at, S.ID AS topic_id, S.Title AS topic_title, lower(S.Status) AS topic_status, ${by},
        (SELECT COUNT(*) FROM Comments X WHERE X.UserID = C.UserID AND X.Status = 'Visible') AS author_visible_posts
        FROM Comments C JOIN SocialPosts S ON C.EntityType = 'SocialPosts' AND S.ID = C.EntityID LEFT JOIN Profiles M ON M.UserID = C.UserID
        WHERE C.Status ${open ? "= 'Pending'" : "= 'Hidden'"} ORDER BY C.CreatedAt ${open ? 'ASC' : 'DESC'} LIMIT 100`;
      break;
    case 'reports':
      sql = `SELECT R.ID AS id, ${reportTargetSql('R.EntityType')} AS target_type, COALESCE(R.EntityID, R.LegacyTargetID) AS target_id, ${reportReasonSql('R.Reason')} AS reason,
        COALESCE(R.Details, '') AS note, ${reportStatusSql('R.Status')} AS status, ${ms('R.CreatedAt')} AS created_at, ${ms('R.ResolvedAt')} AS resolved_at, ${by},
        CASE R.EntityType
          WHEN 'Comments' THEN (SELECT substr(Body, 1, 600) FROM Comments WHERE ID = R.EntityID)
          WHEN 'SocialPosts' THEN (SELECT Title FROM SocialPosts WHERE ID = R.EntityID)
          WHEN 'Attachments' THEN (SELECT Title FROM Attachments WHERE ID = R.EntityID)
          WHEN 'Users' THEN (SELECT Handle FROM Profiles WHERE UserID = R.EntityID) END AS target_text,
        CASE R.EntityType WHEN 'Comments' THEN (SELECT EntityID FROM Comments WHERE ID = R.EntityID) WHEN 'SocialPosts' THEN R.EntityID END AS topic_id
        FROM ModerationReports R LEFT JOIN Profiles M ON M.ID = R.ReporterProfileID WHERE R.Status ${open ? "= 'Open'" : "!= 'Open'"} ORDER BY R.CreatedAt ${open ? 'ASC' : 'DESC'} LIMIT 100`;
      break;
    case 'takedowns':
      // commons TakedownRequests; the page keeps its words: open (Received, Reviewing), actioned (Removed), dismissed.
      sql = `SELECT ID AS id, ClaimantName AS name, COALESCE(ClaimantOrganization, '') AS organization, COALESCE(ClaimantEmail, '') AS email, WorkDescription AS work, InfringingURLs AS urls,
        IsGoodFaithStatement AS statement_good_faith, IsAccuracyStatement AS statement_accurate, COALESCE(Signature, '') AS signature,
        CASE Status WHEN 'Removed' THEN 'actioned' WHEN 'Rejected' THEN 'dismissed' WHEN 'Received' THEN 'open' WHEN 'Reviewing' THEN 'open' ELSE lower(Status) END AS status, COALESCE(ResponseNotes, '') AS note,
        ${ms('ReceivedAt')} AS created_at, ${ms('ResolvedAt')} AS resolved_at
        FROM TakedownRequests WHERE Status ${open ? "IN ('Received', 'Reviewing')" : "NOT IN ('Received', 'Reviewing')"} ORDER BY ReceivedAt ${open ? 'ASC' : 'DESC'} LIMIT 100`;
      break;
  }
  const rows = await db.prepare(sql).all();
  return { queue: which, status, items: rows.results };
}

/** A line in the moderation log (commons AuditEvents; the moderator's own action is the Summary). */
export async function audit(ctx: Ctx, action: string, type: string, id: number | string, note = '') {
  const t = ts();
  await ctx.env.DB!.prepare("INSERT INTO AuditEvents (UserID, Action, EntityType, EntityID, EntityKey, Summary, Note, OccurredAt, CreatedAt, UpdatedAt) VALUES (?1, 'Update', ?2, ?3, ?4, ?5, ?6, ?7, ?7, ?7)")
    .bind(ctx.user!.id, type, typeof id === 'number' ? id : null, typeof id === 'number' ? null : id, action, note || null, t).run();
}

const ACT_TABLE = { suggestion: 'Feedback', upload: 'Attachments', post: 'Comments', topic: 'SocialPosts', report: 'ModerationReports', takedown: 'TakedownRequests', user: 'Users' } as const;

/** One action on one queue item. */
export async function act(ctx: Ctx) {
  const mod = requireMod(ctx);
  const body = await readJson(ctx.req);
  const type = oneOf(body.type, ['suggestion', 'upload', 'post', 'topic', 'report', 'takedown', 'user'] as const, 'type');
  const ref = idParam(body.id);
  if (!ref) throw new HttpError(400, 'bad_value');
  const action = typeof body.action === 'string' ? body.action : '';
  const note = str(body, 'note', { max: 1000, label: 'the note' });
  const db = ctx.env.DB!;
  const t = ts();
  // The item's number (old text ids from before decision 0025 still work).
  const found = await db.prepare(`SELECT X.ID FROM ${ACT_TABLE[type]} X WHERE ${byId('X')}`).bind(ref).first<{ ID: number }>();
  if (!found) throw new HttpError(404, 'not_found', 'That item was not found or was already handled.');
  const id = found.ID;
  const done = async (r: D1Result | D1Result[]) => {
    const changes = Array.isArray(r) ? r.reduce((n, x) => n + (x.meta.changes ?? 0), 0) : r.meta.changes;
    if (!changes) throw new HttpError(404, 'not_found', 'That item was not found or was already handled.');
    await audit(ctx, `${type}:${action}`, type, id, note);
    return { ok: true };
  };
  switch (type) {
    case 'suggestion': {
      const status = oneOf(action, ['accepted', 'declined', 'pending'] as const, 'action');
      return done(await db.prepare('UPDATE Feedback SET Status = ?1, ReviewNote = ?2, ReviewedByUserID = ?3, ReviewedAt = ?4 WHERE ID = ?5').bind(FEEDBACK_STATUS[status], note || null, mod.id, t, id).run());
    }
    case 'upload': {
      const status = oneOf(action, ['approved', 'rejected', 'removed', 'pending'] as const, 'action');
      if (status === 'removed' || status === 'rejected') {
        // Files that will never be shown are deleted from storage straight away.
        const row = await db.prepare('SELECT FileURL AS r2_key FROM Attachments WHERE ID = ?1').bind(id).first<{ r2_key: string | null }>();
        if (row?.r2_key && ctx.env.UPLOADS) await ctx.env.UPLOADS.delete(row.r2_key);
        return done(await db.prepare('UPDATE Attachments SET Status = ?1, ReviewNote = ?2, ReviewedByUserID = ?3, ReviewedAt = ?4, FileURL = NULL, SizeBytes = 0 WHERE ID = ?5').bind(cap(status), note || null, mod.id, t, id).run());
      }
      return done(await db.prepare('UPDATE Attachments SET Status = ?1, ReviewNote = ?2, ReviewedByUserID = ?3, ReviewedAt = ?4 WHERE ID = ?5').bind(cap(status), note || null, mod.id, t, id).run());
    }
    case 'post': {
      const status = oneOf(action, ['visible', 'hidden'] as const, 'action');
      const post = await db.prepare('SELECT EntityID AS topic_id, lower(Status) AS status, CreatedAt AS created_at FROM Comments WHERE ID = ?1').bind(id).first<{ topic_id: number; status: string; created_at: string }>();
      if (!post) throw new HttpError(404, 'not_found');
      const stmts = [db.prepare('UPDATE Comments SET Status = ?1 WHERE ID = ?2').bind(cap(status), id)];
      if (status === 'visible' && post.status !== 'visible') {
        // Approving the first post of a held topic publishes the topic too.
        stmts.push(db.prepare("UPDATE SocialPosts SET Status = 'Visible' WHERE ID = ?1 AND Status = 'Pending'").bind(post.topic_id));
        stmts.push(db.prepare('UPDATE SocialPosts SET PostCount = PostCount + 1, LastPostAt = MAX(LastPostAt, ?1) WHERE ID = ?2').bind(post.created_at, post.topic_id));
      }
      if (status === 'hidden' && post.status === 'visible') stmts.push(db.prepare('UPDATE SocialPosts SET PostCount = MAX(PostCount - 1, 0) WHERE ID = ?1').bind(post.topic_id));
      return done(await db.batch(stmts));
    }
    case 'topic': {
      const a = oneOf(action, ['hide', 'show', 'lock', 'unlock', 'pin', 'unpin', 'move'] as const, 'action');
      const sql = {
        hide: "UPDATE SocialPosts SET Status = 'Hidden' WHERE ID = ?1",
        show: "UPDATE SocialPosts SET Status = 'Visible' WHERE ID = ?1",
        lock: 'UPDATE SocialPosts SET IsLocked = 1 WHERE ID = ?1',
        unlock: 'UPDATE SocialPosts SET IsLocked = 0 WHERE ID = ?1',
        pin: 'UPDATE SocialPosts SET IsPinned = 1 WHERE ID = ?1',
        unpin: 'UPDATE SocialPosts SET IsPinned = 0 WHERE ID = ?1',
        move: 'UPDATE SocialPosts SET CommunityID = (SELECT ID FROM Communities WHERE Slug = ?2) WHERE ID = ?1 AND EXISTS (SELECT 1 FROM Communities WHERE Slug = ?2)',
      }[a];
      return done(await db.prepare(sql).bind(id, ...(a === 'move' ? [String(body.category ?? '')] : [])).run());
    }
    case 'report': {
      const status = oneOf(action, ['actioned', 'dismissed'] as const, 'action');
      return done(await db.prepare('UPDATE ModerationReports SET Status = ?1, ReviewedByUserID = ?2, ResolvedAt = ?3 WHERE ID = ?4').bind(REPORT_STATUS[status], mod.id, t, id).run());
    }
    case 'takedown': {
      requireAdmin(ctx);
      const status = oneOf(action, ['actioned', 'dismissed', 'open'] as const, 'action');
      const TAKEDOWN_STATUS = { actioned: 'Removed', dismissed: 'Rejected', open: 'Received' } as const;
      return done(await db.prepare('UPDATE TakedownRequests SET Status = ?1, ResponseNotes = ?2, ResolvedAt = ?3, HandledByUserID = ?5 WHERE ID = ?4').bind(TAKEDOWN_STATUS[status], note || null, status === 'open' ? null : t, id, mod.id).run());
    }
    case 'user': {
      const a = oneOf(action, ['suspend', 'unsuspend', 'make-moderator', 'make-member'] as const, 'action');
      const target = await db.prepare('SELECT lower(Role) AS role FROM Users WHERE ID = ?1').bind(id).first<{ role: string }>();
      if (!target) throw new HttpError(404, 'not_found');
      if (id === mod.id) throw new HttpError(400, 'self', 'You cannot do that to your own account.');
      if (target.role === 'admin') throw new HttpError(403, 'forbidden', 'Admins cannot be changed here.');
      if (a.startsWith('make-')) requireAdmin(ctx);
      if (a === 'suspend' || a === 'unsuspend') {
        // Only active members' votes count, so suspending (or reinstating) someone recounts what they voted on.
        const out = await done(a === 'suspend'
          ? await db.batch([
            db.prepare("UPDATE Users SET Status = 'Suspended' WHERE ID = ?1").bind(id),
            db.prepare('DELETE FROM Sessions WHERE UserID = ?1').bind(id),
          ])
          : await db.prepare("UPDATE Users SET Status = 'Active' WHERE ID = ?1").bind(id).run());
        await recountForMember(ctx, await memberVoteKeys(ctx.env, id));
        return out;
      }
      const sql = { 'make-moderator': "UPDATE Users SET Role = 'Moderator' WHERE ID = ?1", 'make-member': "UPDATE Users SET Role = 'Member' WHERE ID = ?1" }[a];
      return done(await db.prepare(sql).bind(id).run());
    }
  }
}

export async function findMember(ctx: Ctx) {
  requireMod(ctx);
  const q = new URL(ctx.req.url).searchParams.get('handle') ?? '';
  const rows = await ctx.env.DB!.prepare(`SELECT U.ID AS id, P.Handle AS handle, COALESCE(P.DisplayName, P.Handle) AS display_name, lower(U.Role) AS role, lower(U.Status) AS status, ${ms('U.CreatedAt')} AS created_at,
    (SELECT COUNT(*) FROM Comments WHERE UserID = U.ID) AS posts FROM Users U JOIN Profiles P ON P.UserID = U.ID WHERE P.Handle LIKE ?1 ESCAPE '\\' ORDER BY P.Handle LIMIT 20`)
    .bind(q.replace(/[%_\\]/g, (c) => `\\${c}`) + '%').all();
  return { members: rows.results };
}

export async function auditLog(ctx: Ctx) {
  requireMod(ctx);
  const rows = await ctx.env.DB!.prepare(`SELECT A.ID AS id, A.UserID AS actor_id, A.Summary AS action, A.EntityType AS target_type, COALESCE(A.EntityKey, A.EntityID) AS target_id, COALESCE(A.Note, '') AS note,
    ${ms('A.OccurredAt')} AS at, M.Handle AS handle FROM AuditEvents A LEFT JOIN Profiles M ON M.UserID = A.UserID ORDER BY A.OccurredAt DESC, A.ID DESC LIMIT 100`).all();
  return { log: rows.results };
}

/** Copyright notice from anyone (no account needed). */
export async function createTakedown(ctx: Ctx) {
  const body = await readJson(ctx.req);
  await rateLimit(ctx.env, `takedown-ip:${await ipKey(ctx.env, ctx.req)}`, 5, 86400);
  await verifyTurnstile(ctx.env, ctx.req, body.turnstile);
  const name = str(body, 'name', { max: 120, required: true, label: 'your name' });
  const organization = str(body, 'organization', { max: 200, label: 'organization' });
  const email = checkEmail(body.email);
  const work = str(body, 'work', { max: 4000, min: 10, required: true, label: 'the work' });
  const urls = str(body, 'urls', { max: 4000, required: true, label: 'the addresses on this site' });
  const signature = str(body, 'signature', { max: 120, required: true, label: 'your signature' });
  if (body.goodFaith !== true || body.accurate !== true) throw new HttpError(400, 'must_agree', 'Please confirm both statements.', { field: 'goodFaith' });
  const t = ts();
  await ctx.env.DB!.prepare("INSERT INTO TakedownRequests (NoticeType, ClaimantName, ClaimantOrganization, ClaimantEmail, WorkDescription, InfringingURLs, IsGoodFaithStatement, IsAccuracyStatement, Signature, Status, ReceivedAt, CreatedAt, UpdatedAt) VALUES ('Copyright', ?1, ?2, ?3, ?4, ?5, 1, 1, ?6, 'Received', ?7, ?7, ?7)")
    .bind(name, organization || null, email, work, urls, signature, t).run();
  return { ok: true };
}

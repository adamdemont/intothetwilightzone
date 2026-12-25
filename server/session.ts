// Sessions: a random token in an HttpOnly cookie; the database keeps only its SHA-256 hash.
import type { Env } from './env';
import { HttpError, getCookie, now, randomToken, sha256 } from './http';
import { USER_COLS, ms, ts } from './db';

export const SESSION_COOKIE = '__Host-tz_s';
/** Readable by page scripts: holds only the handle, so pages know to ask "who am I?" without calling the API for every visitor. */
export const HINT_COOKIE = 'tz_hint';
/** Ties a Google or Microsoft sign-in to the browser that started it: holds the flow's state until the callback. */
const OIDC_COOKIE = '__Host-tz_o';
const DAY = 86_400_000;
const SESSION_DAYS = 30;

export interface User {
  id: number;
  handle: string;
  display_name: string;
  email: string | null;
  email_verified: number;
  bio: string;
  role: 'member' | 'moderator' | 'admin';
  status: 'active' | 'suspended';
  show_favorites: number;
  created_at: number;
  /** The passkey user handle (the old text id for members who joined before decision 0025). */
  webauthn_id: string;
  profile_id: number;
}

export interface Ctx {
  env: Env;
  req: Request;
  user: User | null;
  sessionHash: string | null;
  /** Cookies to set on the response. */
  setCookies: string[];
  /** Keep work (an email, a cache write) running after the response is sent. */
  waitUntil?: (p: Promise<unknown>) => void;
}

function cookie(name: string, value: string, maxAgeSec: number, httpOnly: boolean) {
  return `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSec}; Secure; SameSite=Lax${httpOnly ? '; HttpOnly' : ''}`;
}

export function setOidcState(ctx: Ctx, state: string, maxAgeSec: number) {
  ctx.setCookies.push(cookie(OIDC_COOKIE, state, maxAgeSec, true));
}
/** True when this browser started the flow. The cookie is cleared either way: a flow is finished once. */
export function takeOidcState(ctx: Ctx, state: string) {
  const mine = getCookie(ctx.req, OIDC_COOKIE);
  ctx.setCookies.push(cookie(OIDC_COOKIE, '', 0, true));
  return !!mine && mine === state;
}

function deviceLabel(ua: string) {
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'A browser';
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'a device';
  return `${browser} on ${os}`;
}

export async function loadSession(ctx: Ctx) {
  const token = getCookie(ctx.req, SESSION_COOKIE);
  if (!token || !ctx.env.DB) return;
  const hash = await sha256(token);
  const row = await ctx.env.DB
    .prepare(`SELECT ${USER_COLS}, ${ms('S.LastSeenAt')} AS seen_at, ${ms('S.ExpiresAt')} AS expires_at FROM Sessions S JOIN Users U ON U.ID = S.UserID JOIN Profiles P ON P.UserID = U.ID WHERE S.SessionHash = ?1`)
    .bind(hash)
    .first<User & { seen_at: number; expires_at: number }>();
  if (!row || row.expires_at < now()) {
    if (row) await ctx.env.DB.prepare('DELETE FROM Sessions WHERE SessionHash = ?1').bind(hash).run();
    clearSessionCookies(ctx);
    return;
  }
  if (row.status === 'suspended') {
    // Suspended members are signed out everywhere.
    await ctx.env.DB.prepare('DELETE FROM Sessions WHERE UserID = ?1').bind(row.id).run();
    clearSessionCookies(ctx);
    return;
  }
  const { seen_at, expires_at, ...user } = row;
  ctx.user = user;
  ctx.sessionHash = hash;
  // Slide the expiry forward at most once a day.
  if (now() - (seen_at ?? 0) > DAY) {
    await ctx.env.DB.prepare('UPDATE Sessions SET LastSeenAt = ?1, ExpiresAt = ?2 WHERE SessionHash = ?3').bind(ts(), ts(now() + SESSION_DAYS * DAY), hash).run();
    ctx.setCookies.push(cookie(SESSION_COOKIE, token, SESSION_DAYS * 86400, true), cookie(HINT_COOKIE, user.handle, SESSION_DAYS * 86400, false));
  }
}

export async function startSession(ctx: Ctx, user: User) {
  const token = randomToken(32);
  const hash = await sha256(token);
  const t = now();
  await ctx.env.DB!.batch([
    ctx.env.DB!
      .prepare("INSERT INTO Sessions (SessionHash, UserID, DeviceName, Platform, StartedAt, LastSeenAt, ExpiresAt, CreatedAt) VALUES (?1, ?2, ?3, 'Web', ?4, ?4, ?5, ?4)")
      .bind(hash, user.id, deviceLabel(ctx.req.headers.get('User-Agent') ?? ''), ts(t), ts(t + SESSION_DAYS * DAY)),
    ctx.env.DB!.prepare('UPDATE Users SET LastLoginAt = ?1 WHERE ID = ?2').bind(ts(t), user.id),
  ]);
  ctx.setCookies.push(cookie(SESSION_COOKIE, token, SESSION_DAYS * 86400, true), cookie(HINT_COOKIE, user.handle, SESSION_DAYS * 86400, false));
  ctx.user = user;
  ctx.sessionHash = hash;
  // Tidy up: expired sessions and challenges.
  if (Math.random() < 0.1) {
    await ctx.env.DB!.batch([
      ctx.env.DB!.prepare('DELETE FROM Sessions WHERE ExpiresAt < ?1').bind(ts(t)),
      ctx.env.DB!.prepare('DELETE FROM AuthChallenges WHERE ExpiresAt < ?1').bind(ts(t)),
    ]);
  }
}

export function clearSessionCookies(ctx: Ctx) {
  ctx.setCookies.push(cookie(SESSION_COOKIE, '', 0, true), cookie(HINT_COOKIE, '', 0, false));
}

export async function endSession(ctx: Ctx) {
  if (ctx.sessionHash) await ctx.env.DB!.prepare('DELETE FROM Sessions WHERE SessionHash = ?1').bind(ctx.sessionHash).run();
  clearSessionCookies(ctx);
  ctx.user = null;
}

export function requireUser(ctx: Ctx): User {
  if (!ctx.user) throw new HttpError(401, 'signed_out', 'Please sign in first.');
  return ctx.user;
}
export function requireMod(ctx: Ctx): User {
  const u = requireUser(ctx);
  if (u.role !== 'moderator' && u.role !== 'admin') throw new HttpError(403, 'forbidden', 'Only moderators can do that.');
  return u;
}
export function requireAdmin(ctx: Ctx): User {
  const u = requireUser(ctx);
  if (u.role !== 'admin') throw new HttpError(403, 'forbidden', 'Only the site admin can do that.');
  return u;
}

export function publicUser(u: User) {
  return { id: u.id, handle: u.handle, displayName: u.display_name, role: u.role };
}

// Single-use challenges (passkey challenges, email tokens, OAuth state, sign-up tickets). Only the SHA-256 hex of
// the challenge is stored (commons AuthChallenges.ChallengeHash), so a leaked table can't be used to sign in. Kind
// (a site column) is the exact step; Purpose is commons' coarser label.
const PURPOSE: Record<string, string> = { 'passkey-reg': 'Passkey Register', 'passkey-auth': 'Passkey Sign In', 'email-link': 'Magic Link' };
export async function putChallenge(env: Env, id: string, kind: string, data: unknown, ttlMs: number, who: { userId?: number | null; email?: string | null } = {}) {
  await env.DB!.prepare('INSERT INTO AuthChallenges (ChallengeHash, Kind, Purpose, UserID, Email, DataJSON, ExpiresAt) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
    .bind(await sha256(id), kind, PURPOSE[kind] ?? 'Other', who.userId ?? null, who.email ?? null, JSON.stringify(data), ts(now() + ttlMs)).run();
}
/** Read an unused, unexpired challenge and leave it usable. */
export async function peekChallenge<T>(env: Env, id: unknown, kind: string): Promise<T | null> {
  if (typeof id !== 'string' || !id || id.length > 200) return null;
  const row = await env.DB!.prepare('SELECT DataJSON AS data FROM AuthChallenges WHERE ChallengeHash = ?1 AND Kind = ?2 AND UsedAt IS NULL AND ExpiresAt >= ?3').bind(await sha256(id), kind, ts()).first<{ data: string }>();
  return row ? JSON.parse(row.data) as T : null;
}
export async function takeChallenge<T>(env: Env, id: unknown, kind: string): Promise<T> {
  if (typeof id !== 'string' || !id || id.length > 200) throw new HttpError(400, 'expired', 'That has expired. Please start again.');
  const row = await env.DB!.prepare('UPDATE AuthChallenges SET UsedAt = ?3 WHERE ChallengeHash = ?1 AND Kind = ?2 AND UsedAt IS NULL RETURNING DataJSON AS data, ExpiresAt AS expires_at').bind(await sha256(id), kind, ts()).first<{ data: string; expires_at: string }>();
  if (!row || row.expires_at < ts()) throw new HttpError(400, 'expired', 'That has expired. Please start again.');
  return JSON.parse(row.data) as T;
}

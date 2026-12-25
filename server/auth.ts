// Signing up and signing in: passkeys (primary), email links, and Google. No passwords anywhere.
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { SITE_NAME, HELP_EMAIL, features, type Env } from './env';
import { HttpError, b64url, fromB64url, newId, now, randomToken, readJson, sha256, str } from './http';
import { ipKey, rateLimit, verifyTurnstile } from './guard';
import { USER_COLS, USER_FROM, ts } from './db';
import { type Ctx, type User, putChallenge, requireUser, setOidcState, startSession, peekChallenge, takeChallenge, takeOidcState } from './session';
import { sendEmail } from './email';

const MIN = 60_000;
const RESERVED = new Set([
  'admin', 'administrator', 'moderator', 'mod', 'mods', 'staff', 'support', 'help', 'official', 'system', 'root', 'null', 'undefined',
  'intothetwilightzone', 'twilightzone', 'twilight-zone', 'rodserling', 'rod-serling', 'serling', 'cbs', 'paramount', 'account', 'community',
  'deleted', 'deleted-member', 'anonymous', 'me', 'you', 'everyone', 'webmaster', 'postmaster', 'abuse', 'security', 'privacy', 'copyright', 'dmca',
]);

/** The site's own name: kept for whoever proves an ADMIN_EMAILS address while signing up, so nobody else can pose as the site. */
const SITE_HANDLE = 'intothetwilightzone';

const isAdminEmail = (env: Env, email: string | null | undefined) =>
  !!email && (env.ADMIN_EMAILS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());

export function checkHandle(v: unknown, siteAdmin = false): string {
  const h = typeof v === 'string' ? v.trim() : '';
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,23}$/.test(h)) throw new HttpError(400, 'bad_handle', 'Usernames are 3 to 24 letters, numbers, - or _, starting with a letter or number.', { field: 'handle' });
  if (RESERVED.has(h.toLowerCase()) && !(siteAdmin && h.toLowerCase() === SITE_HANDLE)) throw new HttpError(400, 'handle_reserved', 'That username is reserved. Please pick another.', { field: 'handle' });
  return h;
}

export function checkEmail(v: unknown): string {
  const e = typeof v === 'string' ? v.trim().toLowerCase() : '';
  if (e.length > 254 || !/^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(e)) throw new HttpError(400, 'bad_email', 'Please enter a valid email address.', { field: 'email' });
  return e;
}

function rp(env: Env, req: Request) {
  const url = new URL(req.url);
  const host = url.hostname;
  const rpID = env.RP_ID || (host === 'intothetwilightzone.com' || host.endsWith('.intothetwilightzone.com') ? 'intothetwilightzone.com' : host);
  return { rpID, origin: url.origin };
}

async function handleTaken(env: Env, handle: string) {
  return !!(await env.DB!.prepare('SELECT 1 FROM Profiles WHERE Handle = ?1').bind(handle).first());
}

/** The member with this account number, as a session User. */
export async function userById(env: Env, id: number) {
  return env.DB!.prepare(`SELECT ${USER_COLS} FROM ${USER_FROM} WHERE U.ID = ?1`).bind(id).first<User>();
}

type SignUpMethod = 'Passkey' | 'Email' | 'Google' | 'Microsoft';

/** A new account: a Users row and its public Profile, made together (a D1 batch is one transaction). */
async function createUser(env: Env, webauthnId: string, handle: string, displayName: string, email: string | null, method: SignUpMethod): Promise<User> {
  const t = ts();
  const role = isAdminEmail(env, email) ? 'Admin' : 'Member';
  const db = env.DB!;
  try {
    await db.batch([
      db.prepare('INSERT INTO Users (Email, DisplayName, AuthProvider, Role, IsEmailVerified, WebAuthnUserID, CreatedAt, UpdatedAt) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7)')
        .bind(email, displayName || handle, method, role, email ? 1 : 0, webauthnId, t),
      db.prepare('INSERT INTO Profiles (UserID, Handle, DisplayName, CreatedAt, UpdatedAt) SELECT ID, ?2, ?3, ?4, ?4 FROM Users WHERE WebAuthnUserID = ?1')
        .bind(webauthnId, handle, displayName || handle, t),
    ]);
  } catch (e) {
    if (String(e).includes('UNIQUE')) throw new HttpError(409, 'handle_taken', 'Someone just took that username. Please pick another.', { field: 'handle' });
    throw e;
  }
  return (await db.prepare(`SELECT ${USER_COLS} FROM ${USER_FROM} WHERE U.WebAuthnUserID = ?1`).bind(webauthnId).first<User>())!;
}

function profileFields(body: Record<string, unknown>, siteAdmin = false) {
  const handle = checkHandle(body.handle, siteAdmin);
  const displayName = str(body, 'displayName', { max: 50, label: 'display name' }) || handle;
  if (body.agree !== true) throw new HttpError(400, 'must_agree', 'Please confirm you are 13 or older and agree to the terms.', { field: 'agree' });
  return { handle, displayName };
}

// ---------- Passkeys ----------

/** Step 1 of creating an account with a passkey, or of adding another passkey to your account. */
export async function passkeyRegisterOptions(ctx: Ctx) {
  const { env, req } = ctx;
  const body = await readJson(req);
  const { rpID } = rp(env, req);
  let webauthnId: string, userName: string, displayName: string, exclude: { id: string; transports?: string[] }[] = [];
  let profile: { handle: string; displayName: string } | null = null;
  if (ctx.user) {
    webauthnId = ctx.user.webauthn_id; userName = ctx.user.handle; displayName = ctx.user.display_name;
    const rows = await env.DB!.prepare('SELECT CredentialID AS id, Transports AS transports FROM UserPasskeys WHERE UserID = ?1').bind(ctx.user.id).all<{ id: string; transports: string | null }>();
    exclude = rows.results.map((r) => ({ id: r.id, transports: r.transports ? r.transports.split(',') : undefined }));
  } else {
    await rateLimit(env, `reg-ip:${await ipKey(env, req)}`, 10, 3600);
    await verifyTurnstile(env, req, body.turnstile);
    profile = profileFields(body);
    if (await handleTaken(env, profile.handle)) throw new HttpError(409, 'handle_taken', 'That username is taken. Please pick another.', { field: 'handle' });
    webauthnId = newId(); userName = profile.handle; displayName = profile.displayName;
  }
  const options = await generateRegistrationOptions({
    rpName: SITE_NAME,
    rpID,
    userName,
    userDisplayName: displayName,
    userID: new Uint8Array(new TextEncoder().encode(webauthnId)),
    attestationType: 'none',
    excludeCredentials: exclude as never,
    authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
  });
  const challengeId = newId(24);
  await putChallenge(env, challengeId, 'passkey-reg', { challenge: options.challenge, webauthnId, userId: ctx.user?.id ?? null, profile, adding: !!ctx.user }, 10 * MIN, { userId: ctx.user?.id });
  return { challengeId, options };
}

export async function passkeyRegisterVerify(ctx: Ctx) {
  const { env, req } = ctx;
  const body = await readJson(req, 32 * 1024);
  const ch = await takeChallenge<{ challenge: string; webauthnId: string; userId: number | null; profile: { handle: string; displayName: string } | null; adding: boolean }>(env, body.challengeId, 'passkey-reg');
  if (ch.adding && ctx.user?.id !== ch.userId) throw new HttpError(403, 'forbidden');
  const { rpID, origin } = rp(env, req);
  let v;
  try {
    v = await verifyRegistrationResponse({ response: body.response as never, expectedChallenge: ch.challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: false });
  } catch (e) {
    throw new HttpError(400, 'passkey_failed', 'That passkey could not be checked. Please try again.');
  }
  if (!v.verified || !v.registrationInfo) throw new HttpError(400, 'passkey_failed', 'That passkey could not be checked. Please try again.');
  const { credential, credentialDeviceType, credentialBackedUp, aaguid } = v.registrationInfo;
  let user: User;
  if (ch.adding) user = ctx.user!;
  else {
    if (await handleTaken(env, ch.profile!.handle)) throw new HttpError(409, 'handle_taken', 'Someone just took that username. Please pick another.', { field: 'handle' });
    user = await createUser(env, ch.webauthnId, ch.profile!.handle, ch.profile!.displayName, null, 'Passkey');
  }
  const nickname = typeof body.nickname === 'string' ? body.nickname.slice(0, 40) : '';
  await env.DB!
    .prepare('INSERT INTO UserPasskeys (CredentialID, UserID, PublicKey, SignCount, Transports, DeviceType, IsBackedUp, Name, AAGUID, CreatedAt, UpdatedAt) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?10, ?9, ?9)')
    .bind(credential.id, user.id, b64url(credential.publicKey), credential.counter, (credential.transports ?? []).join(',') || null, credentialDeviceType || null, credentialBackedUp ? 1 : 0, nickname || null, ts(), aaguid && !/^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(aaguid) ? aaguid : null)
    .run();
  if (!ch.adding) await startSession(ctx, user);
  return { ok: true, created: !ch.adding };
}

export async function passkeyLoginOptions(ctx: Ctx) {
  const { env, req } = ctx;
  await rateLimit(env, `login-ip:${await ipKey(env, req)}`, 30, 3600);
  const { rpID } = rp(env, req);
  const options = await generateAuthenticationOptions({ rpID, userVerification: 'preferred' });
  const challengeId = newId(24);
  await putChallenge(env, challengeId, 'passkey-auth', { challenge: options.challenge }, 5 * MIN);
  return { challengeId, options };
}

export async function passkeyLoginVerify(ctx: Ctx) {
  const { env, req } = ctx;
  const body = await readJson(req, 32 * 1024);
  const ch = await takeChallenge<{ challenge: string }>(env, body.challengeId, 'passkey-auth');
  const response = body.response as { id?: string } | undefined;
  if (!response || typeof response.id !== 'string') throw new HttpError(400, 'passkey_failed');
  const pk = await env.DB!.prepare('SELECT ID, CredentialID AS id, UserID AS user_id, PublicKey AS public_key, SignCount AS counter, Transports AS transports FROM UserPasskeys WHERE CredentialID = ?1')
    .bind(response.id).first<{ ID: number; id: string; user_id: number; public_key: string; counter: number; transports: string | null }>();
  if (!pk) throw new HttpError(400, 'passkey_unknown', 'This site doesn\'t recognize that passkey. It may belong to an account that was deleted, or to another site.');
  const { rpID, origin } = rp(env, req);
  let v;
  try {
    v = await verifyAuthenticationResponse({
      response: response as never,
      expectedChallenge: ch.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
      credential: { id: pk.id, publicKey: new Uint8Array(fromB64url(pk.public_key)), counter: pk.counter, transports: (pk.transports ? pk.transports.split(',') : undefined) as never },
    });
  } catch {
    throw new HttpError(400, 'passkey_failed', 'That passkey could not be checked. Please try again.');
  }
  if (!v.verified) throw new HttpError(400, 'passkey_failed', 'That passkey could not be checked. Please try again.');
  await env.DB!.prepare('UPDATE UserPasskeys SET SignCount = ?1, LastUsedAt = ?2 WHERE ID = ?3').bind(v.authenticationInfo.newCounter, ts(), pk.ID).run();
  const user = await userById(env, pk.user_id);
  if (!user) throw new HttpError(400, 'passkey_unknown');
  if (user.status === 'suspended') throw new HttpError(403, 'suspended', `This account is suspended. If you think that is a mistake, email ${HELP_EMAIL}.`);
  await startSession(ctx, user);
  return { ok: true };
}

export async function removePasskey(ctx: Ctx, id: string) {
  const u = requireUser(ctx);
  const n = await ctx.env.DB!.prepare('SELECT COUNT(*) AS n FROM UserPasskeys WHERE UserID = ?1').bind(u.id).first<{ n: number }>();
  const others = await ctx.env.DB!.prepare('SELECT COUNT(*) AS n FROM UserIdentities WHERE UserID = ?1').bind(u.id).first<{ n: number }>();
  if ((n?.n ?? 0) <= 1 && !(u.email && u.email_verified) && !(others?.n)) throw new HttpError(400, 'last_sign_in', 'This is your only way to sign in. Add another passkey or an email address first.');
  await ctx.env.DB!.prepare('DELETE FROM UserPasskeys WHERE ID = ?1 AND UserID = ?2').bind(id, u.id).run();
  return { ok: true };
}

// ---------- Email links ----------

/** Send a sign-in link. The answer is the same whether or not the address has an account. */
export async function emailStart(ctx: Ctx) {
  const { env, req } = ctx;
  if (!features(env).email) throw new HttpError(503, 'email_off', 'Email sign-in is not switched on yet. Please use a passkey.');
  const body = await readJson(req);
  const email = checkEmail(body.email);
  await rateLimit(env, `email-ip:${await ipKey(env, req)}`, 5, 3600);
  await rateLimit(env, `email-to:${await sha256(email)}`, 3, 3600);
  await verifyTurnstile(env, req, body.turnstile);
  // "add" links an email to the signed-in account; otherwise sign in or sign up.
  const purpose = ctx.user && body.purpose === 'add' ? 'add' : 'login';
  const token = randomToken(32);
  await putChallenge(env, token, 'email-link', { email, purpose, userId: ctx.user?.id ?? null }, 20 * MIN, { userId: ctx.user?.id, email });
  const link = `${new URL(req.url).origin}/account/verify/#t=${token}`;
  const action = purpose === 'add' ? 'confirm this email address for your account' : 'sign in';
  await sendEmail(env, email, `Your ${SITE_NAME} sign-in link`,
    `Use this link to ${action} on ${SITE_NAME}:\n\n${link}\n\nIt works once and expires in 20 minutes. If you didn't ask for it, you can ignore this email.\n`);
  return { ok: true };
}

export async function emailVerify(ctx: Ctx) {
  const { env, req } = ctx;
  const body = await readJson(req);
  if (typeof body.token !== 'string' || body.token.length > 100) throw new HttpError(400, 'expired', 'That link has expired or was already used. Please ask for a new one.');
  let data: { email: string; purpose: 'login' | 'add'; userId: number | null };
  try { data = await takeChallenge(env, body.token, 'email-link'); }
  catch { throw new HttpError(400, 'expired', 'That link has expired or was already used. Please ask for a new one.'); }
  if (data.purpose === 'add') {
    if (!ctx.user || ctx.user.id !== data.userId) throw new HttpError(400, 'wrong_account', 'Please open this link in the browser where you are signed in.');
    const clash = await env.DB!.prepare('SELECT ID FROM Users WHERE Email = ?1 AND ID != ?2').bind(data.email, ctx.user.id).first();
    if (clash) throw new HttpError(409, 'email_taken', 'That email address belongs to another account.');
    await env.DB!.prepare('UPDATE Users SET Email = ?1, IsEmailVerified = 1, UpdatedAt = ?2 WHERE ID = ?3').bind(data.email, ts(), ctx.user.id).run();
    await maybePromote(env, ctx.user.id, data.email);
    return { ok: true, added: true };
  }
  const user = await env.DB!.prepare(`SELECT ${USER_COLS} FROM ${USER_FROM} WHERE U.Email = ?1`).bind(data.email).first<User>();
  if (user) {
    if (user.status === 'suspended') throw new HttpError(403, 'suspended', 'This account is suspended.');
    if (!user.email_verified) await env.DB!.prepare('UPDATE Users SET IsEmailVerified = 1 WHERE ID = ?1').bind(user.id).run();
    await maybePromote(env, user.id, data.email);
    await startSession(ctx, user);
    return { ok: true };
  }
  // New here: ask for a username before creating the account.
  const ticket = newId(24);
  await putChallenge(env, ticket, 'signup', { email: data.email, provider: null, subject: null }, 30 * MIN, { email: data.email });
  return { needsProfile: true, ticket, email: data.email };
}

async function maybePromote(env: Env, userId: number, email: string) {
  if (isAdminEmail(env, email)) await env.DB!.prepare("UPDATE Users SET Role = 'Admin' WHERE ID = ?1").bind(userId).run();
}

/** Finish creating an account that started with an email link or Google. */
export async function completeSignup(ctx: Ctx) {
  const { env, req } = ctx;
  const body = await readJson(req);
  // Look at the ticket without using it up, so a refused username can be corrected on the same page.
  const siteAdmin = isAdminEmail(env, (await peekChallenge<{ email: string | null }>(env, body.ticket, 'signup'))?.email);
  const { handle, displayName } = profileFields(body, siteAdmin);
  if (await handleTaken(env, handle)) throw new HttpError(409, 'handle_taken', 'That username is taken. Please pick another.', { field: 'handle' });
  const t = await takeChallenge<{ email: string | null; provider: string | null; subject: string | null; idEmail?: string | null; idVerified?: boolean }>(env, body.ticket, 'signup');
  if (t.email && (await env.DB!.prepare('SELECT 1 FROM Users WHERE Email = ?1').bind(t.email).first())) throw new HttpError(409, 'email_taken', 'An account with that email already exists. Please sign in instead.');
  const method: SignUpMethod = t.provider === 'google' ? 'Google' : t.provider === 'microsoft' ? 'Microsoft' : 'Email';
  const user = await createUser(env, newId(), handle, displayName, t.email, method);
  if (t.provider && t.subject) await linkIdentity(env, t.provider, t.subject, user.id, t.idEmail ?? null, !!t.idVerified);
  await startSession(ctx, user);
  return { ok: true };
}

// ---------- Google and Microsoft (OpenID Connect) ----------
// Both use the authorization-code flow with PKCE, ask only for openid, email and profile, and read the ID
// token straight from the provider's token endpoint over TLS (OpenID Connect Core 3.1.3.7). Each is on only
// when its client id and secret are set (features() in env.ts).

/** Microsoft's tenant for personal accounts (Outlook.com, Hotmail, Xbox). */
const MSA_TENANT = '9188040d-6c67-4c5b-b112-36a304b66dad';

type Provider = 'google' | 'microsoft';
type IdClaims = { iss?: string; aud?: string; sub?: string; tid?: string; email?: string; email_verified?: boolean; xms_edov?: boolean | string; exp?: number };

/** Link a provider account. Email is what the provider reported; IsEmailVerified says whether it vouched for it. */
async function linkIdentity(env: Env, provider: string, subject: string, userId: number, email: string | null, verified: boolean) {
  const t = ts();
  await env.DB!.prepare('INSERT INTO UserIdentities (Provider, ProviderUserID, UserID, Email, IsEmailVerified, LastUsedAt, CreatedAt, UpdatedAt) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6, ?6)')
    .bind(provider, subject, userId, email, email ? (verified ? 1 : 0) : null, t).run();
}

const OIDC: Record<Provider, {
  authorize: string; token: string; label: string;
  client: (env: Env) => [string, string];
  /** The issuer check, and the address only when the provider vouches that it belongs to this person. */
  check: (c: IdClaims, clientId: string) => { ok: boolean; email: string | null };
  extra?: Record<string, string>;
}> = {
  google: {
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    label: 'Google',
    client: (env) => [env.GOOGLE_CLIENT_ID!, env.GOOGLE_CLIENT_SECRET!],
    check: (c, id) => ({
      ok: c.aud === id && ['https://accounts.google.com', 'accounts.google.com'].includes(c.iss ?? ''),
      email: c.email_verified && c.email ? c.email.toLowerCase() : null,
    }),
  },
  microsoft: {
    // "common" accepts personal Microsoft accounts and work or school accounts from any organization.
    authorize: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    token: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
    label: 'Microsoft',
    client: (env) => [env.MICROSOFT_CLIENT_ID!, env.MICROSOFT_CLIENT_SECRET!],
    check: (c, id) => {
      const tid = c.tid ?? '';
      const ok = c.aud === id && /^[0-9a-f-]{36}$/i.test(tid) && c.iss === `https://login.microsoftonline.com/${tid}/v2.0`;
      // A work or school directory's admin can type any address into a user's email field, so it only counts
      // when Microsoft says the domain's owner verified it (xms_edov), or for personal accounts, whose address
      // Microsoft checked when the account was made.
      const trusted = tid === MSA_TENANT || c.xms_edov === true || c.xms_edov === '1' || c.xms_edov === 'true';
      return { ok, email: trusted && c.email ? c.email.toLowerCase() : null };
    },
    extra: { response_mode: 'query' },
  },
};

async function oidcStart(ctx: Ctx, provider: Provider) {
  const { env, req } = ctx;
  const cfg = OIDC[provider];
  if (!features(env)[provider]) throw new HttpError(503, `${provider}_off`, `${cfg.label} sign-in is not switched on.`);
  await rateLimit(env, `${provider}-ip:${await ipKey(env, req)}`, 20, 3600);
  const url = new URL(req.url);
  const state = randomToken(24);
  const verifier = randomToken(48);
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const linking = url.searchParams.get('link') === '1' && ctx.user ? ctx.user.id : null;
  await putChallenge(env, state, provider, { verifier, linking }, 10 * MIN, { userId: linking });
  setOidcState(ctx, state, 600);
  const p = new URLSearchParams({
    client_id: cfg.client(env)[0], redirect_uri: `${url.origin}/api/auth/${provider}/callback`, response_type: 'code',
    scope: 'openid email profile', state, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account',
    ...cfg.extra,
  });
  return Response.redirect(`${cfg.authorize}?${p}`, 302);
}

async function oidcCallback(ctx: Ctx, provider: Provider) {
  const { env, req } = ctx;
  const cfg = OIDC[provider];
  const url = new URL(req.url);
  const back = (frag: string) => Response.redirect(`${url.origin}/account/#${frag}`, 302);
  if (!features(env)[provider]) return back(`error=${provider}_failed`);
  const state = url.searchParams.get('state'), code = url.searchParams.get('code');
  if (!state || !code) return back(`error=${provider}_cancelled`);
  // Someone else's half-finished sign-in, sent as a link, must not sign this browser in or link its account.
  if (!takeOidcState(ctx, state)) return back('error=expired');
  let st: { verifier: string; linking: number | null };
  try { st = await takeChallenge(env, state, provider); } catch { return back('error=expired'); }
  if (st.linking && ctx.user?.id !== st.linking) return back('error=expired');
  const [clientId, clientSecret] = cfg.client(env);
  const tr = await fetch(cfg.token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: `${url.origin}/api/auth/${provider}/callback`, grant_type: 'authorization_code', code_verifier: st.verifier }),
  });
  const tok = (await tr.json().catch(() => ({}))) as { id_token?: string };
  if (!tr.ok || !tok.id_token) return back(`error=${provider}_failed`);
  let claims: IdClaims;
  try { claims = JSON.parse(new TextDecoder().decode(fromB64url(tok.id_token.split('.')[1] ?? ''))) as IdClaims; } catch { return back(`error=${provider}_failed`); }
  const { ok, email } = cfg.check(claims, clientId);
  if (!claims.sub || !ok || (claims.exp ?? 0) * 1000 < now()) return back(`error=${provider}_failed`);
  const linked = await env.DB!.prepare(`SELECT ${USER_COLS} FROM UserIdentities I JOIN Users U ON U.ID = I.UserID JOIN Profiles P ON P.UserID = U.ID WHERE I.Provider = ?1 AND I.ProviderUserID = ?2`).bind(provider, claims.sub).first<User>();
  const idEmail = typeof claims.email === 'string' ? claims.email.trim().toLowerCase().slice(0, 254) || null : null;
  if (linked) await env.DB!.prepare('UPDATE UserIdentities SET Email = ?3, IsEmailVerified = ?4, LastUsedAt = ?5 WHERE Provider = ?1 AND ProviderUserID = ?2')
    .bind(provider, claims.sub, idEmail, idEmail ? (email ? 1 : 0) : null, ts()).run();
  if (st.linking) {
    if (linked && linked.id !== st.linking) return back(`error=${provider}_other_account`);
    if (!linked) await linkIdentity(env, provider, claims.sub, st.linking, idEmail, !!email);
    return back(`linked=${provider}`);
  }
  let user = linked;
  if (!user && email) {
    // A provider-verified address that matches a verified address here is the same person.
    user = await env.DB!.prepare(`SELECT ${USER_COLS} FROM ${USER_FROM} WHERE U.Email = ?1 AND U.IsEmailVerified = 1`).bind(email).first<User>();
    if (user) await linkIdentity(env, provider, claims.sub, user.id, idEmail, true);
  }
  if (user) {
    if (user.status === 'suspended') return back('error=suspended');
    if (email) await maybePromote(env, user.id, email);
    await startSession(ctx, user);
    return back('signed-in');
  }
  const ticket = newId(24);
  const free = email && !(await env.DB!.prepare('SELECT 1 FROM Users WHERE Email = ?1').bind(email).first());
  await putChallenge(env, ticket, 'signup', { email: free ? email : null, provider, subject: claims.sub, idEmail, idVerified: !!email }, 30 * MIN);
  return back(`signup=${ticket}`);
}

export const googleStart = (ctx: Ctx) => oidcStart(ctx, 'google');
export const googleCallback = (ctx: Ctx) => oidcCallback(ctx, 'google');
export const microsoftStart = (ctx: Ctx) => oidcStart(ctx, 'microsoft');
export const microsoftCallback = (ctx: Ctx) => oidcCallback(ctx, 'microsoft');

// ---------- Admin bootstrap ----------

export async function claimAdmin(ctx: Ctx) {
  const u = requireUser(ctx);
  const body = await readJson(ctx.req);
  await rateLimit(ctx.env, `claim:${u.id}`, 5, 3600);
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!ctx.env.ADMIN_BOOTSTRAP_TOKEN || ctx.env.ADMIN_BOOTSTRAP_TOKEN.length < 16 || code !== ctx.env.ADMIN_BOOTSTRAP_TOKEN) throw new HttpError(403, 'bad_code', 'That code is not right.');
  await ctx.env.DB!.prepare("UPDATE Users SET Role = 'Admin' WHERE ID = ?1").bind(u.id).run();
  return { ok: true };
}

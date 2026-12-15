// How the API reads and writes the commons tables (migrations/0003_commons_accounts.sql, decision 0025).
// Times are stored as UTC text with milliseconds; the API still sends and takes Unix milliseconds, so pages are unchanged.
// Status and role words are stored capitalised (commons style: 'Visible', 'Admin') and sent in lower case ('visible').

/** UTC text for a time, e.g. '2026-12-15 04:35:12.123' (sorts and compares like the time itself). */
export function ts(ms: number = Date.now()) {
  // Far-future limits (MAX_SAFE_INTEGER as "no limit") stop at the year 9999 so the text still sorts correctly.
  return new Date(Math.min(ms, 253370764800000)).toISOString().replace('T', ' ').slice(0, 23);
}

/** SQL for a stored time as Unix milliseconds (NULL stays NULL). */
export function ms(col: string) {
  return `CAST(ROUND((julianday(${col}) - 2440587.5) * 86400000) AS INTEGER)`;
}

/** 'visible' -> 'Visible', 'make-moderator' stays as it is after the first letter. */
export function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** The collection part of a record key: "episodes/1959/walking-distance" -> "episodes". */
export function entityType(key: string) {
  return key.split('/')[0] || null;
}

/** The columns that make a session's User, from Users U joined to Profiles P. */
export const USER_COLS = `U.ID AS id, P.Handle AS handle, COALESCE(P.DisplayName, U.DisplayName, P.Handle) AS display_name, U.Email AS email,
  U.IsEmailVerified AS email_verified, COALESCE(P.Bio, '') AS bio, lower(U.Role) AS role, lower(U.Status) AS status, P.ShowFavorites AS show_favorites,
  ${ms('U.CreatedAt')} AS created_at, U.WebAuthnUserID AS webauthn_id, P.ID AS profile_id`;
export const USER_FROM = 'Users U JOIN Profiles P ON P.UserID = U.ID';

/** Feedback status words: the API's pending / accepted / declined, commons' New / Done / Declined. */
export const FEEDBACK_STATUS = { pending: 'New', accepted: 'Done', declined: 'Declined' } as const;
export const feedbackStatusSql = (col: string) => `CASE ${col} WHEN 'Done' THEN 'accepted' WHEN 'Declined' THEN 'declined' ELSE 'pending' END`;
export const FEEDBACK_TYPE = { new: 'New Record', correction: 'Correction', idea: 'Suggestion' } as const;
export const feedbackTypeSql = (col: string) => `CASE ${col} WHEN 'New Record' THEN 'new' WHEN 'Correction' THEN 'correction' ELSE 'idea' END`;

/** Report words: the API's targets, reasons and statuses, and the commons values they are stored as. */
export const REPORT_TARGET = { post: 'Comments', topic: 'SocialPosts', upload: 'Attachments', user: 'Users' } as const;
export const reportTargetSql = (col: string) => `CASE ${col} WHEN 'Comments' THEN 'post' WHEN 'SocialPosts' THEN 'topic' WHEN 'Attachments' THEN 'upload' ELSE 'user' END`;
export const REPORT_REASON = { spam: 'Spam', abuse: 'Harassment', copyright: 'Copyright', privacy: 'Privacy', 'off-topic': 'Off-topic', other: 'Other' } as const;
export const reportReasonSql = (col: string) => `CASE ${col} WHEN 'Harassment' THEN 'abuse' ELSE lower(${col}) END`;
export const REPORT_STATUS = { open: 'Open', actioned: 'Action Taken', dismissed: 'Dismissed' } as const;
export const reportStatusSql = (col: string) => `CASE ${col} WHEN 'Action Taken' THEN 'actioned' WHEN 'Dismissed' THEN 'dismissed' ELSE 'open' END`;

/** A public id from a URL or form: the new number, or an old text id (links made before the move keep working). */
export function idParam(v: unknown): string {
  const s = typeof v === 'number' ? String(v) : typeof v === 'string' ? v : '';
  return /^[a-z0-9]{1,40}$/.test(s) ? s : '';
}
/** SQL matching a row by its number or its old text id, with the value bound at ?n. */
export const byId = (alias: string, n = 1) => `(${alias}.ID = ?${n} OR ${alias}.LegacyID = ?${n})`;

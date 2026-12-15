-- Undo migration 0003 (commons tables), for the switch-over only (docs/plans/commons-tables-2026-12-15.md).
-- Paste migrations/console/undo-0003_commons_accounts.sql into the D1 console only if the site misbehaves after 0003
-- and the code has been rolled back to the version before the commons tables. It drops the new tables (anything
-- written to them since the switch is lost) and renames the two old tables back, so the old code finds every row
-- exactly as it was. Never run it once the legacy_* tables have been dropped (migration 0004, after 30 days).
-- Children first, so no foreign key is left pointing at a dropped table.
PRAGMA defer_foreign_keys = ON;
DROP TABLE IF EXISTS VoteAlerts;
DROP TABLE IF EXISTS VoteTotals;
DROP TABLE IF EXISTS TakedownNotices;
DROP TABLE IF EXISTS RateLimits;
DROP TABLE IF EXISTS AuthChallenges;
DROP TABLE IF EXISTS UserIdentities;
DROP TABLE IF EXISTS UserPasskeys;
DROP TABLE IF EXISTS ModerationReports;
DROP TABLE IF EXISTS Attachments;
DROP TABLE IF EXISTS Comments;
DROP TABLE IF EXISTS SocialPosts;
DROP TABLE IF EXISTS Communities;
DROP TABLE IF EXISTS Reactions;
DROP TABLE IF EXISTS ListItems;
DROP TABLE IF EXISTS Lists;
DROP TABLE IF EXISTS Feedback;
DROP TABLE IF EXISTS AuditEvents;
DROP TABLE IF EXISTS Sessions;
DROP TABLE IF EXISTS Profiles;
DROP TABLE IF EXISTS Users;
ALTER TABLE legacy_sessions RENAME TO sessions;
ALTER TABLE legacy_users RENAME TO users;

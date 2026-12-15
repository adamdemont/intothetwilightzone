-- Removes the old fan-account tables that migration 0003 copied into the commons tables (decision 0025).
-- Adam, 2026-12-15 13:37 UTC: drop them now rather than after 30 days. Every count matched after 0003 (his
-- before/after screenshots), and Cloudflare D1 Time Travel keeps 30 days of history in any case.
-- Children first, so no foreign key points at a dropped table.
PRAGMA defer_foreign_keys = ON;
DROP TABLE IF EXISTS vote_alerts;
DROP TABLE IF EXISTS vote_totals;
DROP TABLE IF EXISTS votes;
DROP TABLE IF EXISTS takedowns;
DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS posts;
DROP TABLE IF EXISTS topics;
DROP TABLE IF EXISTS forum_categories;
DROP TABLE IF EXISTS uploads;
DROP TABLE IF EXISTS suggestions;
DROP TABLE IF EXISTS list_items;
DROP TABLE IF EXISTS rate_limits;
DROP TABLE IF EXISTS challenges;
DROP TABLE IF EXISTS identities;
DROP TABLE IF EXISTS passkeys;
DROP TABLE IF EXISTS legacy_sessions;
DROP TABLE IF EXISTS legacy_users;

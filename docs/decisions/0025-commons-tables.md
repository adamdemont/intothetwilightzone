# 0025 Use commons tables for the fan-account database

**Date:** 2026-12-15. **Decided by:** Adam (asked for commons tables "instead of hand-built tables" wherever commons
covers them, and approved the plan and all 11 recommended answers on 2026-12-15); Claude made the table-by-table
choices. Plan and switch-over steps: docs/plans/commons-tables-2026-12-15.md.

## Decision

The fan-account database (Cloudflare D1) uses copies of Adam's commons tables (github.com/adamdemont/commons, v1.0.0),
made with `commons add` and listed in `commons.json`. Migration 0003 creates them beside the old tables and copies
every row, keeping each old text ID in **LegacyID** so old links and sessions keep working.

| Old table | Now | Kind |
| --- | --- | --- |
| users | Users + Profiles | commons (Email optional, Moderator role, Passkey provider, WebAuthnUserID) |
| sessions | Sessions | commons (+ SessionHash, ExpiresAt: only a hash of the cookie is kept) |
| list_items | Lists + ListItems | commons (five lists per member; + ListKey, EntityKey) |
| votes | Reactions | commons (Up or Down, one per member per record; + EntityKey) |
| suggestions | Feedback | commons (+ Title, Sources, WantsCredit, review columns) |
| uploads | Attachments | commons (+ Kind, Rights, License, Body, LinkURL, Status, review columns) |
| forum_categories, topics, posts | Communities, SocialPosts, Comments | commons (+ Status, IsLocked, PostCount, EditedAt) |
| reports | ModerationReports | commons (+ LegacyTargetID) |
| audit_log | AuditEvents | commons (+ EntityKey, Note) |
| passkeys, identities, challenges, rate_limits | UserPasskeys, UserIdentities, AuthChallenges, RateLimits | site's own (commons has none) |
| takedowns | TakedownNotices | site's own (copyright notices) |
| vote_totals, vote_alerts | VoteTotals, VoteAlerts | site's own (cache and Adam's below-zero review) |

- Records that live in files (episodes, people...) are linked by a text **EntityKey**, the same key as
  data/review/decisions.json; commons' numeric EntityID stays empty for them.
- Times are UTC text (`YYYY-MM-DD HH:MM:SS.SSS`); the API still sends milliseconds, so pages did not change.
- Status words are stored capitalized as commons does (Active, Pending, Open) and sent to pages in lower case.
- The content records stay YAML in the repository; only their keys and names line up with commons (plan steps 3-4).
- The old tables stay, unchanged (users and sessions renamed legacy_*), for 30 days, then migration 0004 drops them.
- Edits to the copied tables are marked "Site:" in the migration. Commons itself is never edited from this project;
  what it is missing is listed for Adam in the plan.

## Why

Adam's apps share one set of table names and conventions, so the same code, queries and knowledge carry between
them. The site's tables held the same things under different names.

## Set aside

- **Content records in the database.** They are reviewed in pull requests, checked by CI and built into static
  pages; a database would replace all of that and add a running cost.
- **commons as an npm dependency.** The repository is private, so `npm ci` would fail in CI and the Cloudflare build.
- **UserSettings for the one setting (show favorites).** It is a profile option; a column on Profiles is simpler.
- **Keeping fan features read-only on the old tables during the switch.** A short pause is simpler and writes nothing.
- **A Cloudflare API token in GitHub so CI applies migrations.** A change to Adam's account setup; the console paste
  works and needs no new access.

## Amended 2026-12-15 (commons 1.12.1)

The site's own sign-in tables now follow commons: UserPasskeys, UserIdentities, AuthChallenges (only a SHA-256 hash of
each challenge is stored) and RateLimits, and copyright notices live in commons' TakedownRequests. The backup tables are
dropped. Users is kept as it is rather than rebuilt (see docs/plans/commons-tables-2026-12-15.md).

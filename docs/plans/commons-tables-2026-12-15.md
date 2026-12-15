# Move the fan-account database onto commons tables

**Date:** 2026-12-15. **Approved by Adam:** his request of 2026-12-15 04:25 UTC to use his shared commons repository
(github.com/adamdemont/commons) "instead of hand-built tables" wherever it covers them (audit, then plan and
questions, then small steps after his approval), and his answer at 04:35 UTC, "You are an expert. Do as you see fit
in a logical, dynamic, concise manner", which approved the plan and the recommended answer to all 11 questions on
the audit page (https://claude.ai/artifact/6iwktg4Fx8aRMVT6JsCJbf). Decision record: 0025.

His rules for this work: never edit commons from this project (list what it is missing instead); prefer commons
tables and names, and build site tables only for what is truly unique to the site; never store secrets (last four
only); American English, PascalCase, ID/CreatedAt/UpdatedAt and UTC times, as commons does.

## The answers (all as recommended)

1. Only the live database (Cloudflare D1) moves now. The ~7,170 content records stay YAML in the repository.
2. Whole-number IDs, with each old text ID kept in a LegacyID column.
3. Records in files are linked with a text EntityKey column (`episodes/1959/walking-distance`).
4. Votes are commons Reactions (Up or Down), one per member per record. Totals and alerts stay site tables.
5. The five member lists are commons Lists (one of each per member) and ListItems.
6. Forums: sections are Communities, topics are SocialPosts, replies are Comments.
7. Users.Email is optional in the site's copy (passkey-only members have none).
8. Moderator is added to the role options.
9. Sessions keep only a SHA-256 hash of the sign-in cookie.
10. Adam pastes one migration into the D1 console; fan features pause for the few minutes in between.
11. The site's menu groups and categories stay as they are.

## Steps (one pull request each)

1. **Tables and code** (this pull request). `commons add` (run from a clone of commons) for Users, Profiles,
   Sessions, AuditEvents, Feedback, Lists, ListItems, Reactions, Communities, SocialPosts, Comments, Attachments and
   ModerationReports, recorded in `commons.json`; the generated SQL became `migrations/0003_commons_accounts.sql`,
   edited where the site needs more (each edit marked "Site:"), plus the site's own tables in PascalCase:
   UserPasskeys, UserIdentities, AuthChallenges, RateLimits, TakedownNotices, VoteTotals, VoteAlerts. The same file
   copies every row. All of `server/*.ts` reads and writes the new tables; the API the pages use does not change.
2. **Switch-over with Adam** (about 15 minutes): merge, wait for the deploy, paste
   `migrations/console/0003_commons_accounts.sql` into the D1 console, check counts and sign-in, lists and votes.
   Steps for Adam: "Switch-over" below.
3. **Commons place keys** on the 75 real-world places (`place_key`, the town or city each is in), from
   data.adamdemont.com. Cloud sessions cannot reach that host, so `.github/workflows/place-keys.yml` runs
   `scripts/place-keys.mjs` in GitHub Actions and commits the keys to the pull request's branch (coordinator,
   2026-12-15 05:04 UTC: use the Action rather than wait on a network change). A key is written only when a town of
   exactly the record's city name lies within 25 miles of the record's position; the rest are listed in the run
   summary, never guessed. Built in the same pull request as step 1 (this thread works on one branch). Nothing on the
   pages changes yet.
4. **Wikidata keys** (`ids.wikidata`): 1,288 people already had one. `scripts/wikidata-keys.mjs` adds the rest where
   a record links its own Wikipedia article (`links.wikipedia`), reading the Wikidata item Wikipedia itself records
   for that article; run by `.github/workflows/wikidata-keys.yml` and committed to the pull request's branch. Skipped
   and listed, never guessed: lists, sections, disambiguation pages, and articles whose title does not name the record
   (a parent body or a building). An existing ID that disagrees with its link is reported, not changed. Commons keys
   follow from the ID (`person:wd<QID>`), so the site stores only the ID.
5. **Remove the legacy tables** (migration 0004) after 30 days, mid-January 2027, once nothing has needed them.

## Acceptance checks (step 1)

- [x] `npm run check:server`: the server type-checks; the console files match the migrations; and
  `scripts/check-migrations.mjs` passes: every migration applies to an empty database, a database filled with old
  rows (passkey-only member, suspended member, deleted members' posts, a report on a deleted target) copies with
  equal counts and values in 50 checks, a second paste of 0003 stops at its first line and changes nothing, and the
  undo file restores the old schema and rows exactly.
- [x] On a local D1 holding old-style members and sessions, pasting the one-line console file runs cleanly and the
  same old sign-in cookies still work afterwards.
- [x] `scripts/e2e/votes-api.mjs` (41 checks) and the new `scripts/e2e/accounts-api.mjs` (59 checks: profile, lists,
  suggestions, contributions, forums with held posts, reports, moderator roles, log, copyright notices, export,
  delete) pass both on a fresh database and on one moved from old tables; `votes-ui.cjs` passes (axe clean).
- [x] Email-link sign-up and sign-in, and passkey sign-up and sign-in (Chromium virtual authenticator), work.
- [x] Before 0003 is pasted, the new code shows fan features as "being upgraded" (503) and writes nothing.
- [x] Place keys: the Action's run summary lists every key found and every place left without one, with a reason.
- [x] After the switch-over (2026-12-15 09:56 UTC): row counts match (Adam's before and after screenshots: 1 member,
  1 passkey, 1 list item, 1 vote, 1 topic, 1 post), Adam's profile and forum post read live, and he confirmed a list tick saved.
- [x] Every CI check passed on PR #201 before the merge.

## Switch-over (Adam, with Claude watching)

1. Write down the time (UTC). D1 keeps 30 days of history (Time Travel), so the database can be restored to that
   minute if ever needed.
2. Cloudflare dashboard → **Storage & databases** → **D1 SQL database** → `intothetwilightzone` → **Console**. Paste
   the "before" count query Claude gives you, **Execute**, and send a screenshot.
3. Claude merges the pull request. Wait for **Workers & Pages** → `intothetwilightzone-preview` → **Deployments** to
   show the new Production deployment as **Success** (Claude also checks; from then fan features say "being
   upgraded").
4. Back in the D1 **Console**, open `migrations/console/0003_commons_accounts.sql` on GitHub → **Raw** → select all,
   copy, paste, **Execute**. It should end with "executed successfully".
5. Paste the "after" count query, **Execute**, send a screenshot. Claude compares the counts.
6. Sign in on the site and tick something on a list; Claude checks votes and the forums.

If anything is wrong: **Deployments** → the deployment before → **⋯** → **Rollback to this deployment**, then paste
`migrations/console/undo-0003_commons_accounts.sql` in the console. The old tables were never changed, so the site is
exactly as before (anything fans did in between on the new tables is lost).

## Decided here (Adam reviews later)

- **commons is not an npm dependency.** It is a private repository, so `npm install -D github:adamdemont/commons`
  would make `npm ci` fail in GitHub Actions and in the Cloudflare build (neither can read it). The CLI was run from a
  read-only clone; `commons.json` records the tables and version (1.0.0) as `npx commons diff` expects.
- **ShowFavorites is a Profiles column** rather than a UserSettings row: it is the one setting the site has, and a
  public-profile option belongs with the profile.
- **The old `users` and `sessions` tables are renamed `legacy_users` and `legacy_sessions`** at the start of 0003,
  because SQLite table names ignore case and would collide with Users and Sessions. Every other old table keeps its
  name. All stay for 30 days.
- **Fan features pause** (503 "being upgraded") from the deploy until the paste, rather than run read-only on the old
  tables: simpler, and nothing can be written to a table that is about to be copied.
- **IsEmailVerified** (true or false) instead of a verified-at time, because the old table never recorded when.
- AuthProvider on Users is the member's first linked provider, else Email, else Passkey (commons gains Passkey).
- Sign-in challenges and rate-limit counters are not copied: they expire within minutes.
- The tests' homages page moved in the 2026-12-10 reorganization; `votes-ui.cjs` now uses a long episode page.

## Waiting on Adam

- Commons gaps for him to add there (below).

## Missing from commons (for Adam to add there)

1. A passkeys table (credential public keys). 2. Several sign-in methods per user. 3. Optional Users.Email.
4. A text EntityKey on Content tables (records that live in files). 5. Rate limits. 6. One-time sign-in challenges.
7. SessionHash and ExpiresAt on Sessions. 8. Copyright (DMCA) notices. 9. Sources and citations. 10. Rights on
links and attachments. 11. More work types (Short Story, Radio Series and Episode, Artwork, Article or Essay,
Interview, Speech, Teleplay, Music Video). 12. More work relations (Homage, Parody, Reference, Inspired By, Easter Egg,
Quotation, Compared To). 13. Quotations. 14. Archival holdings. 15. People biography and an Organizations type.
16. Editions and releases for video and audio. Also seen while building: 17. a Moderator role; 18. Passkey as an
AuthProvider; 19. Status, IsLocked, PostCount and LastPostAt on SocialPosts; 20. Status and EditedAt on Comments;
21. one Reaction per user per record as an option (a unique rule).

## Found, for later

- Wikidata IDs (2026-12-15, PR #202): 251 added. The first run gave 3 1985 segments one ID because their links redirect
  to a section of the episode list; it was reverted, and links that redirect to a list or a section now get no ID
  (90 records, mostly 1985 segments with no article of their own). 9 records link an article about something else by
  name (Calisphere -> California Digital Library, Bundy Museum -> Harlow E. Bundy House, three people under fuller or
  shorter names): listed in the run summary for a check by hand. films/monsters-1988 shares its ID with films/monsters
  and is already marked as its duplicate.

- Place keys (2026-12-15): 73 of 75 found after the second run. Left without a key: Leyte (the API has no state of that name),
  Universal Studios' Courthouse Square (no Universal City, California, in commons; the nearest is in Texas). Toronto
  had no map position, so it got the city centre in data/fan/geo.yaml (also puts it on /map/). The Almeida Theatre
  first matched the City of London; the name check no longer drops "City of", and it was looked up again (London). Bot commits do not start CI here, so a commit of ours follows each one.

- `scripts/e2e/accounts-api.mjs` and the votes tests run by hand against `wrangler pages dev`; CI could run them.

## Follow-up, 2026-12-15 12:31 UTC: commons 1.5.1 tooling

Adam asked to run `npx -y github:adamdemont/commons init`, re-audit, run `diff`, and finish with `db:types` and
`db:check`.

- `init` added the `commons`, `db:types` and `db:check` npm scripts and the commons section of CLAUDE.md. They run
  commons with npx from GitHub, so they work on a machine signed in to GitHub, not in CI or the Cloudflare build.
- `db:types` wrote `src/db/types.ts` (row types for every table; rerun after each migration).
- `diff` (copies 1.0.0, commons 1.5.1): no changes to the tables the site copied. New tables in groups the site uses:
  Roles, Permissions, RolePermissions, UserRoles (app-platform); ExternalIDs, Citations, MediaCredits (content).
- `db:check`: the commons tables pass. All 219 errors are the old tables kept as a backup (lower-case names, no ID,
  CreatedAt or UpdatedAt); they go when migration 0004 drops them. One warning: ListItems.AddedOn is declared DATE
  (it always holds a full YYYY-MM-DD, so it sorts correctly).
- Questions sent to Adam (2026-12-15): drop the backup tables now or about 2027-01-15; skip the role and permission tables;
  keep sources, media credits and outside IDs in the YAML records rather than Citations, MediaCredits and ExternalIDs.

## Follow-up, 2026-12-15 13:37 UTC: commons 1.12.1

Adam: commons 1.12 ships the nine requests. Run `diff` and `upgrade`; add UserPasskeys, UserIdentities, AuthChallenges,
RateLimits and TakedownRequests; make Users.Email optional; rebuild the record-linked tables so EntityID is optional
(each row uses EntityID or EntityKey, not both); RateLimits.LimitKey; AuthChallenges.ChallengeHash = SHA-256 hex of the
challenge; Moderator role; Homage, Parody, Reference, Inspired By and Compared To relation types. He also said yes to all
three questions: drop the backup tables now, skip the role tables, keep sources, credits and outside IDs in YAML.

Migrations (one paste: `migrations/console/upgrade-from-0003.sql`, one transaction):
- 0004 drops the 18 backup tables (the Time Travel bookmark taken before the paste is the way back).
- 0005 (`upgrade`): EntityKey on Comments and ModerationReports, one reaction per member per record.
- 0006 renames the sign-in columns to commons' names (Name, ProviderUserID, LimitKey, ChallengeHash).
- 0007 (`rebuild`): Comments, Reactions, ListItems, Attachments, ModerationReports, AuditEvents. Users is not rebuilt.
- 0008 adds the commons columns to the four sign-in tables, turns RateLimits.WindowStart into a UTC time, and moves
  copyright notices into TakedownRequests (Open -> Received, Actioned -> Removed, Dismissed -> Rejected).

Checks: `scripts/check-migrations.mjs` seeds the old tables, applies 0003 and then 0004-0008 and proves every table
keeps its rows, no foreign key is broken and the old tables are gone. On `wrangler pages dev` with the old tables seeded,
0003 and then the one-paste upgrade applied: accounts-api (all pass), votes-api (all pass, with an alert address set),
votes-ui (all pass, axe clean), email sign-up and sign-in (a used link is refused), passkey sign-up and sign-in (AAGUID
stored). A fresh database takes all eight migrations and the all-in-one file. `db:check` is clean; `diff` is up to date.

### Decided here (Adam reviews later)

- **Users is not rebuilt.** Its Email has been optional and unique since 0003, so the result would be the same table, and
  dropping Users would empty Profiles, Sessions, Lists, UserPasskeys and UserIdentities through ON DELETE CASCADE
  (`PRAGMA defer_foreign_keys` defers checks, not cascades). The first test run proved the loss.
- **The rebuilt tables keep the site's rules from 0003**, which `rebuild` dropped: ON DELETE actions, nullable
  Attachments.EntityType, FileName and FileURL, one vote per member per record, and ListItems.AddedOn as TEXT.
- **AuthChallenges keeps a Kind column** beside Purpose, because a challenge is only accepted for the exact step it was
  made for (an OAuth state can't be used as a sign-up ticket). A challenge is marked UsedAt instead of deleted, and
  expired ones are cleared as before. Challenges in flight during the paste are cleared: anyone mid-sign-in starts again.
- **UserPasskeys keeps DeviceType**, and Transports stays a comma list (commons suggests JSON).
- **Connections stay in YAML** with their kinds mapped to WorkRelations types in docs/CONTENT_SCHEMA.md.

### For commons (Adam adds them there)

1. `rebuild` on a table that others reference (Users, Lists, Profiles) deletes the rows that point at it through ON DELETE
   CASCADE. It should refuse such a table or say so.
2. `rebuild` writes the commons table and drops the app's own edits to existing columns (UNIQUE, COLLATE NOCASE,
   ON DELETE, nullability, extra UNIQUE rules). It should keep them, or list what it drops.
3. `add` on a table the app already has writes a CREATE TABLE IF NOT EXISTS that does nothing; it should say so and point
   to `switch`. It also writes the UserIdentities index twice.
4. WorkRelations still lacks Easter Egg, Quotation and Lyric Mention (33, 2 and 7 site connections).

## Follow-up, 2026-12-15 15:20 UTC: commons 1.14.0

Commons 1.14.0 fixes the four items above. Step 1 check: the only rebuild applied live is 0007 (Comments, Reactions,
ListItems, Attachments, ModerationReports, AuditEvents); no other table references them (Comments only itself), Users was
never rebuilt, and Adam's before/after counts matched. `diff` showed no table changes; `upgrade` recorded 1.14.0 with no
migration. Users is not rebuilt (its Email is already optional and unique). Connection kinds now map to all ten
WorkRelations types (docs/CONTENT_SCHEMA.md).

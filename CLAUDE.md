# Working on IntoTheTwilightZone.com

A non-commercial fan site and living history of The Twilight Zone, built with Astro from YAML records
and deployed to Cloudflare Pages. Adam owns the site and decides what goes on it. These standards apply
to every change, by every person or Claude thread. They come from how Adam's Seymour project is run
(see "Matching the Seymour quality bar") and from Adam's own feedback on this project.

## Start here

Read `docs/charter.md` (what Adam expects, who decides what), then `docs/plan.md` (the map, what is next) and `docs/log.md`
(decisions, money, tasks; never ask again for a finished one). `docs/INCLUDED.md` is everything he chose to include: none of it leaves
without his word. Update them in the same pull request as the work: a changed expectation goes in the charter at once, a finished step
in the plan, a decision or a task in the log. `docs/archive/` is history, not instructions. This repository is public: no private detail about Adam goes in it.

## Adam's rules for the content

- **Document everything** even remotely related to The Twilight Zone, Rod Serling or Night Gallery. Never
  drop a record: tag its relevance (core, related, tangential) and let Adam include or exclude it.
- **A reason on every record.** Anything Adam decides on says how it connects to the show, its tier and why,
  a recommendation and why, and a source link (`npm run assess`, `data/review/assessments.json`).
- **Never invent facts.** Every fact carries a source. An inference is labelled as one. If you cannot
  verify something, leave it out and say so.
- **Media and content are never categories.** Reviews, interviews, ads, archival holdings, quotes, links,
  documents and clips attach to the records they are about and are gathered in the Media Library (/media/).
- **Navigation:** Adam's menu, seven groups in this order: Discover, View, Listen, Read, Play, Collect, Legacy.
  docs/INFORMATION_ARCHITECTURE.md is the spec: what each holds, and where a record goes.
- **Official vs unofficial:** each category shows official items and "unofficial and inspired" ones on
  separate shelves (`isOfficial()` in src/lib/taxonomy.mjs; a record's `official:` overrides).
- **A to Z everywhere**, ignoring a leading The, A or An. Chronological only where order is the point.
- **Credit where credit is due** for everything: every record, image, quote, link and fact names its creator,
  its rights holder and its source (author and publication), and credits the researchers and fans who
  contributed. Every category plan has a "Blessing-ready" section: the aim is a site CBS/Paramount and the
  Serling family would gladly point fans to.
- **Copyright:** copyrighted media is linked, never copied. Only public-domain or CC files are hosted.
- **No money** is made from the site: no ads, no affiliate links, no sponsorships.
- **Where to watch** on every series, show, film and episode page, and once beside a show's name in lists
  (`data/fan/watch.yaml`, `WhereToWatch`; decision 0003). **Links** to other sites open in a new tab, links within the
  site in the same tab (applied at build by integrations/external-links.mjs, enforced by `npm run check:site`).
- New categories may be added but are flagged `new` so Adam can remove them.
- **Adding pages:** `npm run new -- records.yaml` writes a record, its publish decision and its reason; `npm run new -- blog "Title"`
  starts a draft post in `src/content/blog/` (`draft: false` publishes it, only on Adam's word); `npm run new -- review 1959/walking-distance` starts a review (docs/REVIEW_TEMPLATE.md). A pull request that changes only
  records, posts, review data or documents skips the browser checks; they still run on `main`.
- A record shows only when `data/review/decisions.json` says `include`. Claude includes anything with a source and a reason (Adam,
  2026-11-23); only Adam removes. Renaming a record id orphans its decision: carry the key over. Marking a record `duplicate_of` hides
  its links: point them at the record that stays.

## How we work

1. **Plan before building.** Anything bigger than a fix gets `docs/plans/<name>.md` first: the date, what
   Adam approved, the steps (one pull request each), pass/fail acceptance checks, and three running lists:
   *Decided here (Adam reviews later)*, *Waiting on Adam*, *Found, for later*. Anything found mid-work goes
   on the last list instead of being slipped in.
2. **Show it.** A new look, a brand change or a moved menu goes to Adam as a clickable preview before it is built. Smaller layouts
   are shown with pictures when they land (charter, working rule 2).
3. **Verify before replying.** A reply about finished work says what was checked and how: the CI result,
   which pages were viewed, screenshots at 320 px and 1440 px. If something wasn't checked, say so.
4. **Review before asking for a merge.** Self-review against the plan's acceptance checks; larger changes
   get an independent second read. Merge once every check passes; what needs his yes first is in the charter, "Stop and ask".
5. **Write it up.** Every merge adds a plain-words entry to `docs/releases.md`: what a visitor can now do,
   then "Known not to work yet". New decisions get a numbered record in `docs/decisions/`.
6. **One source of truth per topic.** Structure: docs/INFORMATION_ARCHITECTURE.md. Rules: docs/decisions/.
   Looks: design/tokens.json. Schema: docs/CONTENT_SCHEMA.md and src/content.config.ts. When a document and
   the site disagree, fix both in the same pull request.
7. **Few parallel stacks.** At most two open pull-request stacks; a stack reaches `main` within days.
   Branch from `main`, target `main`.

## Checks (CI runs all of these on every pull request; run them locally first)

| Command | What must be true |
|---|---|
| `npm run check:data` | People files are named for their slug; every record has a decision and every decision a record; no link points at a duplicate; duplicate_of targets exist; no two records share a title, year and maker; every record has a source; our own prose uses American spelling and month-first dates |
| `npm run tokens -- --check` | Every text color pair meets 4.5:1 contrast and every control border 3:1, in every theme |
| `npm run build` and `npm run build:preview` | The schema accepts every record (public and preview modes) |
| `npm run check:site` | External links open in a new tab and internal ones do not; every included record shows; no broken internal links, no duplicate page titles, one h1 and a description per page, headings that never skip a level, no repeated roles, no computer-style dates (2026-12-24) in the text, no page over 1.5 MB (300 KB is the target); every style and script file is named with its current fingerprint |
| `npm run check:a11y` | axe-core finds no WCAG 2.2 AA violations on one page of every type in the 1959 and 2019 themes, and on a sample in the other three; at 320 x 640 nothing scrolls sideways or runs past the right edge and the h1 starts in the top third, also with wider text spacing on a sample; on a slow phone connection no sample page shifts its layout by more than 0.1 |
| `npm run check:play` | The marathon planner ends its chosen episode at midnight and its link reopens the same program; the guessing game scores and keeps the day; the echoes page shows every work with a reason; search puts the episode or person itself first; the pictures table loads all its rows; a person links to each kind of work and a type's table names the parts; the vote buttons show before their counts; the Motion switch, the changing room, the story openings and the five opening animations work |
| `npm run check:csp` | Under the enforced security policy, one page of every type, search and the players work, and an injected script is blocked. New outside players or services must be added in `integrations/security-policy.mjs`; no inline event attributes (`onclick="..."`) |
| `npm run check:live` | Not in every run: on a pull request that touches the policy, a dozen pages of the live site carry the headers and meet nothing unexpected |

## Design system

- Colors, type, spacing and radii live in `design/tokens.json`; `npm run tokens` writes `public/tokens.css`.
  Never write a raw color in a stylesheet or template: add a token.
- Brand: the door-of-light mark (`BrandDoor`, decision 0021) beside the name in Linden Hill, drawn in theme tokens so
  it takes each era's colours. Tab icons and the default share picture come from `npm run brand`.
- Motion (decision 0027): `public/zone.js`, `src/components/zone/`. It follows the device's setting, and nothing is borrowed from
  the shows. The switch's class is `still` on `<html>`. The site has no sound of its own: Adam removed it on 2026-12-25.
- Calm pages (decision 0029): the text comes first. Moving or patterned backgrounds only on the home page; a table opens with search,
  sort and one Filters button; a record page opens with its name, one picture and what it is about. Add nothing above that.
- Opening animation (decision 0028): `public/intro.js`, on the home page only, one per theme, under three seconds, silent, once a visit,
  ended by any key or touch. `/?intro=1985` replays one.
- Themes: five only, one per era, all dark, in the header's Theme menu: 1959 series (the default for everyone),
  1983 movie, 1985 series, 2002 series and 2019 series, each drawn from its era's key art
  (decisions 0010 and 0014). They evoke an era by palette, type and texture only, never the shows' logos, title
  designs or art, and pass the same contrast checks. Printing uses dark ink on white paper (`print` in the tokens).
- Type: h1 and h2 take the theme's display face; h3 and smaller are Jost 600 in every theme (Adam, 2026-11-27).
  Linden Hill for headings and the brand (1959, 2019; standing in for Bernhard Modern) with Lexend Giga labels
  (for Venus Extended); IM Fell English (1983); IM Fell Double Pica (1985, for Caslon Antique); Cinzel (2002); Jost
  for text and interface; Courier Prime for narration and teleplay excerpts. All self-hosted in `public/fonts/` (SIL
  Open Font License); the commercial faces Adam named need a web licence before they can be hosted.
- Every record page starts with `RecordHeader` (type label, context, title, actions bar); every grid uses
  `.card`; facts use `dl.facts`; connections use `.tz-link`. See the comments at the top of public/site.css.
- Record page titles come from `src/lib/titles.ts`, which adds type and context so no two pages share a title.

## Shared files

- `src/lib/site-links.ts` holds the utility bar and footer links. Add links there, not in the layout.
- `public/account.css`, `public/account.js` and `src/components/AccountSlot.astro` belong to the fan accounts
  work. Record pages carry an empty `.record-actions[data-record-key]` for its buttons.
- The deploy is described in docs/DEPLOY.md. Never change DNS or the apex domain without Adam's go-ahead.

<!-- commons:start -->
## Database: commons

This app's tables come from Adam's shared library, **commons** (github.com/adamdemont/commons), and are the app's
own copies. Run commons with `npm run commons -- <command>` (it uses `npx -y github:adamdemont/commons`; never add commons to package.json
dependencies, because CI and Cloudflare builds can't fetch the private repo).

- **Commons first.** Before writing a new table, search: `npm run commons -- list <word>` and `show <Table>`.
  Copy with `add <Table>` (it brings only required tables; optional links arrive when their tables do).
  Only tables that are truly unique to this app are written by hand, following the same conventions.
- **Migrations are append-only.** Commons writes numbered files into `migrations/`. Edit a new file before it's
  applied if the app needs something different; after that, change tables only with new migrations.
- **Stay current.** `npm run commons -- diff` shows what commons improved since the app copied its tables;
  `upgrade` writes the migration. `commons.json` records what came from commons; don't edit it by hand.
- **Standard lists** (languages, currencies, units, topics, NAICS industries, SOC job titles, CIP subjects, genres,
  airports) load with their tables; `seed <Table>` loads one into a table the app already has. Row IDs never change.
- **Categories:** `categories career education …` fills Categories from the standard topic lists.
- **Places** (countries, states, counties, cities, ZIP codes, metro areas, time zones, holidays) come from the API at
  https://data.adamdemont.com (`/places/search`, `/places/resolve` with up to 1,000 refs per POST, `/places/near`,
  `/places/holidays`). Don't build place lists; `places-client` writes a typed client.
- **Conventions:** PascalCase tables and columns; ID, CreatedAt, UpdatedAt on every table; UTC DATETIMEs; IANA time
  zones; imperial units; codes as TEXT; DATE columns hold 1985, 1985-09 or 1985-09-09; under 100 columns per table.
  Never store secrets (passwords, full card, account or ID numbers, keys): last four characters only.
- After changing migrations: `npm run db:types` (typed rows) and `npm run db:check` (conventions).
<!-- commons:end -->

## Costs (Adam, 2026-12-15, after a ~$200 D1 bill elsewhere)

- Dev, tests and CI use local resources only (`wrangler pages dev`, `wrangler d1 ... --local`). Never `--remote`.
- Never bulk-import or reload tables in the live D1.
- Places data comes from the data.adamdemont.com API (static files) or a commons release's places.sqlite, never a D1 load.
- Before any migration is applied to the live database (Adam's console paste) or anything is added that could cost money,
  tell Adam what it writes (tables and rough row counts) and the estimated cost, and wait for his OK. Apply it with
  `--local` first and check the row counts. A commons `rebuild` writes every row of the rebuilt tables about three times.

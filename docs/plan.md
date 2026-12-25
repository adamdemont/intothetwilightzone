# Plan: IntoTheTwilightZone.com

The whole map, what is done, and what comes next. Written 2026-12-24. Read [charter.md](charter.md) first.
The detailed structure is [INFORMATION_ARCHITECTURE.md](INFORMATION_ARCHITECTURE.md); each module's own design is the plan
linked in the table below. This file is the index and the status.

**In this project's words:** a grouping is a menu group; a module is a category; a table is a record type
(src/content.config.ts) or a database table (migrations/); a column is a field on it.

## Where the project stands

Measured on 2026-12-24 from `main` (432289e), a fresh public build, and the live build at the project's pages.dev address.

| Phase | Finished? | Evidence |
|---|---|---|
| 0 Charter | **Now** | charter.md. Accepted by Adam 2026-12-24. |
| 1 Framework | Yes | Seven groups approved by Adam (decisions 0015, 0018), reorganized 0022. No two modules do the same job except Community and Contribute (module T4). |
| 2 Deep design | Mostly | Every category has a plan. The five modules in "Next" had none that was current; their sheets are below. |
| 3 Prototype | Yes | Approved previews, then the live site. |
| 4 Foundation | Yes, with two gaps | Checks, themes, data model and accounts work. Gap: security headers (T2). Room for files (T1) was made on 2026-12-24. |
| 5 Build | Mostly | 7,136 records published. Thin people pages are the main gap (D1). |
| 6 Connect and polish | Mostly | 7,981 HTML files, 0 broken internal links, 0 duplicate titles. |
| 7 Harden | Mostly | T1 and T2 are done. The five priority account checks came back fine on 2026-12-24; the rest are optional. |
| 8 Ready for people | **No** | The exit checks at the end of this file. |
| 9 Launch and rounds | Live since 2026-11-28 | Rounds continue under this plan. |

### What the numbers say

- **Files: 17,859 of the 20,000 (10,745 since T1) that Cloudflare Pages allows on the free plan**
  ([limits](https://developers.cloudflare.com/pages/platform/limits/)). Past 20,000 the site can't deploy. A new record costs
  2 files (its page and its search entry), or 4 with a picture, so there was room for only about 500 to 1,000 more
  records. 43% of the files were search entries.
- **People: 2,727 pages.** 1,368 of the 1,838 researched records are under 80 words. Another 889 pages have no record:
  they are built from cast and crew lists and hold only name, role and credit.
- **Three pages over the 300 KB target:** /credits/images/ (1,090 KB), /media/images/ (777 KB), /series/1959/ (346 KB).
- **The ten forums are almost empty.**
- **Library alerts:** `npm audit` lists 5 (2 high) under Astro's picture optimizer. It runs only while building, on our own
  files, so visitors aren't exposed. No fixed version exists yet; the suggested "fix" is a downgrade. Recheck monthly.

## Modules

**Complete** = its plan's acceptance checks passed and what is left has a stated reason. "Left" lists real gaps only.

| Grouping | Module | Design | State | Left |
|---|---|---|---|---|
| Discover | People | [people-depth](plans/people-depth-2026-12-11.md) | In progress | Module D1 below |
| | Characters | [three rounds](plans/three-research-rounds-2026-11-24.md) | Complete | Characters of 16 original radio stories (no cast lists) |
| | Places | [visit](plans/research-visit.md), [overnight](plans/overnight-media-places-2026-11-30.md) | Complete | 13 locations rest on one fan source |
| | Events | [attend](plans/research-attend.md) | Complete | Yearly events need adding each year |
| | Organizations | [meet](plans/research-meet.md) | Complete | |
| | Sources | [explore framework](plans/explore-framework-2026-11-28.md) | Complete | Adam's blog, once it exists |
| View | Television | [television](plans/research-television.md) | Complete | More "Not filmed" Night Gallery stories, if a source we can read names them; one is listed |
| | Movies | [movies](plans/research-movies.md) | Complete |  |
| | Stage | [stage](plans/research-stage.md) | Complete | |
| | Artwork | [artwork](plans/research-artwork.md) | Complete | About 60 paintings named only in a print book |
| Listen | Music | [music](plans/research-music.md) | Complete | 38 songs not confirmed, labelled so |
| | Radio | [casts](plans/radio-casts-2026-12-04.md) | Complete | 83 episodes with no cast list we can read |
| | Podcasts | [podcasts](plans/research-podcasts.md) | Complete | |
| | Lectures | [lectures](plans/research-lectures.md) | Complete | |
| Read | Articles | [articles](plans/research-articles.md) | Complete | LA Times and NY Times articles need Adam's browser |
| | Books | [books](plans/research-books.md) | Complete | |
| | Comics | [comics](plans/research-comics.md) | Complete | |
| | Essays | [essays](plans/research-essays.md) | Complete | |
| | Magazines | [magazines](plans/research-magazines.md) | Complete | 17 cover artists unknown |
| | Scripts, Short stories | [scripts](plans/research-scripts.md), [short stories](plans/research-short-stories.md) | Complete | |
| Play | Games | [games](plans/research-games.md) | Complete | 17 games rest on one source, each says why |
| Collect | Everything to own | [second pass](plans/collect-second-pass-2026-12-04.md) | Complete | Undated releases with no non-shop source |
| Legacy | Everything it inspired | [discover](plans/research-discover.md) | Complete | About 200 links are fan-noted, labelled so |
| Trust and members | Accounts, lists, votes | [accounts](plans/fan-accounts.md), [votes](plans/fan-votes.md) | Complete | |
| | Community and Contribute | none | Two pages, one job | Module T4 below |
| | How we source, corrections | T3 below | Complete | |
| | Room and protection | none | Gaps | Modules T1, T2 below |

## Next, in this order (agreed 2026-12-24)

| # | Module | Why now | Size |
|---|---|---|---|
| 1 | **T1 Room to grow** | Built 2026-12-24 | Done |
| 2 | **T2 Security headers** | Built and enforced 2026-12-24 | Done |
| 3 | **T3 How we source, and corrections** | The page a rights holder would read first. | Built 2026-12-24 |
| 4 | **T4 One Community page** | Approved 2026-12-10; ten empty forums look abandoned. Built 2026-12-24 under Adam's go-ahead for what the experts decide (he had skipped the mockup card that morning). | 1 pull request |
| 5 | **D1 People in depth** | The biggest content gap. | Batches of about 40 people |
| 6 | **P1 Play, second pass** | Built 2026-12-24: availability on all 17 licensed games, second sources or a stated reason for the rest. `ages`, `contents` and `playtime` were left out: the details already hold them. | Done |
| 7 | **R1 to R6 Expert rounds** | Adam, 2026-12-24: cover the whole franchise and all it influenced, and make each section worth playing with. R1 runs beside D1. | 6 rounds |
| 8 | **R7 onward: score, fix, score again** | Adam, 2026-12-24: keep going until the vast majority of the experts are satisfied. Scorecard and rule in [rounds.md](rounds.md), R7. | Met 2026-12-24: 16 of 18 seats score 8 or more, none under 6 |

Fitted in alongside, all done by 2026-12-25: a published source or a plain label for every record that rested only on Adam's spreadsheets, a "Not filmed" section for Night Gallery, no page over the 300 KB target, and the vote buttons shown while their counts load. Done 2026-12-24: American spelling throughout, kept by `check:data`.

## Expert teams

Viewpoints taken on in turn while designing and reviewing. They are not real people, and nothing here is professional
advice; a lawyer should confirm anything legal before it is relied on.

**Core team, once per grouping:** information architect for large reference sites; editorial designer (type-led, dark
interfaces); accessibility specialist (WCAG 2.2, screen readers); Astro and Cloudflare Pages developer; SQLite/D1 data
developer; application security and privacy engineer (passkeys, content security policy); Pagefind search engineer; rights
and licensing specialist (link-only media, Commons licenses); plain-language editor; search specialist for entity-heavy sites.

| Grouping | Team | Access expert |
|---|---|---|
| Discover | Biographical dictionary editor (evidence for dates, namesakes); television credits researcher (guild credits, uncredited roles); Binghamton local historian; authority-file librarian (Library of Congress names, Wikidata) | Public librarian helping people who can't read small type or don't know a name's spelling |
| View | Television archivist (air dates, production numbers, syndication cuts); anthology-era historian (live drama, sponsors); home-video restoration producer; stage licensing agent | Captioning advocate: which releases have captions, what can be seen free |
| Listen | Film-music discographer (cue sheets, matrix numbers); radio drama producer; sample-clearance researcher; podcast archivist | Transcript advocate for deaf listeners |
| Read | Bibliographer (editions, printings, ISFDB); Grand Comics Database indexer; periodicals librarian; short-fiction rights researcher | School librarian: free and library copies before shops |
| Play | See P1 | See P1 |
| Collect | Toy and prop catalog editor; auction-house specialist (provenance, replicas); licensing manager; home-video cataloger | Collector on a small budget: what is still sold, what is a reissue |
| Legacy | Adaptation scholar (influence versus likeness); parody and fair-use attorney; screenwriter who cites the show; fan-wiki editor | Teacher using clips in class with no budget |
| Trust and members | See T1 to T4 | Community moderator who works with older, less technical fans |

## Design sheets for what is next

**Shared by all of them.** Roles: visitor (reads everything), member (own lists, votes, posts), moderator and editor (Adam).
Every page keeps the site's checks: axe, 320 px, contrast, no layout shift over 0.1, one h1. Dates are stored in UTC.
Every step lands with the full check suite passing and an entry in releases.md. **None of the six adds a cost:** they are static pages, build steps
and checks. None writes to the live database, and any later step that would stops for Adam's yes.

### T1 Room to grow (Trust and members): built 2026-12-24

- **Job:** keep the site able to publish as records are added.
- **Team:** *static-site build engineer* (deploy limits) found that search entries, not pages, are the cheapest thing to
  shrink. *Search engineer* insisted that results stay identical. *Cloudflare cost analyst* rejected the first design, a
  function that served packed entries: each search would have used the account's metered requests. *Reliability
  engineer* asked for a check that fails before the wall is reached.
- **What it does:** Pagefind's own `--max-fragments 500` bundles 7,589 search-entry files into 475. Files fall from 17,859 to
  10,745, room for about 2,300 to 4,600 more records. `check:site` counts files, warns at 18,000 and fails at 19,500.
- **Cost:** $0. Static files only: no function, database or new service.
- **Checked:** 20 searches, old index against new: same number of results, and the first 20 of each identical in order, address
  and excerpt. The search page works at 390 and 1440 px. Trade-off: those 20 searches fetched 456 KB of entries instead
  of 117 KB, about 17 KB more a search.

### T2 Security headers (Trust and members)

- **Job:** stop a forged page, a downgraded connection or an injected script from reaching a signed-in member.
- **Team:** *web application penetration tester* (session theft through injected script) set the order: report first, then
  enforce. *Browser security engineer* (policy syntax, hashes) counted the scripts. *Incident responder* objected to adding
  preload to HSTS: it is slow to undo. *Fan with an old tablet* needs the players to keep working.
- **Features, first version:** `Strict-Transport-Security` for six months, this host only, no preload. A content security policy
  in report-only mode, checked in a real browser on one page of every type, then enforced in a second pull request once
  `npm run check:live` found nothing unexpected on the live site.
- **Measured:** 55 distinct inline scripts, two of them on every page. Those two are named by fingerprint; the other 53 move to
  files at build time (`integrations/security-policy.mjs`), because a header line holds only 2,000 characters. `npm run check:csp`
  opens 75 page types under the enforced policy, tries search and five players, and proves an injected script is blocked.
  Passkey sign-up, sign-in and voting were tried under it on a local copy. Outside origins to allow: Turnstile, plus the players the site embeds. Inline
  style attributes exist (488 in the sample), so styles keep `'unsafe-inline'`; scripts never do.
- **Records, forms:** none. **Connections:** `public/_headers`, generated by the build. A line may hold 2,000 characters.
- **States:** a blocked script shows in the browser check and fails it. No reports are collected from visitors, so the
  "no tracking" promise holds.
- **Tests:** 1. Sign in with a passkey under the enforced policy. 2. Play an embedded video and an archive recording.
  3. Inject a test script into a local page: it must not run.
- **Undo:** revert one file. HSTS stays in visitors' browsers for its term, which is safe because the site is HTTPS only.

### T3 How we source, and corrections (Trust and members)

- **Job:** show in two minutes why the site can be trusted, and what happens when it is wrong.
- **Team:** *reference-book managing editor* (errata practice) wanted corrections dated and permanent. *Studio franchise and
  licensing manager* (what makes a fan site safe to acknowledge) looks for the disclaimer, rights contact and link-only rule
  first. *Archivist* wanted source tiers named. *Fan who was once corrected wrongly* wanted reasons shown, and credit only
  with consent. *Privacy engineer*: a corrector's name appears only if they asked.
- **Features, first version:** /policy/ becomes "How we source" (same address): how a record is made, the source tiers, the three
  grades of connection already there, what is hosted and what is linked, who to write to. A new page, /corrections/: newest
  first, filter by group. A "Corrected" line on a record that has an entry. **Later:** a feed. **Out:** a public queue of
  undecided suggestions.
- **Records:** `data/corrections.yaml`. `date` (required, day), `record` (required, an existing collection/id), `was` (required,
  one line), `now` (required, one line), `source` (required, title and link), `reported_by` (optional, display name, only with
  consent), `kind` (required: fact, credit, link, rights). Unique by record, date and `now`. Checked by `check:data`.
- **Starts with** 101 entries: 85 birth and death dates from November 29, whose old values the source notes kept; nine from
  releases.md with a known old wording; and seven from the December 11 workbook. Corrections whose old wording is lost are not listed.
- **Views:** page and record line. **States:** empty filter says so. **Access:** public; written by pull request.
- **Tests:** 1. A visitor asks "says who?" about an air date and reaches its source in two steps. 2. A studio reader finds the
  rights contact from the footer in one. 3. A fan's accepted correction appears with no name when consent is absent.

### T4 One Community page (Trust and members): built 2026-12-24

- **Job:** talk to other fans, or add what you know.
- **Team:** *community manager of a small forum* (cold starts): ten empty rooms tell people to leave. *Moderator* (spam, reports)
  prefers fewer rooms. *Usability researcher*: "Contribute" and "Community" sound alike to visitors. *Older fan who avoids
  accounts*: needs an email route that isn't hidden.
- **Features, first version:** /community/ holds "Tell us something" (suggest, share your work, report a rights problem, or email
  help@) above "Talk about it". /contribute/ redirects there with its anchors; its forms keep their addresses. Three forums
  show (The original series; Everything after it; Collecting and making); the other seven are hidden, not deleted, and
  return when their topics need them. **Later:** all ten, once any forum passes 30 topics.
- **Records:** no change to tables. The list of forums shown lives in the site's code, so nothing is written to the live database.
- **States:** a post in a hidden forum stays readable at its address and in its author's account.
- **Access:** as today: anyone reads; members post; a moderator approves uploads.
- **Tests:** 1. A visitor with a correction and no account sends it from a phone. 2. An old link to /contribute/#rights lands on the
  rights form. 3. A member's existing topic still opens.

### D1 People in depth (Discover)

- **Job:** learn who someone was, what they did here, and what else to see.
- **Team:** *biographical dictionary editor*: length follows importance, so one-line parts don't get padded lives. *Television
  credits researcher*: check the role against the episode before the biography. *Obituary writer*: dates from two places
  where they disagree. *Descendant of a bit player*: a short true page is welcome, a wrong one hurts. *Living-persons policy
  editor*: career facts only.
- **What "finished" means (agreed 2026-12-24):**

| Tier | Who | A finished page has |
|---|---|---|
| A | Writers, directors, producers, composers and leading cast of the five shows (including Night Gallery) and the 1983 film | 100 to 240 words in our own words, dated timeline, two sources where they exist |
| B | Supporting cast with a published biography or obituary | 50 to 100 words, dates, one source beyond the credit |
| C | Everyone else, including the 889 credit-only names | Role, episode and source of the credit. Short on purpose, and counted as finished |

- **Progress:** batches 1 to 9 2026-12-24.
- **Order:** the original-series people still short, most credited first, then Night Gallery, 1985, 2002, 2019, then other works.
- **Records:** existing people fields; one added, `depth` (A, B or C; required once a person is reviewed). It drives the progress
  count and is never shown. A tier C page never becomes thinner than today.
- **Sources:** Wikipedia read page by page (about 100 pages an hour), obituaries, trade papers, estate pages. Nothing found:
  the page says what is known and is tier C.
- **Connections:** each role on a person's page must match the episode's cast list, both ways; `check:data` compares them.
- **States:** sources disagree: keep the record's value, name both in the source note.
- **Tests:** 1. An original-series guest star's page answers "what else were they in here?" 2. Two people with one name stay two pages.
  3. A living actor's page holds no private detail.
- **Room:** promoting a credit-only name to a record adds no files, because the page already exists.

### P1 Play, second pass (Play)

- **Job:** find a Twilight Zone game, know if it is licensed, and find out how to play it today.
- **Team:** *arcade and pinball museum curator* (machine databases, production runs, factory versus home software): give each
  digital table its platform and whether it is still sold. *Video-game preservation archivist* (delisted games, abandoned
  software): say "no longer sold" rather than leave it blank, and never link to copies. *Tabletop game cataloger* (editions, box
  variants): players, ages, contents. *Lottery and casino game historian*: instant tickets and slots are games too.
  *Studio licensing manager*: "licensed" only where a source says so. *Fan-game developer*: credit by the name they use.
- **Access expert:** *adaptive-gaming specialist*: which versions can be played free, seated, one-handed or without a headset, only
  where a source states it.
- **Correction:** the December 11 workbook called Play "never given a full plan-and-build pass". It had one, on 2026-11-24
  ([research-games.md](plans/research-games.md)). This is its second.
- **Today:** 45 games plus the site's own. 23 have a single source, 13 are low confidence, 8 have any media.
- **Features, first version:** a second source for every game, or a label that says why not; "Play it today" on every licensed
  game (official store, museum or "no longer sold", with the date checked); credits linked to People; reviews and
  trailers attached, link only. **Later:** scores for the quiz. **Out:** downloads, ROMs, box-art copies.
- **Records:** existing game fields plus `availability` (required for licensed games: on sale, free, second-hand only, venue only,
  delisted, never released), `availability_checked` (day, required with it), `availability_url` (optional, official only),
  and `ages`, `contents`, `playtime` (optional, tabletop only).
- **Views:** the one table keeps its columns; its Status column shows `availability`. Order stays A to Z.
- **Sources:** Internet Pinball Database, MobyGames, BoardGameGeek, publishers' own pages. Read and cited, not copied. Each is
  confirmed open to reading before the round starts; a source that refuses is dropped and named.
- **States:** a store link that dies turns to "delisted" after the weekly link check flags it and a person confirms.
- **Tests, walked through on the live site today:** 1. *"Where can I play the 1993 pinball now?"* The search finds the digital
  versions, but none says whether it is still sold: gap, fixed by `availability`. 2. *"Is Willy Beamish an official game?"*
  Passes: the table says nod, unofficial. 3. *"What do I need for the VR game?"* Platforms are listed; nothing says if it is
  still sold: same gap.

### R1 to R6 Expert rounds (every grouping)

Asked for by Adam, 2026-12-24: cover the whole franchise and everything it influenced, in "robust, interactive, entertaining and
informative ways", with a team of experts working round by round.

**Where coverage stands.** The menu has a home for every part of the franchise. But the plans so far grew from lists we
already had, and none asked "what is missing altogether?" A word search of all 7,173 records on 2026-12-24 found these
thin. The counts are records that mention the subject at all, so the real number is lower:

| Thin or missing | Mentions today | Where it would live |
|---|---|---|
| The show abroad: dubs, foreign titles, who aired it and when | 32, mostly foreign-language books | Television, episode pages |
| Influence outside English-language film and TV (Japan, Korea, India, Latin America) | About 20 | Legacy |
| Everyday language: "Twilight Zone" in dictionaries, news, courts, medicine and politics | Scattered, never gathered | Legacy |
| Fans: clubs, fanzines, fan films, fan fiction, conventions | 2 to 4 each | Legacy, Events |
| Teaching: lesson plans, school readers, college courses | 9 | Read |
| Online video: essays, reaction series, channels | 9 | Legacy, Media Library |
| Selling the show: original sponsors, network promotion, ratings | Sponsors are named, never told as a story | Television |
| Captions and audio description: which releases have them | 0 | Where to watch |
| Quotes about it by people it inspired | 34 | Media Library |

The table above is the count before the rounds began; what each round did about its rows is in [rounds.md](rounds.md).

**Rounds.** One expert speaks at a time; each must name something missing, wrong or dull, or be replaced by a sharper choice.
Every finding becomes a record, a fix, or a "no" with a reason in [rounds.md](rounds.md), with the round's real start and end.
| Full casts: the original series named about 4 performers an episode; its credits name about 8 | 584 of 1,265 | Episode pages |

| Round | Question | Team for the round | Ends when |
|---|---|---|---|
| **R1 The franchise** (finished 2026-12-24) | Is every official thing here? | *Television archivist* (air dates, syndication packages, marathons); *home-video cataloger* (regions, extras, captions); *licensing manager* (who was licensed, for what, when); *international television sales historian* (foreign titles, dubs, bans); *radio and theme-park historian* | Each official list we can read (series, films, radio, discs, books, comics, games, attractions, stage) is compared line by line, and each gap is filled or explained |
| **R2 What it inspired** (finished 2026-12-24) | What outside our lists owes it a debt? | *Adaptation scholar*; *world-cinema programmer* (Japan, Korea, India, Latin America); *music historian* (samples, lyrics); *games critic*; *comics editor*; *skeptical fact-checker* (influence against mere likeness) | A search in each medium and region finds nothing new worth keeping |
| **R3 Life around it** (finished 2026-12-24) | How did it enter ordinary life? | *Lexicographer* (dated first uses); *political reporter*; *middle-school English teacher*; *fan-convention organizer*; *advertising historian* | Each thin row above has records or a stated reason |
| **R4 Play with it** (finished 2026-12-24) | What can a visitor do here, not just read? | *Museum exhibit designer*; *puzzle and trivia editor*; *interaction designer*; *game designer*; *screen-reader user* | Every menu group has one thing worth doing that works on a phone, by keyboard and without an account |
| **R5 Understand it** (first pass 2026-12-24) | Does each page reward a newcomer and a scholar? | *Newcomer who has seen no episode*; *Serling scholar*; *documentary editor* (story and pace); *plain-language editor*; *teacher with no budget* | The 20 most linked pages each open with the answer and lead somewhere good |
| **R6 Fresh eyes** (first pass 2026-12-24) | What did we all miss? | A different team: *rival fan-site editor*; *studio franchise manager*; *librarian*; *lapsed fan aged 70*; *teenager on a phone* | A full pass finds nothing important; otherwise the rounds it points to run again |

- **What visitors can already do:** episode finder, quiz, six degrees, map, timeline, episode of the day, viewing paths, thumbs up and
  down, own lists. **First ideas for R4** (each shown to Adam as a mockup before it is built): plan your own New Year's
  marathon and print it; guess the episode from its opening narration, a sentence at a time; follow one theme from an
  episode to everything it inspired; a pinball and arcade "where to play" finder; today in Zone history on the home page.
- **Order:** R1 starts now, beside the people pages, because what it finds may change what comes after. R2 and R3 follow Play;
  R4 to R6 come last, once there is something complete to judge.
- **Cost:** none. Reading, records and static pages. Anything interactive runs in the visitor's browser and stores nothing on
  the server. An idea that would need the live database or a paid service stops for Adam's yes.
- **These are viewpoints taken on in turn, not real people.** Where a real professional should check something, the log says so.

## Added 2026-12-25 (Adam's message of 10:27 UTC)

- [x] Addresses of the Rod Serling Memorial Foundation and the Rod Serling Archive on their pages; the statue's was right.
- [x] Kinds of work as links, and credits first, on every person's page.
- [x] A page per type under People, Characters, Places and Organizations, real and from the stories (decision 0026).
- [x] Sights and sounds that make the site feel like an experience: Adam tried a working preview and chose all six (decision 0027).
- [x] The sound and the door removed at Adam's request (decision 0027), and a short opening animation for each theme (decision 0028).
- [x] Calmer pages after an expert round on ease of use (decision 0029, docs/rounds.md R32).

## Exit checks

The site is ready to show to the Rod Serling Memorial Foundation and, later, CBS/Paramount when:

- [x] File count under 15,000 and guarded by a check (T1).
- [x] Both headers live, sign-in and players tested under them (T2).
- [x] How we source and Corrections are public (T3).
- [x] Every tier A person is finished (D1): everyone with a published article about them has a full biography, apart from a few relatives of the makers.
- [x] No published record rests only on Adam's spreadsheets without saying so. 38 songs still do, and each page says that no published source has been found (2026-12-25).
- [x] Expert rounds have ended by the rule in rounds.md, R7: 17 of 18 seats satisfied (2026-12-25).
- [ ] Every row in log.md, "Waiting on Adam", marked **before outreach** is done.

# Log: decisions, money, tasks

Newest first. Decisions up to 2026-12-15 are in [decisions/](decisions/README.md) and are not repeated here.
What visitors gained is in [releases.md](releases.md).

## Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-26 | Adam asked to regroup and clean up the project with his updated planning process, keeping everything he chose to include. The charter, plan and structure were rewritten to match the site as it is; finished plans moved to `archive/`; [INCLUDED.md](INCLUDED.md) lists what is included, and two checks guard it. | Notes had drifted: the structure document described nine verbs, and one 47 KB plan was all finished work. |
| 2026-12-26 | Two stage productions (Binghamton University, 2014; Hole in the Wall Theater, 2008) are shown. Three game links that pointed at second copies now point at the pages visitors see. | They were recommended for inclusion in November and hidden only because no decision was written, or because the copy was hidden. |
| 2026-12-26 | The privacy page names the map's background and the outside players. | A look at what each page loads found the map asks OpenStreetMap, which the page didn't say. |
| 2026-12-26 | A new look, brand change or moved menu is previewed first; smaller layouts are shown when they land. | Two rules in the charter disagreed. This keeps both of Adam's wishes: December 1 and December 24. |
| 2026-12-24 | Adam accepted all six recommendations, on condition that no unnecessary expense follows. GitHub Actions is fine; he has set a budget. | Working freely; Dec 4 and Dec 11 workbook presets approved; order of work; people tiers; three forums (mockup first); outreach waits for the exit checks. |
| 2026-12-24 | Six expert rounds added to the plan (R1 to R6): coverage first, then interaction and clarity. | Adam asked whether the plan covers the whole franchise and all it influenced. The categories do; no step looked for what is missing altogether. |
| 2026-12-24 | Left undecided: saying on "How we source" that an AI tool helps. Not built. | Adam skipped the card. Not to be asked again unless he raises it. (The single Community page, skipped the same day, was built later: see below.) |
| 2026-12-24 | December 4 and December 11 workbook presets applied. All but eight rows were "keep as it is". Each of the eight was read against a source first: Morgan, Laird, Andrews, Becker, Cole, Carradine and the Time Element actress changed; Kathleen Kennedy's segment was confirmed. | Adam accepted every preset. |
| 2026-12-24 | The corrections log lists only changes whose old wording is known. | An entry that can't say what was wrong helps nobody and could mislead. |
| 2026-12-24 | The charter, plan and log are the starting point for every new thread. | Adam ran the project-plan process; the expectations were spread over 25 decisions, 45 plans and chat. |
| 2026-12-24 | Phases 0 to 6 count as finished except where plan.md names a gap; work resumes at hardening. | The site is live; restarting would redo approved work. |
| 2026-12-24 | Bundle the search entries at build time with Pagefind's own setting; the function first planned is dropped. | 17,859 of 20,000 files used. Saves 7,114 files with identical results. A function would have used metered requests. |
| 2026-12-24 | Backups of member data never go to GitHub's build files, as the December 11 workbook suggested. | The repository is public, so its build files can be downloaded by others; the database holds email addresses. |
| 2026-12-24 | No separate database backup until there are 25 members. | One member on 2026-12-15. Cloudflare can already restore the last 7 days on the free plan, 30 on Workers Paid ([limits](https://developers.cloudflare.com/d1/platform/limits/)); the workbook said 30 days for free, which is wrong. |
| 2026-12-24 | The "protect main" setup check (GH-2) is on hold. | The posts job saves straight to `main` several times a day; the rule as written would block it. |
| 2026-12-24 | Adam approves whatever the expert teams decide; money still needs his specific yes. Rounds go on until most experts are satisfied: at least 15 of 18 seats at 8 or more, none under 6. Met with 16 after round 17. | His message of 17:20 UTC. The scores are our own, each with its evidence in rounds.md. |
| 2026-12-24 | The single Community page was built after all (pull request 234). | The experts chose it under that approval; Adam was told and it is easy to undo. |
| 2026-12-25 | No TMDB data on the site; the token asked for on 2026-12-24 is dropped. | Its API terms (2023-10-20, pasted by Adam) forbid keeping data over 6 months, and our repository keeps its history for good; they count use on a "destination" website as commercial, and never mention donations. "Where to watch" is re-read by hand from the JustWatch page each show cites. |
| 2026-12-25 | People, Characters, Places and Organizations each get a page per type, real and from the stories ([decision 0026](decisions/0026-types-under-discover.md)). | Adam asked for the hierarchy. |
| 2026-12-25 | The site stays non-commercial; any income is earned elsewhere (Adam's choice on a decision card). | [Plan](plans/hardening-and-updates-2026-12-25.md). |

## Money

| Item | Cost | Note |
|---|---|---|
| Hosting, database, files, "I am human" check, GitHub | $0 | Limits that matter: 20,000 files and 500 builds a month |
| Domain, Bluehost plan, Microsoft 365 | Already paid by Adam | The Bluehost plan stays: it runs his other sites |
| Added by this plan | $0 | Nothing in it writes to the live database or adds a service |

**What the site can cost.** Adam was billed $222 for D1, and Cloudflare bills D1 use only on its paid Workers plan, so use past
the monthly allowance may be charged rather than stopped (inferred; his billing page would confirm it). The allowance is
10 million function requests, 25 billion rows read and 50 million rows written a month
([pricing](https://developers.cloudflare.com/workers/platform/pricing/)); pages, pictures and search are static and free
without limit. On this site only accounts, votes, lists, forums and uploads use functions or D1. Each record page view makes one
vote request, cached for signed-out readers for 60 seconds and looked up by index, so it would take on the order of
10 million page views a month to reach the first charge ($0.30 per further million requests). No scheduled job touches D1.

## Waiting on Adam

| # | Task | Needed for |
|---|---|---|
| 1 | Try the site on one real iPhone and one real Android phone (plan H2) | Ready for people |
| 2 | Invite five fans who haven't seen it (plan R1); Claude writes their tasks | Ready for people |
| 3 | The other setup checks (sheet 3 of the December 11 tasks workbook), **skipping GH-2** | Nothing; when convenient |
| 4 | Radio casts and newspaper articles that open only in his browser | Nothing; 83 radio casts, LA Times and NY Times articles |

## Finished by Adam (never ask again)

- Domain on Cloudflare, launch, redirects, Always Use HTTPS (2026-11-28)
- Copyright agent registration (2026-11-25, renew by November 2029). He decided on 2026-12-25 to spend nothing more on it; the copyright page gives dmca@ and the form. Don't raise it again
- Shared mailboxes for help and privacy (2026-12-10)
- Google, Microsoft and email sign-in; DMARC record; sitemap sent to Google and Bing (2026-11-28)
- Ko-fi page (confirmed 2026-12-01)
- Reviews of the December 2 and December 10 workbooks; the presets of the December 4 and December 11 ones (2026-12-24)
- The six questions of 2026-12-24
- Database migrations 0003 to 0008 pasted and confirmed (2026-12-15)
- Cloudflare Web Analytics turned off (2026-12-24)
- The four hardening settings (2026-12-25): rate limit on `/api/`, Dependabot alerts and security updates, the "Protect main" ruleset, and the one-time setup code removed
- The old test account deleted by Adam (2026-12-25); one account remains, his
- The review template, `docs/REVIEW_TEMPLATE.md`, approved; he will write about ten reviews a month himself once the site is fully developed, and wants no drafts kept (2026-12-25)
- Cloudflare budget alert: an email when usage charges reach $1 (2026-12-24). The new billing period began 2026-12-25 at $0, no rows written
- The five priority setup checks: domain renewal and lock, two-step sign-in and recovery codes on the main accounts, secret scanning (2026-12-24)
- Vote alerts to help@ (`VOTE_ALERT_EMAIL`), added in Cloudflare (2026-12-24)

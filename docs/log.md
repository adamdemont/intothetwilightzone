# Log: decisions, money, tasks

Newest first. Decisions up to 2026-12-15 are in [decisions/](decisions/README.md) and are not repeated here.
What visitors gained is in [releases.md](releases.md).

## Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-24 | The charter, plan and log are the starting point for every new thread. | Adam ran the project-plan process; the expectations were spread over 25 decisions, 45 plans and chat. |
| 2026-12-24 | Phases 0 to 6 count as finished except where plan.md names a gap; work resumes at hardening. | The site is live; restarting would redo approved work. |
| 2026-12-24 | Proposed: pack the search entries instead of removing pages or paying. | 17,859 of 20,000 files used; packing saves about 7,300 with no visible change. |
| 2026-12-24 | Backups of member data never go to GitHub's build files, as the December 11 workbook suggested. | The repository is public, so its build files can be downloaded by others; the database holds email addresses. |
| 2026-12-24 | Proposed: no separate database backup until there are 25 members. | One member on 2026-12-15. Cloudflare can already restore the last 7 days on the free plan, 30 on Workers Paid ([limits](https://developers.cloudflare.com/d1/platform/limits/)); the workbook said 30 days for free, which is wrong. |
| 2026-12-24 | The "protect main" setup check (GH-2) is on hold. | The posts job saves straight to `main` several times a day; the rule as written would block it. |

## Money

| Item | Cost | Note |
|---|---|---|
| Hosting, database, files, "I am human" check, GitHub | $0 | Free plans. Limits that matter: 20,000 files, 500 builds a month, 100,000 function requests a day |
| Domain, Bluehost plan, Microsoft 365 | Already paid by Adam | The Bluehost plan stays: it runs his other sites |
| Added by this plan | $0 | |

## Waiting on Adam

| # | Task | Blocks |
|---|---|---|
| 1 | Answer the questions sent 2026-12-24 ("go" accepts all) | The Proposed rows in charter.md and plan.md |
| 2 | Setup checks (sheet 3 of the December 11 tasks workbook), **skipping GH-2** | **Before outreach** |
| 3 | A postal address (PO box) and phone for the DMCA agent, never his home | **Before outreach** |
| 4 | Add `VOTE_ALERT_EMAIL` in Cloudflare (row CF-12) | Nothing; alerts go to his admin address until then |
| 5 | Radio casts and newspaper articles that open only in his browser | 83 radio casts; LA Times and NY Times articles |

## Finished by Adam (never ask again)

- Domain on Cloudflare, launch, redirects, Always Use HTTPS (2026-11-28)
- DMCA agent registration (2026-11-25); shared mailboxes admin@, privacy@, help@ (2026-12-10)
- Google, Microsoft and email sign-in; DMARC record; sitemap sent to Google and Bing (2026-11-28)
- Ko-fi page (confirmed 2026-12-01)
- Reviews of the December 2 and December 10 workbooks
- Database migrations 0003 to 0008 pasted and confirmed (2026-12-15)

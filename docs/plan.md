# Plan: IntoTheTwilightZone.com

The map, the operating plan and what is next. Rewritten 2026-12-26, when Adam asked to regroup with his updated planning process.
Read [charter.md](charter.md) first. Structure: [INFORMATION_ARCHITECTURE.md](INFORMATION_ARCHITECTURE.md). Each category's own
design: [plans/](plans/README.md). The plan it replaces, all built, is in [archive/](archive/plan-2026-12-24.md).

## Where the project stands

Measured on 2026-12-26 from a fresh build and local tests, not from earlier notes.

| Phase | Passes? | Evidence, or the gap |
|---|---|---|
| 0 Charter | Yes | Accepted 2026-12-24. Adam's hours are the one assumption. |
| 1 Framework | Yes | Seven groups, his order. Every included record has a page or a row. |
| 2 Deep design | Yes | Every category has a plan. |
| 3 Prototype, 4 Foundation | Yes | Approved previews, checks on every change, a preview per change. |
| 5 Build | Yes, bar the blog | The blog is built and has no posts; Adam writes them. |
| 6 Connect and polish | Yes | 0 broken links, 0 duplicate titles, no page over 300 KB. |
| **7 Harden** | **Nearly** | Members can't change each other's posts, an injected script is blocked, a local copy of the member database restored in full. **Open:** H1 to H3 below. |
| **8 Ready for people** | **No** | Nobody but Adam has been watched using it. R1 below. |
| 9 Launch and rounds | Live since 2026-11-28 | Upkeep below. |

## Next, in this order

| # | What | Who | Passes when |
|---|---|---|---|
| **H1** | Try the site with a real screen reader: home, one table, one episode, sign-in | Adam or a volunteer, 15 minutes; Claude writes the script | Each task is finished by ear, or its fault is fixed |
| **H2** | Try it on one real iPhone and one real Android phone | Adam, with a borrowed phone if needed | The three things people come for work on both |
| **H3** | Restore the live member database for real, not a local copy | Waits until there are members to lose (25) | Rows match before and after |
| **R1** | Five fans who haven't seen it try the top three tasks while someone watches | Adam invites; Claude writes the tasks and fixes what stops them | Each finds an episode, where to watch it, and something it inspired, without help |
| **R2** | First members. Three forums are open and empty | After R1, by free means Adam approves | 25 members |
| **B1** | The first review | Adam, with the approved template | It is published at his word |

**Backlog, in order:** production notes for the 16 revival episodes without one; second sources for 38 unconfirmed songs and 13 filming
locations; 83 radio casts and the newspaper articles that open only in Adam's browser; more unfilmed Night Gallery stories, if the
book that lists them can be read; all ten forums once one passes 30 topics. Held until there are
members: emails about replies and approvals, forum search, removing location data from uploaded photos, and running the account tests on every change.

**From Adam's cross-project plan, when it comes back:** which accounts are shared and what happens if one fails; who owns the site;
hours a month. That chat changes nothing here by itself; approved items are recorded in the charter first.

## Modules and who does what

All are built. "Left" is in the backlog above. Expert teams for each grouping are in the
[archived plan](archive/plan-2026-12-24.md#expert-teams) and still stand.

| Grouping | Modules | Upkeep |
|---|---|---|
| Discover | People, Characters, Places, Events, Organizations, Sources | Events: add each year's (Claude, monthly). Sources: automatic, every 6 hours |
| View | Television, Movies, Stage, Artwork | Where to watch: re-read by hand each quarter; it was last read 2026-11-21 |
| Listen | Music, Radio, Podcasts, Lectures | Podcasts: automatic, every 6 hours |
| Read | Articles, Books, Comics, Essays, Magazines, Scripts, Short stories | New releases (Claude, monthly) |
| Play | Games, and the site's own: guess, quiz, six degrees, marathon planner | Whether a game is still sold: each quarter |
| Collect | Everything to own | New releases (Claude, monthly) |
| Legacy | Everything it inspired | Additions as found |
| Trust and members | Accounts, lists, votes, forums, uploads, How we source, Corrections | Moderation and mail: Adam, a few minutes a week while there are no members |

**Adam's part: about 2 hours a month,** mostly moderation, mail and one look at what changed. The one bottleneck is the reviews: ten a month
at up to 1,500 words each is far more than that. Start with one or two a month. Nothing on the site waits for them.

## Operating plan

**Cost.** Expected $0 a month beyond what Adam already pays.

| Service | Now | What can go wrong | Cap or alert |
|---|---|---|---|
| Cloudflare Pages, D1, R2, Turnstile | $0 | D1 use past the paid plan's monthly allowance bills. The allowance is shared by every project on the account | Alert at $1, which only warns. The cap is ours: pages are static, tests are local, nothing scheduled writes to D1 |
| GitHub Actions | $0 (public repository) | | Adam's budget |
| Resend, Ko-fi | $0 | Sign-in mail stops past the free limit | Not confirmed |
| Domain | Paid to April 2027 | Lapse | Auto-renew |
| Microsoft 365, web host | Already paid | Shared with his other sites | |

Requests to functions a month, if each visitor opens 10 record pages: 1,000 at 100 visitors, 100,000 at 10,000, 1 million at
100,000, against an allowance of 10 million. To stop everything at once: Cloudflare, Workers & Pages, the project, Settings, remove the
D1 binding; the pages keep working and votes and accounts pause.

**Sharing.** Commons is copied in, so a change there can't break this site. The Cloudflare, GitHub and Microsoft accounts are shared: losing one stops every project on it.

**Data rights.** Facts are cited, not copied. Everything below allows this non-commercial use; recheck all of it if that ever changed.

| Source | Used for | Terms |
|---|---|---|
| Wikimedia Commons and others, 1,031 pictures | Pictures | Public domain, CC0, CC BY or CC BY-SA; credit on each picture and at /credits/images/ |
| Wikidata | Identifiers | CC0 |
| Wikipedia, IMDb, trade press, archives | Facts, in our own words | Cited on each record |
| JustWatch pages | Where to watch | Read by hand, cited and dated |
| OpenStreetMap | The map's background | ODbL, credited on the map; light use only |
| Podcast and site feeds | Headline, date and link | Facts and links only |
| Fonts; Font Awesome Free icons | Design | SIL Open Font License; CC BY 4.0 |
| TMDB | Not used | Its terms don't fit (log, 2026-12-25) |

**Visibility.** Found for what others lack: what an episode inspired, full casts with parts, and where to watch, read or play it. The sitemap is with
Google and Bing. No bought links, filler or spam. There is no visitor count by Adam's choice, so progress is judged by members, votes and mail.

**Legal gates**

| Before | State |
|---|---|
| Public launch | Done: disclaimer, privacy, terms, copyright and corrections pages, ways to report an error |
| First account or upload | Done: download and delete, 13+, community rules, moderated uploads, copyright agent |
| First dollar | Closed for good on this site |
| First marketing email | None planned |
| First outside contributor | Not set. Before accepting a stranger's code: state the license and terms |

For a lawyer, only if Adam ever wants one: is a non-commercial fan site with the name in its domain safe enough as it stands?

**If something breaks:** roll back in Cloudflare Pages (Deployments, an earlier one, Rollback). The private "locked out or hacked" page is in the project's files, not here.

## Exit checks before showing it to rights holders

- [x] Room to grow, security headers, How we source, Corrections, full pages for the leading people, a source or a plain label on every record.
- [x] 17 of 18 expert seats satisfied ([rounds.md](rounds.md)). The scores are our own.
- [x] Every included record shows, and a check keeps it so (2026-12-26).
- [ ] H1, H2 and R1.
- [ ] Adam raises it. Until then nobody is contacted.

# Content plan: Read > Magazines

**Date:** 2026-12-02 · **Status:** self-approved under Adam's overnight instruction (2026-12-02 00:50 UTC: "Work
autonomously on A, B, C, and D until you have completed each"), relayed with the note that every structural choice
uses the recommended answer and is logged here for his review. **Follows:** docs/plans/research-read.md (the first Read
pass, 2026-11-24), docs/plans/research-books.md (the model for this pass), decision 0005 (records with sources are
included), decision 0009 (covers are never hosted), "media are never categories" and the Serling rule.

The Magazines table (/read/magazines/) holds Rod Serling's The Twilight Zone Magazine, its companion Night Cry, their
specials and annual, and issues of other magazines that put The Twilight Zone, Rod Serling or Night Gallery on the cover
or ran a cover story or special section on them.

---

## 1. Where Magazines stands (main at 25186a9, 2 December 2026)

**81 records:** 60 issues of the magazine (April 1981 to June 1989, every issue; SFE confirms "sixty issues"), 11 Night
Cry issues (1984 special to Fall 1987, every issue; SFE and the Locus checklist agree), the 1983 annual *Great Stories
from Rod Serling's The Twilight Zone Magazine*, and 9 issues of other magazines (TV Guide x4, Cinefantastique,
Comics Interview, Entertainment Weekly, Famous Monsters, Imagine).

**What is wrong or missing:**
- **Contents are prose, not lists.** Issues 35 and 38 to 60 and all of Night Cry pack their contents into one long
  paragraph ("Fiction: ...; Features: ..."). Issues 1 to 34, 36 and 37 name only a few highlights. A reader cannot see
  at a glance which stories, interviews and teleplays an issue held, or jump from a teleplay to its episode.
- **No page for the magazine itself.** Nothing tells the story of the magazine (licence, editors, circulation, why it
  mattered), and there is no way to walk the run issue by issue.
- **Night Cry issues show as "No. 61" to "No. 71"** on the table, because the sort order doubled as the issue number.
- **Contributors are not credited on their People pages** (Stephen King's interview, Matheson's stories and teleplays).
- **Missing:** the second "Twilight Zone Special", the *TZ Trivia Quiz Book* (December 1984, Locus); other magazines'
  Twilight Zone covers beyond the nine already listed.

## 2. Scope

**In:** every issue, special and annual of Rod Serling's The Twilight Zone Magazine and Night Cry; issues of other
magazines whose cover or cover story is about any Twilight Zone series, the 1983 film, Rod Serling or Night Gallery, or
that ran a special section on them. **Out (go elsewhere):** a single article or interview inside an otherwise unrelated
issue (Articles); fiction from the magazines as a record of its own (Short stories keeps only stories that became an
episode; the Short Stories thread agreed this on 2026-12-02); scans of the issues (copyright: never linked).

## 3. On every magazine page

- **Issue page:** magazine (linked to its title page) and issue number; volume and number as printed; cover date;
  editor; cover artist; price and pages where the catalogue gives them; **Contents** in printed order with each
  piece's kind (fiction, teleplay, interview, column...) and author, authors linked to their People page where one
  exists, teleplays and episode-guide parts linked to the episode; **Previous / Next issue**; sources.
- **Title page** (new): the magazine's story in our own words, run, publisher and licence, editors in order with their
  dates, and **every issue** in order with its date, editor and cover artist.

## 4. The table

Magazine · Issue (No. within its magazine) · Cover date · Editor · Cover artist · Kind (issue, special, annual, cover
story, the magazine itself). Sort by cover date or issue; filter by magazine, editor, cover artist and kind.

## 5. Sources

Rod Serling's The Twilight Zone Magazine 1 to 30: **The Twilight Zone Vortex**, "Reading Rod Serling's The Twilight
Zone Magazine", Parts 1 to 30 (an issue-by-issue series; each post gives the full contents page). Issue
18 (no Vortex post found) and issues 31 to 34, 36 and 37: **ISFDb** publication records (volunteer-verified against
the Miller/Contento index and FictionMags). Issues 35, 38 to 60, Night Cry and the annual: the contents already on
file (checked against FantLab, AuthorWars and the issues themselves on 2026-11-24), turned into lists. History and
editors: **The Encyclopedia of Science Fiction** (SFE) entries for the magazine and for Night Cry; the **Locus Index**
checklists. Other magazines: Wikipedia's lists of TV Guide and Fangoria covers; the Starlog Project blog.

## 6. Steps (one pull request)

1. Schema: `contents`, `contents_source`, `number`, `volume_number`, `price`, `pages`, `run`, `editors`.
2. Contents lists for all 72 issues of the two magazines and the annual; descriptions keep their own-words summary.
3. Title pages for the two magazines; previous/next on issues; Kind column on the table; Night Cry numbered 1 to 11.
4. Contributors with a People page get a credit there.
5. New records found tonight, each with its tier, reason and source.

## 7. Acceptance checks

- [ ] Every Twilight Zone Magazine and Night Cry issue lists its contents, or this plan says why not.
- [ ] Every teleplay printed in the magazine links to its episode.
- [ ] Night Cry shows No. 1 to No. 11; the magazine shows No. 1 to No. 60.
- [ ] Each title page lists every issue in order with previous/next working on every issue.
- [ ] No scan or shop links, no hosted covers.
- [ ] `check:data`, both builds, `check:site`, `tokens -- --check` and `check:a11y` pass; CI green.
- [ ] Screenshots at 320 and 1440 of the table, a title page and an issue page.

## Decided here (Adam reviews later)

- **D1. Contents as structured lists** on every issue (as Books did for anthologies), each piece with a kind; the long
  prose lists are removed from the descriptions, which keep their own-words summary and notes.
- **D2. One record per magazine title** (kind `title`) for The Twilight Zone Magazine and Night Cry, shown on the table
  as "The magazine". Its page carries the history and every issue in order.
- **D3. Contributors** link to an existing People page and get a credit there; no new People pages are created for the
  several hundred contributors with no other tie (the issue page names them all). A new page per contributor would bury
  the People directory in one-credit names.
- **D4. Fiction stays on the issue** (no Short stories record) unless it became an episode or is Serling's own.
- **D5. Other magazines** get an issue record only for a cover, cover story or special section; a passing article goes to
  Articles.
- **D6. Issue numbers:** `number` holds the issue's number within its magazine; Night Cry's 1984 special is No. 1.
- **D7. Vortex as the source for issues 1 to 30**, credited on each issue as a fan researcher's work, because ISFDb
  pages load at about a page a minute from here; ISFDb fills the gaps.

## Waiting on Adam

**Answered 2026-12-04:** Adam approved every row of this category in the overnight review sheet
(adam-review-2026-12-02-0600.xlsx), including every decision listed here and the publishing of every pending
record. The records are published (decisions dated 2026-12-04). The items below are kept as a record of what was asked.

- Nothing blocks the build. The new records found tonight are listed in the review spreadsheet
  (/mnt/project-files/overnight-2026-12-02/review-items-magazines.csv) so Adam can reject any.

## Found, for later (each with why it is not done here)

- **Cover artists for 17 issues** (24, 26 to 29, 31, 33, 38 to 40, 44, 46, 47, 49, 51, 53, 54): most of these covers are
  film stills or photographs (Star Trek III, Dune, the 1985 series, Stephen King) whose contents page names the film or
  sitter but no photographer; issue 24's cover is credited to "Artifact", which is not a person. Left blank rather than
  guessed.
- **The TZ Trivia Quiz Book** (December 1984): only the Locus Index names it, and no catalogue we could read lists its
  editor or contents. Published as unverified with that reason on its page.
- **Famous Monsters of Filmland #259** (from Adam's first spreadsheet): no page we could read says what Twilight Zone
  coverage it carries. Kept, flagged on the review list.
- **Three teleplays have no episode to link:** Matheson's "The Doll" (issue 15, written for the show, never made there),
  Serling's radio script "A Machine to Answer the Question" (issue 18) and Ellison's "Nackles" (issue 46, written for the
  1985 series and never produced).
- **Contents bylines left as printed:** where the catalogue or the contents page gives no byline (unsigned columns,
  "Looking Ahead", some previews), the line shows none. Issues 38 to 44 carry bylines from an OCR-garbled contents page;
  their records already say which are uncertain.
- **Part 18 of the Vortex series** was not found from here; issue 18's contents come from ISFDb instead.
- **More cover stories:** the Wikipedia cover lists for TV Guide (1950s to 2010s) and Fangoria were read in full; Starlog
  issues were checked only for 1983 and 1985. Dark Discoveries #14 (the 2009 fiftieth-anniversary special) was added from
  two reviews. Filmfax 113, 114, 115 and 119 carry single Twilight Zone interviews (Klugman, Persoff, Del Reisman) per
  moviemags.com, which go to Articles, not here. A wider sweep (Starlog's full run, Cinefantastique, Filmfax, Scarlet
  Street, RetroFan) needs indexes this session could not reach (moviemags.com lists contents for only some issues).

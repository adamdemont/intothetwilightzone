# Content plan: Read > Books

**Date:** 2026-12-01 · **Status:** approved by Adam 2026-12-01 18:44 UTC (card: "Approve all seven"), Q1 to Q7 as recommended. · **Approved so far:** Adam chose Books as the next category (card, 2026-12-01).
**Checklist:** docs/RESEARCH_CHECKLIST.md, Read. **Follows:** docs/plans/research-read.md (2026-11-24, the first
Read pass), decision 0005 (records with sources are included; fan votes flag doubtful ones), decision 0009 (book
covers are never hosted), the Serling rule (anything he touched is in), and "media are never categories".

The Books table (/read/books/) holds every book that is not a script book (Scripts) or a single story (Short stories).

---

## 1. Where Books stands (main at 4a37306, 1 December 2026)

**157 rows** on the table: 149 book records (included, not duplicates) plus 8 audiobooks that come from other
records. 91 are core, 42 related, 16 tangential. Ten books were excluded by Adam earlier (coloring books,
auto-generated trivia and guide listings); three are hidden as duplicates.

Kinds: 38 story anthologies, 27 guides and reference, 23 biographies, 19 scholarship, 15 novels, 6 novelizations,
4 young readers, 3 art books, 3 puzzle books, 3 on the 1982 accident, 2 memoirs, 2 graphic novels, 2 lessons, 1
poetry, 1 with no kind.

**What is wrong or missing** (counted from the records):
- **Facts are missing:** 18 books have no date, 32 no publisher, 88 no ISBN, 114 no page count.
- **13 books have no source a reader can open:** they rest only on Adam's original spreadsheets.
- **The 38 anthologies don't list their stories.** A reader of *Stories from the Twilight Zone* can't see which
  stories it holds, or jump from a story to the episode it became.
- **Editions are separate records.** *The Twilight Zone Companion* and its third edition are two rows; reprints,
  paperbacks, translations and audiobooks are scattered or missing.
- **Book pages are thin.** The Companion's page (screenshot: books-2026-12-01/before-book-page-1440.png) shows
  author, publisher, year and kind, then a shop link to Amazon. No episodes covered, no contents, no editions, no
  library link, no reviews.
- **Not yet searched systematically:** library catalogues by subject ("Twilight zone (Television program)",
  "Serling, Rod", "Night gallery (Television program)"), the McFarland, BearManor Media and Gauntlet Press
  catalogues, the 2002-era tie-in novels, books with a chapter on the show, and foreign editions.

## 2. Scope

**In:** books about The Twilight Zone (any series, the 1983 film), Night Gallery, or Rod Serling; every book Serling
wrote, edited, introduced or lent his name to; official and unofficial story anthologies and tie-in novels;
novelizations; guides, encyclopedias, trivia and quiz books with real content; scholarship; biographies and
memoirs of the makers where the show is part of the book; young readers' books; art books; audiobooks of any of
these.
**Edge cases (questions Q1, Q2, Q6, Q7):** other books by the show's writers; books with one chapter on the show;
low-content self-published listings; announced books not yet out.
**Out (go elsewhere):** script books (Scripts), single stories (Short stories), comics and graphic novels from
comic publishers (Comics), magazines (Magazines), articles and chapters as standalone pieces (Essays).

## 3. On every book page

- **Header:** "Book" with its kind, the first author, the first year.
- **Facts:** authors with their role (author, editor, foreword, introduction, illustrator, translator, narrator),
  each linked to People; publisher linked to Organizations; first published; kind; official or not, with why
  (licensed by CBS/Paramount, written or edited by Serling or Carol Serling, or neither); relevance tier with why.
- **About:** our own words, two or three sentences.
- **Contents** (anthologies and collections): each story with its author; a story that became an episode links to
  its Short story record and the episode. Only from a contents page we read.
- **Covers:** the episodes, series or films the book covers or reprints, linked.
- **Editions:** one line per edition: year, publisher, format (hardcover, paperback, e-book, audiobook, translation
  with language), ISBN, pages, narrator for audio.
- **Find a copy:** library and publisher links only (see Q5). No cover images (decision 0009).
- **Reviews and interviews** about the book, attached as content, link-only, with critic and publication named.
- **Sources** for every fact, and the people who researched it.

## 4. The table (Adam asked threads to choose columns per table; he gives feedback after)

Title · Author · Year · Kind · Covers (which show: 1959, 1985, 2002, 2019, Night Gallery, Serling, film) ·
Publisher · Official. Pages and Topic stay as hidden filters. Sort by title (A to Z ignoring The/A/An, default),
author surname, year. One row per book (Collect uses the same row, Physical, Digital or Both from its editions).

## 5. Sources and fetch budget

Direct downloads from the cloud are blocked, so every page is read with the web reader (about 100 reads an hour,
shared). Planned sources: Open Library and the Library of Congress catalogue (dates, publishers, ISBNs, pages,
subjects), AuthorWars (the ISFDb mirror: anthology contents), publishers' own pages (McFarland, BearManor Media,
Gauntlet Press, Tor, Walker), the Rod Serling Memorial Foundation, Wikipedia, and published reviews (Kirkus,
Publishers Weekly, Booklist where readable). About **350 reads**: 150 to fill the existing books, 120 to search for
missing ones, 80 for anthology contents. That is four to five hours, run in paced rounds.

## 6. Steps (one pull request each)

1. **Fill the existing books:** date, publisher, ISBN, pages and a readable source for every book where one exists;
   editions merged into one record per book (keys carried over so no decision is orphaned); kinds and roles fixed.
2. **Find the missing books:** subject searches in the catalogues, the publishers' lists, the tie-in novels,
   foreign editions, audiobooks. Each new book with its tier, reason and source.
3. **Contents and pages:** anthology contents linked to stories and episodes; the book page sections in section 3;
   the table columns in section 4. Screenshots at 1440 and 320 before merging.

## 7. Acceptance checks

- [ ] Every book has at least one source a reader can open, or its page says why none exists.
- [ ] Every book has a date and publisher, or says which sources were tried.
- [ ] No book appears twice: editions sit inside one record, and every old key still has its decision.
- [ ] Every anthology with a readable contents page lists its stories; each adapted story links to its episode.
- [ ] Every fact was checked against its source by a second, independent read before merging.
- [ ] No shop links, no hosted covers.
- [ ] `check:data`, both builds, `check:site`, `tokens -- --check` and `check:a11y` pass; CI green.
- [ ] Screenshots at 320 and 1440 of the table, a book page, an anthology page and a Serling book page.

## 8. Questions for Adam (each with a recommendation)

- **Q1. Other books by the show's writers** (Matheson, Beaumont, Bradbury, Fletcher and others) with no Twilight Zone
  tie: how far? *Recommended:* add only books tied to the show (they hold a story an episode used, a teleplay, or
  talk about the show); link everything else to the writer's bibliography from their person page. The 15 novels
  already here stay (never drop), each tagged with its tie or "no direct tie". Serling's books are all in.
- **Q2. Books with one chapter or section on the show** (TV histories, science-fiction TV guides, horror studies).
  *Recommended:* include when a page we read shows a chapter or section about the show, Serling or Night Gallery,
  as "related"; passing mentions stay out.
- **Q3. Editions.** *Recommended:* one record per book, with every edition listed inside it (reprints, paperbacks,
  e-books, audiobooks, translations). A translation with different contents (the Japanese *Mysteri Zone* volumes)
  stays its own book.
- **Q4. Anthology contents.** *Recommended:* list every story in each anthology; only stories that became an episode
  get a record of their own (the Short stories table stays "the stories behind the episodes"). The rest are listed
  by title and author on the book page.
- **Q5. "Find a copy" links.** The pages show Amazon and Goodreads links today. *Recommended:* show Open Library,
  WorldCat (find it in a library) and the publisher's page; stop showing Amazon (a shop, and the site makes no
  money and endorses no seller). Keep Goodreads as a reader-reviews link.
- **Q6. Low-content self-published listings** (coloring books, auto-generated trivia, "ultimate guides" with no
  named author; you excluded ten like these before). *Recommended:* include self-published books by a named author
  with real content, tagged self-published; skip anonymous low-content listings and list each skipped one in this
  plan with its link, so you can overrule.
- **Q7. Announced books not yet published.** *Recommended:* include with an "Announced" label and the publisher's
  announcement as the source; the label comes off when it is out.

## 9. Blessing-ready

Every fact cites a page a reader can open. Authors, editors, translators, illustrators, narrators and publishers
are named on every book; the researchers and fan sites whose catalogues we used (ISFDb volunteers via AuthorWars,
Open Library contributors, the Rod Serling Memorial Foundation) are credited on each page. No covers or text are
copied; links go to libraries and publishers, never shops. Licensed books say who licensed them. Carol Serling's
and Anne Serling's books are described with care and in our own words.

## Decided here (Adam reviews later)
- Table columns and sort order as in section 4 (Adam asked threads to choose per table).

## Waiting on Adam
- Nothing. Q1 to Q7 approved as recommended (2026-12-01 18:44 UTC).

## Found, for later
- *The Twilight Zone Companion* and *The Twilight Zone Companion (3rd edition)* are two records (fixed in step 1
  if Q3 is approved).

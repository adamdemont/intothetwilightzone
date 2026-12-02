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
- Contents are listed only where a contents page was read (30 anthologies). Left without a list, with the reason:
  *Mysterī Zōn 3* (the library page shows only its first 7 items), *Mysterī Zōn 4*, the two Fanucci volumes, *The
  Twilight Zone Complete Stories* (sources say which books it reprints, not their order), *Reimagining The Twilight
  Zone*, *The Twilight Zone Omnibus* (no source found) and *Submitted for Your Approval, Volume 1* (one story confirmed).
- A story links to an episode only when its own Short story record does, when the book's own episode list names the
  episode, or (Night Gallery books) when the title matches exactly one segment. FantLab credits two stories in *Twilight
  Zone: The Original Stories* to "Anne Serling-Sutton"; that credit looks wrong, so those two lines show no author.
- The 11 novels by the show's writers carry the tag `no-direct-tie` and a sentence saying so (Q1).
- *The Twilight Zone Companion (3rd edition)* and the expanded *Night Gallery: An After-Hours Tour* are now editions of
  their parent records (`duplicate_of`, decision keys kept).
- New books from step 2: Adam approved publishing all 20 (card, 2026-12-01 22:48 UTC).
- Left out of step 2: Walker's seven graphic-novel adaptations (already on Comics); "Rod Serling" (Libellus, 2016, no
  author named, possibly a translation of Anne Serling's *As I Knew Him*,
  https://www.livres-cinema.info/en/livre/10698/rod-serling); *The Midnight Vault* (no editor named on the Foundation's
  page, https://rodserling.com/?p=8786); *A Child's Personal Twilight Zone* became an edition of *Reimagining*.

## Waiting on Adam
- Nothing. The 20 new books were approved 2026-12-01 22:48 UTC.

## Found, for later (each with why it is not done here)
- Settled 2026-12-01 from primary sources, each noted on its record: *From the Twilight Zone* (Nelson Doubleday book
  club, 1962; no Bantam edition exists), *Off Beat* (2003), *All of Us Are Dying* (August 1999, 463 pages), *Perchance
  to Dream* (336 pages; catalogues say "xiv, 320"), *Sci Fi TV* (Pioneer 1993; HarperPrism 1995 added as an edition),
  *The 80s Twilight Zone* (Pen & Sword, 11 November 2026), *The Twilight Zone Complete Stories* (TV Books 1998), *The
  Twilight Zone Omnibus* (Amereon 1998), the Black Flame novels (2004 and 2005), the Oberon play (2017; Methuen 2022
  added), *Spaceships and Politics* (Lexington 2010), Naughton's guide (epubli), *The Martian Chronicles* (Doubleday
  1950), *Famous Ghost Stories* (1944), *Fictioneer* (Vivien Kooper, 2013).
- Retitled: *Before I Forget: Directing Television, 1948-1988* (title corrected; id kept so its decision stays);
  *Everything I Need to Know...* keeps its title, with Macmillan's newer title *Lessons from the Twilight Zone* shown
  as an edition.
- Confirmed: *The Twilight Zone Revisited and Reviewed* (Wasteland Press 2010) and *My Mystical Life with Rod Serling*
  (2015, in the author's Wikipedia bibliography).
- No page names *The Twilight Zone Retrospective* (James Forster) or *Memo to the Twilight Zone* (Ken Ardizzone)
  beyond Goodreads; Adam was asked on 2026-12-01 whether to hide them. The other six unconfirmed self-published
  listings were already excluded by Adam.
- Still open, with reason: the exact release day of Naughton's guide (sources give three dates; the German national
  library refused the fetch); the page count of *Spaceships and Politics* (156 or 166).

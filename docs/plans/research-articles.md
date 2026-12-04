# Content plan: Read > Articles

**Date:** 2026-12-02 · **Status:** self-approved under Adam's overnight instruction (2026-12-02 06:06 UTC: "keep going
autonomously until 6am. You have permission to approve anything you see fit to further improve this site and its' user
experience", and "all as recommended" at 06:21 UTC to the coordinator's plan, which names Articles). Every structural
choice below uses the recommended answer and is listed for his review in
/mnt/project-files/overnight-2026-12-02/review-items-articles.csv. **Follows:** docs/plans/research-read.md (the first
Read pass, 2026-11-24), docs/plans/research-magazines.md and research-books.md (tonight's model), decision 0005
(records with sources are included), "media are never categories", the Serling rule and the copyright rule (link,
never copy).

The Articles table (/read/articles/) holds newspaper, magazine and web journalism about The Twilight Zone, Rod Serling and
Night Gallery: news, features, profiles, anniversary pieces, obituaries and published interviews.

---

## 1. Where Articles stands (main at fce1bcc, 2 December 2026)

**153 records** in the `essays` collection with `kind: article` (125) or `kind: interview` (28). 152 name their
publication, 136 a date (24 of them a year only), 120 an author. Every article with a page of its own was read for its
byline and date in the 2026-11-24 pass (research-read.md, "Not possible, and why", lists the gaps and reasons).

**What is wrong or missing:**
- **Articles are not tied to what they are about.** Only 17 name the episodes they discuss and 20 the people or works
  (`content_of`). So a profile of Earl Hamner does not appear on Earl Hamner's page, and a piece on the 1983 film does not
  appear on the film's page. A reader of an article page cannot click through to its subject.
- **The table has no "About" column**, so a reader cannot filter to articles on the 1985 series, Night Gallery or Serling.
- **Missing kinds of coverage:** the long-form oral-history interviews of the show's makers (Television Academy
  Foundation, "The Interviews"), period press from the original run, obituaries of Serling and the show's writers,
  and interviews printed in magazines other than the Twilight Zone Magazine (Filmfax, flagged by the Magazines thread).

## 2. Scope

**In:** news stories, features, profiles, columns, anniversary pieces, obituaries and interviews (printed, web, or a
recorded oral history published by an archive) whose subject is any Twilight Zone series, the 1983 film, Rod Serling,
Night Gallery or the people who made them, insofar as the piece discusses that work. **Out (go elsewhere):** reviews
(Reviews), signed critical or scholarly essays, journal articles, book chapters and theses (Essays, by agreement with the
Essays thread on 2026-12-02), speeches and lectures (Lectures), whole magazine issues (Magazines), fiction (Short
stories), broadcast TV interviews such as Mike Wallace's 1959 interview (Television and the Media Library).
Articles about a person that never mention their Twilight Zone, Night Gallery or Serling work are out.

## 3. Decided here (Adam reviews later)

| # | Question | Recommended answer, adopted |
|---|---|---|
| D1 | Where is the line between Articles and Essays? | Articles = `kind` article and interview; Essays = essay, journal-article, book-chapter, academic-thesis. Agreed with the Essays thread; neither changes the other's records without telling it. |
| D2 | Tie every article to what it is about? | Yes. Each article names the episodes it discusses (`episodes`) and the people, films and series it is about (`content_of`), taken only from the article's own title and our description of what was read. It then appears on those pages ("In print" on episodes, the Media Library list on people, films and series). |
| D3 | Show the subject on the article page? | Yes: an "About" line in the connection panel links each person, film, series or episode. |
| D4 | New "About" column on the table? | Yes: which show or person each article is about (1959 series, 1985 series, 2002 series, 2019 series, 1983 film, Night Gallery, Rod Serling, other people), filterable. |
| D5 | Obituaries as their own label? | Yes, as a Kind ("Obituary") on the table from the tag `obituary`; they stay `kind: article`. No new category. |
| D6 | Oral-history video interviews (Television Academy Foundation)? | Already one record listing all 44; it now names each of the 36 interviewees with a People page in `content_of`, so it shows on their pages. No separate records (they would duplicate it). |
| D7 | Publish new records? | Yes, each with a source read tonight, under Adam's 06:06 UTC instruction; each is a row in the review sheet so he can reverse it. |

## 4. On every article page

Type label (Article, Interview, Obituary), publication and date in the header; author linked to a People page where one
exists; our own one- or two-sentence description of what the piece covers (never the article's text); **About**: the
people, films, series and episodes it discusses; a link to read it at its publisher (opens in a new tab); sources with
the date read.

## 5. The table

Author · Publication · Date · Kind (Article, Interview, Obituary, Review) · About (new) · Topic. Sort by date, author or
publication; filter by author, publication, kind and about.

## 6. Sources

The articles' own pages (read for byline and date); the Television Academy Foundation's "The Twilight Zone" show page
and each interviewee's page; Time's archive; the Rod Serling Memorial Foundation's reprints; moviemags.com for Filmfax
contents; newspaper obituaries where the paper's own page can be read. Search results alone are never a source.

## 7. Blessing-ready

Every article is credited to its writer and publication and linked at its publisher, never copied; descriptions are our
own words. Interviews credit both the interviewer and the interviewee and the archive that holds them. Obituaries are
described with respect and no speculation. Nothing is hosted; the publisher's page is the only place to read the text.

## 8. Steps (one pull request each)

1. This plan.
2. About links (D2, D3, D4, D5) on the existing 153 records, the table column and the page line.
3. New records from the research rounds, published (D7).
4. Screenshots at 1440 and 320 px, release notes, review sheet.

## 9. Acceptance checks

- Every Articles record has an `about` (episodes or content_of) or a stated reason it has none.
- The table has the About column and its filter works; the article page shows the About line.
- Every new record has a source read on 2026-12-02 with its byline and date as printed, or a note saying what the page lacks.
- All CI checks pass (check:data, tokens, build, build:preview, check:site, check:a11y).

## Waiting on Adam

**Answered 2026-12-04:** Adam approved every row of this category in the overnight review sheet
(adam-review-2026-12-02-0600.xlsx), including every decision listed here and the publishing of every pending
record. The records are published (decisions dated 2026-12-04). He rejected one: the HuffPost piece on the author of As I Knew Him (no byline or date) stays out. He
approved reading the Los Angeles Times and New York Times articles in his own browser on a later night. The items below are kept as a record of what was asked.

- Nothing.

## Found while building (2026-12-02)

- **Interviews are content, not table rows.** By Adam's rule ("media and content are never categories") and the code
  (`contentOf` in taxonomy.mjs), `kind: interview` records attach to the people and works they are about and sit in the
  Media Library; the Articles table lists articles only. The table blurb now says so.
- **Round 1 added 26 records** (18 articles, 8 interviews), each read on 2026-12-02 for byline and date: listed one by
  one in review-items-articles.csv.
- **Pages that could not be read:** UPI's Matheson obituary and Bloody Disgusting's animated 1963 interview (fetch
  refused); GenealogyBank's TZ premiere post (now redirects to the blog index). Not added.
- **Essays boundary:** the Essays thread is re-kinding about 37 signed critical pieces from article to essay after this
  merges; they keep their About links (the About line and page attachment apply to every essays record but reviews).

## Found, for later

- Filmfax: only issues 97 (Tomerlin, via Conlon's repost) and 119 (Del Reisman, already on file) are confirmed to carry
  Twilight Zone interviews; moviemags.com lists contents for few issues.

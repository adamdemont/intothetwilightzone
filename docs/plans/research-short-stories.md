# Content plan: Read > Short stories

**Date:** 2026-12-02 · **Status:** self-approved for Adam. Adam (2026-12-02 00:50 UTC): "Work autonomously on A, B, C,
and D until you have completed each. I won't be back online until 4am tomorrow." Short stories is one of the four.
Every structural call below uses the recommended answer and is listed under *Decided here (Adam reviews later)*.
**Checklist:** docs/archive/RESEARCH_CHECKLIST.md, Read. **Follows:** docs/plans/research-read.md (the first pass, 2026-11-24,
which made the 99 "stories behind the episodes"), docs/plans/research-books.md (anthology contents, Q4), decision 0005
(records with sources are included), the Serling rule (anything he touched is in), "media are never categories",
and the copyright rule (stories are linked and described in our own words, never copied).

The Short stories table (/read/short-stories/) holds single stories. Books that collect them stay on Books, scripts on
Scripts, and stories printed in Rod Serling's The Twilight Zone Magazine are listed as that issue's contents on
Magazines (agreed with the Magazines thread, 2026-12-02 00:55 UTC).

---

## 1. Where Short stories stands (main at 25186a9, 2 December 2026)

**99 story records** (97 short stories, 1 radio play, 1 book of anecdotes) plus 2 Serling stories filed as essays.

- **47 stories don't say where they first appeared** and 11 have no date.
- **Rod Serling's own stories are missing.** He turned 19 of his Twilight Zone scripts into stories (Bantam, 1960 to
  1962), 11 of his Night Gallery scripts (1971 and 1972), and wrote the three novellas of *The Season to Be Wary*
  (1967). None has a record; the book pages list them by title only.
- **29 stories credited to Serling were written by Walter B. Gibson** (*Rod Serling's The Twilight Zone*, 1963, and
  *Rod Serling's Twilight Zone Revisited*, 1964). No records.
- **Adapted stories with no record:** 10 Night Gallery segments (Maurois, deFord, Dresner, Derleth, Turner, Cook,
  Frazier, Gilford, Waddell, Meik), 2 from 1985 (Arthur Gray's "The Everlasting Club" behind "Devil's Alphabet",
  Sidney Sheldon's story behind "Need to Know"), and 8 from 1959 where the credits say "based on a story by"
  (Champion, Fox, Polk, Rosenthal, Holz, Korologos, Ritch, Johnson's "Execution").
- **The 1983 film** isn't linked from the two stories it adapts ("It's a Good Life", "Nightmare at 20,000 Feet").
- **The original stories in the official anthologies** (Carol Serling's four, *Twilight Zone: 19 Original Stories*,
  Straczynski's *Tales from the New Twilight Zone*) are listed only on their book pages.

Cross-checked against Wikipedia's episode lists for all five series and Night Gallery (read 2026-12-02): every Night
Gallery segment Wikipedia marks "based on" already names its source in our data; the gaps are the ones above.

## 2. Scope

**In (each its own record and table row):**
1. Every story, radio play or anecdote an episode, Night Gallery segment or film segment adapts, in every series.
2. Every short story Rod Serling wrote or co-wrote, published in his life or after.
3. Stories credited to Serling but written by Walter B. Gibson, credited to both.
4. Stories credited on screen as "story by" that were never published, marked as such.
5. Original stories written for the official Twilight Zone anthologies.

**Out:** "based on an idea by" credits (an idea, not a story: it stays on the episode page); stories in Rod Serling's
The Twilight Zone Magazine and Night Cry (Magazines lists them by issue); reprints of other authors' classics in the
anthologies Serling edited (*Triple W*, *Devils and Demons*, *Other Worlds*: listed on their book pages); teleplays
(Scripts).

## 3. On every story page

Header "Short story"; author(s) linked to People; where and when it first appeared (magazine or book, date) from a
catalogue we read; the episode, segment or film it became, linked; the books that reprint it (from Books contents);
our own two-sentence description; official or not; sources, credited (ISFDb is CC BY 4.0 and is named on every
record that uses it).

## 4. The table

Title · Author · First published in · Year · Became (series of the episode, or "Not filmed") · Kind (Short story,
Radio play, Anecdote, Serling's own story, Written for Serling by Gibson, Never published, Written for an official
anthology). Groups: The Twilight Zone (1959), (1985), (2002), (2019), Twilight Zone: The Movie, Night Gallery, Rod
Serling's short stories, Written for the official anthologies. Sort A to Z ignoring The/A/An (default), by author,
by year.

## 5. Sources

ISFDb (isfdb.org, CC BY 4.0) title pages for first publication: read in the browser pane on Adam's computer, because
the cloud reader is refused there. Wikipedia episode lists for which episodes adapt what. The Books contents pages
already read (Rising Shadow, FantLab, Subterranean Press). Wikipedia story articles where ISFDb has nothing.

## 6. Steps (one pull request each)

1. **Fill and complete the adapted stories:** first publication for the 47, records for the 20 missing adaptations,
   the film links. (PR 1)
2. **Rod Serling's own stories** and the Gibson stories, each linked to its episode and its books. (PR 2)
3. **Stories written for the official anthologies**, the table groups and columns, book contents linked to the new
   records. (PR 3)

## 7. Acceptance checks

- [x] Every story says where it first appeared, or its page says which catalogues were searched (13 do the latter).
- [x] Every episode, segment or film segment Wikipedia marks as adapted from a printed story links to a story record,
  except the four in "Found, for later" whose stories no source names.
- [x] Every short story ISFDb lists for Rod Serling has a record (teleplays and essays excepted): 64 records.
- [x] Every new fact comes from a page we read, named in the record's sources.
- [x] No two records share a title, year and author (`check:data`). **Not met:** the 171 new keys have no decision,
  because writing decisions is Adam's alone; they are on his review sheet (overnight-2026-12-02).
- [x] `check:data`, both builds, `check:site` and `tokens -- --check` pass locally; CI green on PR #160.
- [x] Screenshots at 320 and 1440 of the table and two story pages, saved in overnight-2026-12-02/short-stories/.

## 8. Decided here (Adam reviews later)

- **D1. Serling's prose versions of his scripts are stories, one record each,** linked to the episode. (Serling rule.)
- **D2. Gibson's ghost-written stories are in,** credited "Rod Serling (credited) and Walter B. Gibson", grouped with
  Serling's stories, kind "Written for Serling by Gibson". Recommended because the books carry Serling's name and are
  official tie-ins; hiding the real writer would break "credit where credit is due".
- **D3 (revised during the work). No records for the 1959 "story by" and "idea by" credits that were never printed.**
  ISFDb lists no printing for any of them (Fox "Hocus-Pocus", Rolfe, Rosenthal "Stopwatch", Champion, Polk, Korologos,
  Holz, Ritch, G. C. Johnson "Execution"), so a record would hold nothing but the credit the episode page already shows.
  The first plan said to mark them "Never published"; that kind was dropped. "The Prime Mover" was a Johnson script
  or treatment, so it belongs on Scripts. Adam can overrule this and have the nine made as records.
- **D4. Original stories written for the official anthologies get records** (step 3); reprints in those anthologies
  link to the existing record instead of a new one.
- **D5. TZ Magazine fiction stays on Magazines** as issue contents (agreed with that thread to avoid two records).
- **D6. The table's "Became" column** shows the series of the linked episode; Serling's unfilmed stories and anthology
  originals show "Not filmed". Groups as in section 4.

## 9. Waiting on Adam

**Answered 2026-12-04:** Adam approved every row of this category in the overnight review sheet
(adam-review-2026-12-02-0600.xlsx), including every decision listed here and the publishing of every pending
record. The records are published (decisions dated 2026-12-04). The items below are kept as a record of what was asked.

- **Publish the 171 new records** (64 Serling and Gibson, 99 anthology originals, 8 adapted). They show on preview
  builds and stay hidden on the public site until decisions are written in data/review/decisions.json.
- D1 to D6 are his to overrule.

## 10. Found, for later

Each with the reason it isn't done:

- **No story named:** Night Gallery's "The Flip-Side of Satan" (Hal Dresner), "Hell's Bells" (Harry Turner) and
  "Miracle at Camafeo" (C. B. Gilford), and the 1985 "Need to Know" (Sidney Sheldon). The credits say "based on a
  story by", but no source we read gives the story's title, and ISFDb lists no match under those authors.
- **Dated, but the first printing is not named:** "The Old Man" (Slesar, 1962), "Room with a View" (Dresner, 1962),
  "The Flat Male" (Sisk, 1965), "A Death in the Family" (deFord, 1961), "House – with Ghost" (Derleth, 1962), "The
  Ring with the Red Velvet Ropes" (Hoch, 1968). ISFDb gives the year but its earliest listed printing is a later
  anthology; probably a magazine (several of these authors wrote for Alfred Hitchcock's Mystery Magazine), which the
  FictionMags Index could confirm. Not checked overnight.
- **No printing found at all:** "Soft, Sweet Sleep" (Sweeney), "Stop Killing Me" (Dresner), "The Depository" (Petal),
  "Tick of Time" (G. C. Johnson). Not in ISFDb.
- **Ambiguous:** "The Spider" (Walter) appeared in two 1967 books and ISFDb doesn't say which came first.
- **Edition unknown:** Bennett Cerf's Famous Ghost Stories, behind "Twenty-Two"; no source says which edition Serling read.
- **Night Gallery adaptations that were planned but never made** (stories by Derleth, Matheson, Chad Oliver and
  Graham Greene are mentioned in the sources): out of scope for "stories behind the episodes"; a later round could
  list them as "Not filmed".
- **Spelling (fixed):** the Night Gallery data spelled the author of "The Tune in Dan's Café" "Shamus Frazier";
  ISFDb has Shamus Frazer, now used in both places.
- **Name variants (fixed):** Journeys prints "Jane M. Lindskold", More Stories "Jane Lindskold". The book contents
  keep each byline as printed; both story records now use Jane Lindskold so she appears once in the Author filter.
- **"Sole Survivor"** (2002) may retell "Lone Survivor", but no source says so, so the two aren't linked.

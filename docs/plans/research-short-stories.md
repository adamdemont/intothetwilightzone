# Content plan: Read > Short stories

**Date:** 2026-12-02 · **Status:** self-approved for Adam. Adam (2026-12-02 00:50 UTC): "Work autonomously on A, B, C,
and D until you have completed each. I won't be back online until 4am tomorrow." Short stories is one of the four.
Every structural call below uses the recommended answer and is listed under *Decided here (Adam reviews later)*.
**Checklist:** docs/RESEARCH_CHECKLIST.md, Read. **Follows:** docs/plans/research-read.md (the first pass, 2026-11-24,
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

- [ ] Every story says where it first appeared, or its page says which catalogues were searched.
- [ ] Every episode, segment or film segment Wikipedia marks as adapted from a story links to a story record.
- [ ] Every short story ISFDb lists for Rod Serling has a record (teleplays and essays excepted).
- [ ] Every new fact comes from a page we read, named in the record's sources.
- [ ] No two records share a title, year and author; every new key has a decision.
- [ ] `check:data`, both builds, `check:site`, `tokens -- --check` and `check:a11y` pass; CI green.
- [ ] Screenshots at 320 and 1440 of the table and a story page, saved in overnight-2026-12-02/.

## 8. Decided here (Adam reviews later)

- **D1. Serling's prose versions of his scripts are stories, one record each,** linked to the episode. (Serling rule.)
- **D2. Gibson's ghost-written stories are in,** credited "Rod Serling (credited) and Walter B. Gibson", grouped with
  Serling's stories, kind "Written for Serling by Gibson". Recommended because the books carry Serling's name and are
  official tie-ins; hiding the real writer would break "credit where credit is due".
- **D3. "Story by" credits become records marked "Never published"** when ISFDb lists no printing; "idea by" credits
  do not (an idea is not a story).
- **D4. Original stories written for the official anthologies get records** (step 3); reprints in those anthologies
  link to the existing record instead of a new one.
- **D5. TZ Magazine fiction stays on Magazines** as issue contents (agreed with that thread to avoid two records).
- **D6. The table's "Became" column** shows the series of the linked episode; Serling's unfilmed stories and anthology
  originals show "Not filmed". Groups as in section 4.

## 9. Waiting on Adam

Nothing blocks. D1 to D6 are his to overrule.

## 10. Found, for later

(Filled as the work goes.)

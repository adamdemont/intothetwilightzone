# Content plan: Read > Scripts

**Date:** 2026-12-02 · **Status:** self-approved overnight. Adam (2026-12-02 00:50 UTC, through the project chat):
"Work autonomously on A, B, C, and D until you have completed each." Scripts is one of the four. Every structural
choice below was made with the recommended answer and is listed under *Decided here (Adam reviews later)*.
**Follows:** docs/plans/research-books.md (the model), docs/plans/research-read.md (first Read pass), decision 0005
(records with sources are included), decision 0009 (covers are never hosted), the Serling rule (anything he touched
is in), "media are never categories", and the copyright rule (copyrighted media is linked, never copied).

The Scripts table (/read/scripts/) holds every published Twilight Zone, Night Gallery or Rod Serling script, every
place one was printed, the archives that keep the original scripts, and the scripts that were written but never made.

---

## 1. Where Scripts stands (main at 25186a9, 2 December 2026)

**29 rows**, all book records (`kind: scripts` or `play`): the ten Gauntlet Press volumes of Serling's complete
Twilight Zone scripts and their "Best of", Matheson's two volumes, Beaumont's, Hamner's, Sohl's, George Clayton
Johnson's two, Andrew Ramage's two *Forgotten Gems*, Serling's *Patterns* (1957), an unnamed "Requiem for a
Heavyweight and other plays", Anne Washburn's stage play, and six single 1985-series teleplays imported from Adam's
spreadsheets.

**What is wrong or missing** (counted from the records):
- **No script book lists its scripts.** 20 of 29 name no episodes at all; none has a contents list linking each
  script to its episode, though the book page already supports one (Books plan Q4).
- **Facts are missing:** 7 have no date, 9 no publisher, 20 no ISBN, 28 no page count.
- **Six rows rest only on the spreadsheets**, with no source a reader can open ("The Crossing", "The Trunk",
  "Room 2426", "Stranger in Possum Meadows", "The Road Less Traveled", "Requiem for a Heavyweight and other plays").
- **Scripts printed outside script books are missing:** The Twilight Zone Magazine printed a teleplay in most
  issues (50 issue records already say so in prose, but none is on Scripts); "The Monsters Are Due on Maple Street"
  is printed in school literature textbooks; Serling's live-TV plays are in 1950s anthologies.
- **Archives are not on Scripts:** Ithaca College, Wisconsin, UCLA and the other holders of original scripts sit
  only under Organizations.
- **Episode pages don't say where to read the script.** "In print" mixes script books with books *about* the episode.

## 2. Scope

**In:** books of scripts (teleplays, screenplays, radio and stage plays) by or about the shows' writers; single
teleplays printed in a magazine, textbook or anthology; unproduced Twilight Zone and Night Gallery scripts that a
published source documents; library and museum collections that hold original scripts (link-only); Serling's
scripts for his other series and plays (Serling rule); published stage adaptations of the episodes.
**Out (go elsewhere):** prose adaptations of the episodes (Books, Short stories); books about writing for the show
with no script text (Books); scripts sold at auction (Collect, props and costumes; linked from here when they
document a script); unlicensed script-sharing websites (see Q4).

## 3. On every script page

- **Header:** "Script book", "Teleplay", "Unproduced script" or "Archive", the writer, the year.
- **Facts:** writers and editors with their role, publisher or holding library, date, ISBN, pages.
- **Contents** (script books): each script in the book's order with its writer, linked to its episode; drafts and
  unproduced scripts marked.
- **Editions / printings:** each printing with date, publisher, format and ISBN; for a single teleplay, every
  magazine, textbook or anthology that printed it.
- **Find a copy:** library and publisher links only. Archives: the finding aid.
- **Sources** for every fact.
- **Episode pages** gain a "The script" group at the top of "In print": every book, magazine issue and archive
  that holds that episode's script.

## 4. The table

Title · Writer · Kind (Script book, Teleplay in a magazine, Teleplay in a textbook or anthology, Stage play,
Unproduced script, Archive) · Show (1959, 1985, 2002, 2019, Night Gallery, 1983 film, Serling's other work) ·
Scripts (how many) · Year · Publisher or holder · Official. Episodes stays as a hidden filter so a search for an
episode title finds every place its script can be read. Sort by title (A to Z ignoring The/A/An), writer surname,
year, number of scripts.

## 5. Sources and fetch budget

Direct downloads are blocked, so pages are read with the web reader (about 100 reads an hour, shared with three
other threads tonight). Planned: publishers' pages (Gauntlet Press, BearManor Media, Edge Books, Cumberland House),
Open Library, the SF Encyclopedia, Locus index, AuthorWars (ISFDb mirror), the Internet Archive text of The Twilight
Zone Magazine, finding aids (OAC, Wisconsin, Ithaca, USC, Yale, Kansas, SFSU, Writers Guild Foundation), Wikipedia
and published reviews. About 150 reads.

## 6. Steps (one pull request each)

1. **This plan.**
2. **Fill the script books:** contents with each script linked to its episode, dates, publishers, ISBNs, pages,
   a readable source for every book; the six spreadsheet-only rows verified or labelled.
3. **New rows:** magazine and textbook printings, unproduced scripts, archives that hold scripts, and the table
   columns and episode-page "The script" group in section 4. Screenshots at 1440 and 320 before merging.

## 7. Acceptance checks

- [ ] Every script book with a readable contents source lists its scripts, each linked to its episode.
- [ ] Every row has at least one source a reader can open, or its page says why none exists.
- [ ] Every Twilight Zone Magazine issue that printed a teleplay shows on Scripts and on that episode's page.
- [ ] Every archive known to hold Twilight Zone scripts is on Scripts, linked to its finding aid.
- [ ] No hosted script text, no shop links, no links to unlicensed copies.
- [ ] `check:data`, both builds, `check:site`, `tokens -- --check` and `check:a11y` pass; CI green.
- [ ] Screenshots at 320 and 1440 of the table, a script book page and an episode page.

## 8. Blessing-ready

Scripts are the writers' own words and the most protected part of the property. The site never hosts or copies a
script, links only to publishers, libraries and the rights holders, credits every writer and editor by name (Tony
Albarella, Stanley Wiater, Roger Anker, Christopher Conlon, Andrew Ramage), and names the archive and its finding
aid for every holding, so researchers find the originals where the Serling family and the libraries chose to keep
them.

## 9. Decided here (Adam reviews later)

- **Q1. What is a row?** *Chosen (recommended):* one row per publication or holding (a script book, a magazine
  issue that printed a teleplay, a textbook or anthology printing, an archive, an unproduced script), not one per
  episode. An episode's every printing is gathered on its own page and found by the table's search instead, so no
  record is invented for a script that exists only inside a book.
- **Q2. Magazine teleplays.** *Chosen:* the existing Twilight Zone Magazine issue records gain a `teleplay` field
  naming the episode whose script they printed, and join Scripts. No new records.
- **Q3. Archives.** *Chosen:* archives that hold Twilight Zone, Night Gallery or Serling scripts join Scripts
  (`categories: [reading/scripts]`) and stay under Organizations; each names the episodes its finding aid lists.
- **Q4. Online copies of scripts.** *Chosen:* link only to publishers, libraries, the Serling estate and the rights
  holders. Unlicensed script-sharing sites are not linked (copyright rule and the blessing goal).
- **Q5. Unproduced scripts.** *Chosen:* a row when a published source documents the script (a book, a magazine, an
  interview), with what became of it (radio, another series, never).
- **Q6. Spreadsheet-only single teleplays.** *Chosen:* verify against a readable page; if the teleplay turns out
  to be printed in a book already on the table, the row becomes a duplicate of that book (its key carried over);
  if no printing can be confirmed, keep it labelled "No print edition confirmed" with the sources tried.
- **Q7. Official.** *Chosen:* script books published with the estate's or writer's permission (Gauntlet, Matheson,
  Beaumont, Hamner, Sohl, Johnson volumes) and the licensed magazine are official; textbook printings licensed by
  the Serling estate are official; archives are neither and sit on the official shelf only when they hold the
  makers' own papers.

## 10. Waiting on Adam

(nothing yet)

## 11. Found, for later

(filled as the work goes)

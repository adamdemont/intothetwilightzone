# Content plan: View > Artwork

**Date:** 2026-12-04 · **Status:** self-approved in Adam's autonomy window 8. Adam (2026-12-04 20:23 UTC, project
chat): "Can you work on aLL of those things autonomousLy for the next 6 hours whiLe approving things yourseLf without
me needed." The coordinator's list he answered had Artwork first. Every structural choice below took the recommended
answer and is listed under *Decided here (Adam reviews later)*; the review workbook
(`/mnt/project-files/window-2026-12-04/adam-review-2026-12-04.xlsx`) lists each one so he can reverse it.
**Follows:** docs/plans/research-collect.md (the first Artwork pass, 2026-11-24), decision 0009 (pictures: posters,
covers, logos and frames are never hosted), decision 0013 (posters, prints, props and costumes live in Merchandise; the
rest of Artwork is about how the shows look), decision 0005 (records with sources are included), the Serling rule, and
"media are never categories".

Artwork (/artwork/, View menu) is how the shows look and the art made about them: title design, make-up and production
design, Night Gallery's paintings, cover art, and art and illustration inspired by the show.

---

## 1. Where Artwork stands (main at dc7951e, 4 December 2026)

**242 rows** in the table: 163 comic covers, 49 magazine covers, 9 Night Gallery paintings (and the book about them),
6 title sequences, 4 make-up records, 6 art and illustration records. Covers come from the Comics and Magazines records
automatically; the rest are `works` records of `kind: artwork`.

**What is wrong or missing:**
- **Night Gallery paintings are thin.** About 101 were painted (SYFY Wire, 2020); 8 have records. Sources online name
  about 35 more by title: nightgallery.net's numbered list, the TV Time Machine page of Tom Wright's paintings, and the
  captions in Black Gate and PopMatters. None of the paintings shows on its own episode page.
- **Make-up and production design covers only William Tuttle.** Nothing on the 1983 film's make-up effects, matte
  paintings or production design, or on the art departments of the 1985, 2002 and 2019 series, although crew lists
  (TVMaze, Sci-Fi-Movies) name them.
- **Title design** has no record for the 1983 film or the 2002 series, and three sequences name no maker.
- **No book cover art.** ISFDb names the cover artists of Serling's collections (Bantam, Grosset & Dunlap, Presses de
  la Cité, Mondadori, TV Books), but none is recorded.
- **Public art** (the 2024 Serling statue in Recreation Park) is a Places record only, not on Artwork.
- **Table faults:** cover rows from `works` records show no artist and repeat their own title as "Made for"; two
  artists in one field ("Thomas J. Wright; Jaroslav Gebr (pilot)") show as one name; the book about the paintings is
  labelled "Night Gallery painting"; no column says which show a piece belongs to.

## 2. Scope

**In:** art made for the productions (paintings, title sequences, make-up, matte paintings, production design, key art
for the revival), cover art (comics, magazines, books), and art about the show (portraits, caricatures, public art,
inspired fine art and illustration).
**Out (stay where they are):** posters, prints, props and costumes (Collect > Merchandise, decision 0013, linked from
the Artwork page); gallery shows (Events > Exhibitions); fan art without a maker and a source.

## 3. Shelves and groups

| Shelf | Groups |
|---|---|
| Night Gallery paintings | The paintings · Paintings for the syndicated episodes *(new)* · The gallery sculptures *(new)* · About the paintings |
| Title design | (A to Z) |
| Make-up and production design | Make-up and effects · Production design and art direction · Matte paintings *(new groups)* |
| Cover and comic art | Comics · Magazines · Books *(new)* |
| Art and illustration | Public art and memorials *(new)* · Portraits and caricatures *(new)* · Art and illustration |

## 4. On every record

Title, kind, year, artist (only as a source names them), what it was made for, the production or record it belongs to
(linked both ways: a painting shows on its Night Gallery episode, a book cover on the book, the 1983 film's make-up on
the film), a description in our own words, and sources. Copyrighted art is described and linked, never hosted.

## 5. The table

Title · Kind · Artist · Year · **Show** *(new: 1959 series, Night Gallery, 1983 film, 1985, 2002 or 2019 series,
Rod Serling, Twilight Zone Magazine, Comics, Books)* · Made for · Official. Every cover row names its artist.

## 6. Sources and fetch budget

nightgallery.net ("The Paintings" and episode guide), TV Time Machine (Tom Wright), SYFY Wire (2020), Black Gate,
PopMatters (Bill Gibron, 2008), Wikipedia (Night Gallery), ISFDb (title pages of Serling's collections, read through
the browser pane on Adam's computer), Sci-Fi-Movies credit pages for the 1983 film and the 1985, 2002 and 2019 series,
TVMaze crew pages, the Rod Serling Memorial Foundation (statue). About 40 reads.

## 7. Steps

1. **This plan, the new records, the table fixes, paintings and covers shown on their records** (one PR, since the
   window is six hours).

## 8. Acceptance checks

- [ ] Every Night Gallery painting a source names by title has a record, linked to its episode page.
- [ ] Every new record names its artist only where a source does; every inference says so.
- [ ] Every cover row in the table names its artist; no row repeats its own title as "Made for".
- [ ] Nothing copyrighted is hosted; every artwork links to its source.
- [ ] `check:data`, both builds, `check:site`, `tokens -- --check` and `check:a11y` pass; CI green.
- [ ] Screenshots at 320 and 1440 px of the table, a new painting page, and an episode page that shows its painting.

## 9. Blessing-ready

Night Gallery's paintings and the shows' make-up and title design are the work of named craftspeople who are rarely
credited outside the end titles: Tom Wright, Jaroslav Gebr, William Tuttle, the MGM art department, Rob Bottin, Craig
Reardon, the matte painters of 1983, the 1985 and 2002 art departments. This category puts their names first, links to
the rights holders' and collectors' own pages instead of copying a single image, and credits the researchers whose
work it rests on: Scott Skelton and Jim Benson (*The Art of Darkness*), nightgallery.net, TV Time Machine, ISFDb's
volunteers, Sci-Fi-Movies and TVMaze.

## 10. Decided here (Adam reviews later)

- **D1. One record per named painting.** *Chosen:* a painting gets a record when a source names it by title; the
  remaining ~60 are in *The Art of Darkness* (print only) and are listed below as not done, with the reason.
- **D2. Who painted it.** *Chosen:* pilot paintings are credited to Jaroslav Gebr and series paintings to Thomas J.
  Wright, because Black Gate and PopMatters both say Gebr painted the pilot's and Wright every one after it, and SYFY
  Wire names "The Escape Route" as one of the few not by Wright. The paintings commissioned in 1972 for the syndicated
  *Sixth Sense* episodes are credited to Gebr (batch 3: the Argosy blog, Dangerous Minds and Psycho Drive-In say he
  painted them).
- **D3. Paintings show on their episode page** (`content_of` the Night Gallery episode), so artwork is content as well
  as a category.
- **D4. Book cover art is a new group** under Cover and comic art, one record per edition whose cover artist ISFDb
  names, shown on the book's page.
- **D5. Make-up, production design, matte paintings and title design get one record per production**, built from the
  published crew lists, rather than one record per person (the people already have pages).
- **D6. The Serling statue** joins Art and illustration (a new "Public art and memorials" group) without moving its
  Places record.
- **D7. A Show column** in the table, filterable, so a reader can see all the 1983 film's art at once.
- **D8. Publishing.** New records are approved by Claude under Adam's go-ahead, marked "Approved by Claude 2026-12-04"
  in the decisions ledger and listed in the review workbook.

## 11. Waiting on Adam

- The review workbook lists every new record and every decision above with a recommendation.

## 12. Found, for later

Each with the reason it is not done:
- **About 60 Night Gallery paintings** have no record: no online source names them; *Rod Serling's Night Gallery: The
  Art of Darkness* (Skelton and Benson, 2020) reproduces them but is print only.
- **The sculptor of the Serling statue** is not named: the Rod Serling Memorial Foundation credits the company
  (Statues.com, MARBLECast Products of Utah), and no source read names a person.
- **Openings of the 1959 series, seasons 1 (late) to 5:** "My Life in the Shadow of The Twilight Zone" counts six
  distinct openings, but no source read names who designed any after UPA's.
- **Public-domain or CC pictures of the artwork:** none exist. Every painting, cover and design is under copyright
  (decision 0009, link only), and a photo of the 2024 statue is a derivative work because US law has no freedom of
  panorama for sculpture. Checked 2026-12-04; nothing added.

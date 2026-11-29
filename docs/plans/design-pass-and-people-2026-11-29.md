# Design pass and People, 2026-11-29

**Date:** 2026-11-29, 21:08 UTC to about 03:10 UTC on 2026-11-30 (a six-hour autonomous window).

**What Adam approved** (thread "Polish site design and deepen People", 21:08 UTC, "All as recommended"):

- Item 5: first a design pass on the home page, the seven group pages, the tables and the record pages, using the
  design skills he listed; second, deepen **People**. The thread writes the People content plan, approves it itself
  and logs it here for Adam to review.
- Item 6: keep the site's look (the era themes, the fonts, the logo and the menu). Refine spacing, hierarchy,
  readability on phones and accessibility. No rebrand.
- Item 7: merge our own pull requests once every check passes; one summary with before and after screenshots.
- Item 8: off limits are accounts, DNS, Cloudflare and Bluehost settings, sign-in providers, Ko-fi and anything that
  costs money.
- Images, galleries, video embeds and audio players belong to another thread working at the same time; this plan does
  not build them. The Characters table and the Sources merge belong to the review-fixes thread.

## What the design review found (before screenshots, 1440 and 320 px, 1959 theme)

Read against the frontend-design, design-review and design-guide skills. The site's identity is strong and stays:
dark era palettes, Linden Hill display type, the concentric "spiral" hero, pill toggles. The problems are hierarchy
and use of space on record pages, worst on People:

1. **Person pages repeat themselves.** A credit appears up to three times: "Characters played", "Cast (10)" and a
   lower-case "actor (4)" built from the record's own credit list (Burgess Meredith: Time Enough at Last three times).
   The role line under the name says "Cast · Actor · Narrator".
2. **Person pages bury the facts.** Born and died sit under the pictures, far from the name; there is no birthplace,
   no age, no span of Twilight Zone work, no count of credits, no links to Wikipedia or IMDb, and nothing about who
   they worked with.
3. **Credits are grouped by role, not by work.** An actor who also narrated the same film appears in two lists; a
   reader can't see "what did they do on the 1959 series" at a glance.
4. **Wide screens waste the right half** of record pages below the header: every list stops at the reading measure
   with 600 px of empty space beside it.
5. Section headings built from data come out lower case ("actor", "narrator").

## Steps (one pull request each)

1. **This plan**, the People content plan below, and the Wikidata lookup script (`scripts/research/wikidata-people.mjs`).
2. **Person page rebuilt** (design and structure, no new facts):
   - Header: name, a plain role line without repeats ("Actor, narrator").
   - "At a glance" panel beside the text on wide screens, above it on phones: born, died (with age at death), years
     of Twilight Zone work (first and last dated credit), credits counted by series, links to Wikipedia, IMDb and
     Wikidata where the record has them.
   - Credits grouped **by where they happened**: each Twilight Zone series, the 1983 film, Night Gallery, other
     film and television, radio, print. One row per work, with every role and character on that row.
   - "Worked with most often": the people who share the most credits with this person (computed from the credits,
     no new facts).
   - Lower-case and duplicate role headings gone; the record's own `tz_credits` merge into the same rows.
3. **People facts from Wikidata** (content): places of birth and death, missing dates, Wikidata and IMDb ids, each
   with the Wikidata item cited as the source. Rules below.
4. **Site-wide refinements** found in the review: heading rhythm, table readability at 320 px, any accessibility
   issue the checks or the review turn up.
5. Release notes and the summary for Adam.

## People content plan (approved by the thread, 2026-11-29, for Adam to review)

**What a person page should answer**, in this order: who they are in one line; when and where they lived; what they
did on each Twilight Zone series and on Serling's other work; who they made it with; where to read more.

**Who is covered:** every person the site credits (2,466 real people with pages; 1,838 have their own record with an
own-words biography and sources). Nobody is dropped. Characters stay in Discover's People table as they are; the
review-fixes thread is adding their own table.

**New facts and where they come from:**

| Fact | Source | Rule |
|---|---|---|
| Wikidata item | The Wikidata item linked from the English Wikipedia article the record **already cites** | Matched by that sitelink only, never by a name search, so a namesake can't slip in |
| Place of birth, place of death | Wikidata P19, P20 | Shown as "City, State" for the US, "City, Country" elsewhere; cited to the person's Wikidata item |
| Born, died where the record has none | Wikidata P569, P570 | Day precision as a full date, month or year precision kept at that precision; cited to Wikidata |
| Born or died **different** from the record | Both, then the cited Wikipedia article | Corrected only when the Wikipedia article the record already cites agrees with Wikidata (the record had mis-copied its own source; the note on the Wikidata source says what changed). Kept when Wikipedia agrees with the record. Anything else is left alone and listed for a person to check |
| IMDb id | Wikidata P345 | Shown as a link only (no IMDb data copied) |
| Twilight Zone span, credit counts, collaborators | The site's own credits | Computed at build; no new claim |

**Never invented:** if Wikidata has no value, the page shows nothing for it. If the Wikidata item is not a human
(P31 = Q5), it is skipped and listed for later.

**Left out on purpose:** pictures (the images thread); film-by-film careers outside The Twilight Zone (Wikipedia and
IMDb links cover them, Movies Q2); spouses and family (not about the show, and privacy for living relatives).

**Blessing-ready:** every new fact names its source (Wikidata, CC0, with the item linked); biographies stay in our
own words; no copyrighted photos; living people get no birthplace detail finer than the city.

## Acceptance checks (pass or fail)

- [ ] No person page lists the same work twice.
- [ ] No lower-case role heading on any person page.
- [ ] Burgess Meredith, Rod Serling, Agnes Moorehead and a credit-only person (no record) render at 320 and 1440 px
      with nothing running past the right edge.
- [ ] Every new born, died, birthplace or death place value has a Wikidata source on its record.
- [x] No existing date was changed unless the record's own cited Wikipedia article and Wikidata both give the new one (85 records, each noted on its source).
- [ ] `npm run check:data`, `tokens -- --check`, both builds, `check:site` and `check:a11y` pass in CI.

## Decided here (Adam reviews later)

- Wikidata (CC0) is an acceptable source for dates and places, cited to the item; it is a secondary source, so any
  disagreement with an existing record is checked against the Wikipedia article the record cites (amended
  2026-11-29 after the lookup: 129 people disagreed; 85 dates corrected where Wikipedia and Wikidata agree, 33 kept
  where Wikipedia agrees with the record, 23 left alone and listed).
- Records whose only matching article is a relative's (the Serling family, Cindy Bridges, Sophia Macy) or a
  disambiguation page get nothing from Wikidata.
- Credits on person pages are grouped by series and medium rather than by role.
- The "Worked with most often" list shows up to eight people, at least two shared works each.

## Waiting on Adam

- Nothing blocks the work.

## Found, for later

Full lists with links: `people-facts-report.md` in the project files (people-2026-11-29).

- 16 records whose date disagrees with Wikidata and the cited Wikipedia article has no dated template (some are
  living people whose articles hide the date for privacy). Need a primary source; nothing was added to them.
- 7 records whose dates differ from their cited article by more than five years, which usually means the article is
  about a namesake (for example george-murdock, john-eldredge, robert-lansing). Their Wikipedia source needs fixing.
- 35 records cite a disambiguation page or a film article as the person's Wikipedia source; 35 cite an article that
  no longer exists. Each needs the right article found by hand (Wikipedia is blocked from the cloud).
- About 450 person records cite no Wikipedia article about the person, so the lookup could not reach them.
- The person page's Media section repeats some pictures; that belongs to the images thread.

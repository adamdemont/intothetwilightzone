# Deepen thin People pages and polish the site (window 10)

Date: 2026-12-11, 22:17 UTC to 2026-12-12 02:30 UTC (9:30 PM New York).

## What Adam approved

Adam, 2026-12-11 22:17 UTC: "Do whatever you can autonomously until 9:30 pm Eastern ... You have my approval to
approve whatever you see fit." The six questions in the thread were taken as recommended:

1. Order: fame and closeness to the show (Serling family and collaborators, original-series writers, directors and
   stars, then leads of the later series and the 1983 film), not link counts.
2. A finished person page: an own-words bio of about 120 to 200 words (Twilight Zone work first), full birth and death
   dates and places where sourced, and a short dated timeline. At least two sources where they exist.
3. Sources: Wikipedia and Wikidata, obituaries and trade papers, official studio or estate pages. IMDb is an
   identifier only. Anything unconfirmed is left out.
4. Living people: career facts only.
5. Quality pass: dead links, missing reasons or sources, A to Z slips, phone overflow.

Off limits: accounts, DNS, hosting, sign-in providers, Ko-fi, anything that costs money.

## Steps (one pull request each)

1. People batch 1: Serling family, historians and the original-series circle.
2. People batches 2+: original-series stars and directors, then later series.
3. Quality pass fixes.
4. Review workbook /mnt/project-files/window-2026-12-11/adam-review-2026-12-11.xlsx.

## Acceptance checks

- Every rewritten bio is 100+ words, in our own words, and every fact in it is in a cited source read today.
- Every new source entry has a title, URL, publisher and a "Read 2026-12-11" note.
- No private details of living people (family, health, addresses).
- All CI checks pass; pages viewed at 320 and 1440 px.

## Decided here (Adam reviews later)

- Ranking by mentions across the site plus judgement, listed in the workbook.
- Where Wikipedia disagrees with itself or with our record (a birthplace, a death date or place), the record
  keeps its value unless Wikipedia's text is clearly the better source, and the conflict goes in the workbook.
- Claims on the old short bios that the fetched source did not support were left out, not kept; each is a row in
  the workbook so a source can be found later.
- Episode titles, air dates and plot summaries come from our own episode records, which carry their own sources.
- Where a person's page credits them on an episode but the episode's cast list left them out, the name was added
  to the cast list (67 credits on 60 episodes, PR #198); seven of these came from a fresh source read.

## Waiting on Adam

- The review workbook: /mnt/project-files/window-2026-12-11/adam-review-2026-12-11.xlsx.

## Found, for later

- Philip DeGuere has no Wikipedia article; his page needs an obituary as its source.
- George T. Clemens, Bert Granet and Herbert Hirschman stay short for want of sources.
- Record pages: while the thumbs-up counts load, Favorite and Later sit after an empty space held for the counts.
  Moving the space to the end of the row failed the layout-shift check (0.11 and 0.14 on two pages), so it was
  left as it was.
- At the end of the window 1,372 of the 1,838 people pages are still under 80 words (PRs #189-#198 and batch 10
  rewrote about 400). Next in line: original-series guest stars, then Night Gallery and the later series' casts.
- Greg Yaitanes's Wikipedia article doesn't mention The Twilight Zone, so his page stays short until another
  source is found.

# Plan: Collect, second pass

**Date:** 2026-12-04 · **Status:** approved by Claude 2026-12-04 under Adam's autonomy window 8 (20:23 UTC, "Can you
work on aLL of those things autonomousLy for the next 6 hours whiLe approving things yourseLf without me needed",
until 2026-12-05 02:23 UTC). Every choice below is in *Decided here* for Adam to review; the items also go to the
window's review workbook (/mnt/project-files/window-2026-12-04/review-items-collect.csv).
**Follows:** docs/plans/research-collect.md (the first pass, 2026-11-24), decision 0017/0018 (Collect is one table,
the category a column only, no category or shelf links), CLAUDE.md (a reason and a source on every record, never
invent facts, no money and no shop links promoted).

## 1. Where Collect stands (read from the built table, 2026-12-04)

777 rows: 207 comics, 177 books, 101 home video, 89 magazines, 45 scripts, 39 figures, 32 soundtrack albums and a long
tail of prints, props, posters, pinball, trading cards, replicas, masks and souvenirs. Problems found:

1. **Other shows' DVDs are marked Official.** 46 home video rows are releases of other works that reference the show
   (ALF, Buffy, Garfield and Friends, Robot Chicken...). Each is marked "Official", which on this site means "made,
   licensed or published by the franchise or by Rod Serling". They are not Twilight Zone products.
2. **The same item twice.** Where a release has its own record and is also a row on its show's release table, both
   rows show (the 1983 film's 2007 Blu-ray and HD DVD, its new Blu-ray, Fan Favorites, The Complete '80s Series, the
   2012 Blu-ray box, the 2019 series' Season One DVD). Adam's rule (2026-11-28): one row per item.
3. **Wrong "Physical, digital or both".** A t-shirt and a make-up appliance read "Both" because their descriptions
   contain words like "online".
4. **Missing years and makers.** 22 of the merchandise rows have no year; one maker reads "Home video".
5. **Thin spots:** few items made before 1999; nothing for the 2009 stamp in the table; some Bif Bang Pow! releases
   lack a date and a non-shop source.

## 2. What this pass does (one pull request)

- **Official means Twilight Zone official.** A home video release takes the official mark of the work it releases:
  the Twilight Zone series, the 1983 film, Night Gallery and Serling's own films stay Official; another show's DVD is
  "Unofficial and inspired", like the show itself.
- **One row per item.** A release record says which release-table row it is (`details.release_row`), and the table
  shows the record only.
- **Physical shelves are physical.** Objects (figures, cards, clothing, props, replicas, prints, collectibles) read
  Physical unless the record says otherwise (`details.medium`).
- **Fill gaps from sources:** years, makers, edition sizes, with reference sources (maker announcements, news reports,
  museum and checklist sites) beside any shop pages already cited.
- **New records** found in research, each with a source, relevance tier and reason (section 4).
- **Landing page:** a short own-words introduction to collecting the show, what each column means, and how a fan
  can track what they own.

## 3. On every record
What it is, maker, year, edition size where known, licence (stated only where a source states it), the episode it
depicts, and its sources. Images are never copied.

## 4. Research list (sources first, shops never promoted)
Postage stamps, museum-held items (The Henry Ford, the National Postal Museum), trading-card checklists
(nslists.com, TCDB), toy news (The Toyark, Daily Dead, MeTV, Superhero Hype), Bif Bang Pow! convention exclusives,
vintage items, 1983 film and 1985 series home video, Night Gallery collectibles, Rod Serling items.

## 5. Blessing-ready
Every product names its maker and, where a source states it, its licensor. Nothing is sold; no prices are promoted;
retailer pages are cited only as evidence that a product exists, beside a non-retail source wherever one was found.
Unlicensed items stay visible and labelled so collectors can tell them apart.

## 6. Acceptance checks
- No home video row of another show is marked Official.
- No item appears twice in the Collect table.
- No object on a physical shelf reads "Digital" or "Both" unless its record says so.
- Every new record has a source that is not a shop page, a reason and a decision.
- CI passes: check:data, tokens, both builds, check:site, check:a11y. Screenshots at 320 px and 1440 px.

---

## Decided here (Adam reviews later)
- D1. Other works' home video releases are "Unofficial and inspired" (they stay in the table: never drop a record).
- D2. A release with its own record shows once, as the record.
- D3. Physical shelves read Physical by default.
- D4. New records are approved by Claude 2026-12-04 and listed in the review CSV.

## Waiting on Adam
- Nothing blocking.

## Found, for later
Each item says why it is not done.
- **Release years still missing** for some Bif Bang Pow! 8-inch singles, bobble heads and tin totes, three Sideshow
  12-inch figures, and the Trevco and 80sTees shirts: the maker, news and checklist pages read give no date, and shop
  pages are not used to date things. The Sideshow Invader (2003) and the 2010 Talky Tina and Willie set were dated.
- **Night Gallery merchandise:** searches found no licensed Night Gallery toy, replica or card set; its home video is
  complete from the film records.
- **The 1985 series on VHS or laserdisc:** no US release found. Round two: Pioneer's Japanese laserdiscs of the 1985
  series were already a record and are now dated (vol. 10, 25 June 1990, Laserdisc Database).
- **Bif Bang Pow! two-packs and single-carded figures** (for example the Gremlin and Jason Foster two-pack and the
  Series 1 singles) are separate products with separate records; kept as separate rows.
- **Twilight Zone: The Movie's first home video date:** Wikipedia's "1983 in home video" says 20 December 1983; KQEK says
  about a year after the film. Both are on the film page; the earlier date is shown.
- **The Definitive Edition and Blu-ray season records** now stand behind their season rows instead of adding a row of
  their own.

### Round two (2026-12-04, 21:15 to 22:00 UTC, same window, PR after #175)
- **Home video makers:** a row made from a show's `releases:` now takes its label and date from that release, not from
  the show (the table had shown production companies such as NBC or ITC as makers). Sourced labels added for seven
  other shows' DVDs (DVDCompare, DVD Talk, British Comedy Guide, Wikipedia). Left without a label, with the reason:
  Flikken Maastricht season 1 and Hot Metal series 2 (no source names one).
- **Dated:** 3 3/4-inch Series 2 and 3 (2015), Kanamit's Cookbook set (SDCC 2012), Outer Space Suite LP (1983),
  Japanese laserdiscs (1990, 1998), Treasures of the Twilight Zone (1998), Kino's Night Gallery Blu-rays (2021) and the
  three theatrical posters (their films' release dates).
- **Fixed:** the Series 2 figure list (six figures, not three); "Music Box Records edition" was the Film Score Monthly
  CD sold by Music Box, so it is folded into the FSM record (duplicate_of, not deleted).
- **New:** Bif Bang Pow!'s "The Invaders" diorama (SDCC 2012), approved by Claude (D4).
- **Still undated, with the reason:** the 8-inch single-carded Series 1 to 5 figures, the tin totes, the bobble heads
  and the Bob Wilson / Don Carter set (Entertainment Earth's product and news pages carry no dates and only shops list
  them); the Sideshow Kanamit, Gremlin and Eye of the Beholder figures (Toymania says only that they came before the
  2003 Invader). The colour SDCC bobble heads cite a Dread Central SDCC 2012 report that does not mention them, so no
  year is taken from it.


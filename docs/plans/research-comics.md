# Content plan: Read > Comics

**Date:** 2026-12-02 · **Status:** self-approved overnight. Adam (2026-12-02 00:50 UTC): "Work autonomously on A, B,
C, and D until you have completed each. I won't be back online until 4am tomorrow." Comics is one of the four. Every
structural choice below takes the recommended answer and is logged under *Decided here* for Adam to review.
**Checklist:** docs/archive/RESEARCH_CHECKLIST.md, Read. **Follows:** docs/plans/research-read.md (the first Read pass,
2026-11-24, which credited every Gold Key issue), docs/plans/research-books.md (the model for this second pass),
decision 0005 (records with sources are included; fan votes flag doubtful ones), decision 0009 (covers are never
hosted), the Serling rule, and "media are never categories".

The Comics table (/read/comics/) holds every comic book, graphic novel and comics collection published as The
Twilight Zone, adapting a Serling script, or about Rod Serling, plus unofficial comics that parody or pay homage to the
show.

---

## 1. Where Comics stands (main at 25186a9, 2 December 2026)

**188 records**: Gold Key and Whitman 91 issues plus 8 Mystery Comics Digest issues, Dell 4, Now Comics 25, Walker &
Company 8 graphic novels, Dynamite 28, IDW 13, World Distributors 2 (UK), Editorial Novaro 2 (Mexico), Western and
Cayuga promotional comics 4, BOOM! Studios 1 (*Planet of the Apes: Visionaries*).

**What is wrong or missing** (counted from the records):
- **Contents live in prose.** An issue's stories are a sentence in its description; there is no list of stories with
  their page counts, writer and artists, and no way to see which story became which foreign reprint.
- **Adapted episodes are linked on 5 comics only.** The Walker graphic novels each adapt one episode; Now Comics and
  Dynamite also adapted or continued episodes.
- **Shop links.** 131 records carry an Amazon id shown as a link, and 110 cite MyComicShop (a shop) as a source. The
  site makes no money and recommends no shop.
- **84 records have no Grand Comics Database link**, the standard free reference for comics.
- **Not yet searched systematically:** the IDW 2025 series beyond the first issues, Dynamite's variant covers and
  collections, editions published abroad (Australia, South Africa, the Philippines, the UK, Mexico), comics that
  reprint the Gold Key stories, and unofficial comics that parody the show or feature Rod Serling as a character.

## 2. Sources

The **Grand Comics Database** (comics.org) is the main source: volunteer-built, CC BY-SA 4.0, with every issue's
stories, page counts, credits, dates, prices, ISBNs and reprints. It refuses automated reading from the cloud, so it is
read page by page in a desktop browser, paced (one page every few seconds). Facts are restated in our own words and
every record credits the GCD and links its issue page. Publishers' pages (IDW, Dynamite, Penguin Random House for
Walker/Bloomsbury and IDW collections), Tebeosfera (Spanish-language comics catalogue) for the Mexican editions, and
Wikipedia for context.

## 3. On every comic page

- **Header:** "Comic" with its kind (issue, one-shot, annual, digest, graphic novel, collection), the series, the
  cover date.
- **Facts:** series, publisher (linked to Organizations), cover date, on-sale date where known, price, pages, ISBN,
  creators with roles (linked to People), country and language for editions published abroad, official or not and why.
- **About:** our own words.
- **Contents:** each story or feature in order, with its kind and pages, writer and artists; a story that adapts an
  episode links to it.
- **Reprinted in:** where the GCD records the stories reprinted (Gold Key stories in Germany's *Gespenster
  Geschichten*, Mexico's *Domingos Alegres*, and others), as plain text with the GCD link. These are not records of
  their own.
- **Variants:** cover and price variants listed inside the issue, not as separate rows.
- **Find a copy:** the GCD issue page, the publisher's page, WorldCat (libraries) for books with an ISBN. No shops.
- **Sources** for every fact, crediting the GCD's volunteer indexers.

## 4. The table

Title · Series · Issue · Cover date · Publisher · Creators · Adapts · Country (hidden filter) · Official. Sort by
series then issue (default), cover date, title. One row per issue.

## 5. Steps (one pull request)

1. Read every Twilight Zone series and issue on the GCD (42 series), plus searches for stories titled after the show
   and for Rod Serling as a character.
2. Fill the existing 188 records: contents, credits, prices, pages, dates, ISBNs, GCD links, adapted episodes;
   replace shop sources with the GCD; merge variant records into their issue (keys kept, `duplicate_of`).
3. Add the missing comics, each with its relevance tier, reason and source.
4. The comic page sections in section 3 and the table in section 4. Screenshots at 1440 and 320.

## 6. Acceptance checks

- [x] Every comic has a source a reader can open, and a GCD link where the GCD has the issue.
- [x] No shop links on comic pages; no hosted covers.
- [x] Every issue the GCD indexes (except Tales Between Light and Shadow, not indexed) shows its contents with page counts and confirmed credits.
- [x] Every comic that adapts an episode links to it.
- [x] No issue appears twice; every old key keeps its decision.
- [x] `check:data`, both builds, `check:site`, `tokens -- --check`, `check:a11y` pass; CI green.
- [x] Screenshots at 320 and 1440 of the table, a Gold Key issue, a Walker graphic novel and an IDW issue.

## 7. Blessing-ready

Every story names its writer and artists where they are known, including the Gold Key artists who were never
credited in print (credits come from the GCD's researchers and comics historians, and are labelled as their
identifications). Publishers and licensors are named on every issue. No cover or page is copied: links go to the
GCD, publishers and libraries. The GCD's volunteer indexers are credited on every page that uses their data.

## Decided here (Adam reviews later)

- **Q1 Scope.** In: every comic published as The Twilight Zone in any country or language; Serling-scripted comics;
  comics about Serling; collections of any of these; unofficial comics that parody the show or put Serling in a story
  (tagged tangential, unofficial shelf). A Gold Key story reprinted inside another anthology abroad is listed on the
  original issue's page, not given its own record. *The Twilight Man* (Koren Shadmi's graphic biography) stays in Books,
  where its decision is.
- **Q2 Variants.** One record per issue; cover, price and logo variants are listed inside it. Records that are variants
  of another issue get `duplicate_of` (their keys keep their decisions).
- **Q3 Credits.** Credits the GCD marks uncertain ("?") are left out of the credit lists and named in the source note,
  as in the first pass.
- **Q4 Shops.** Amazon links are no longer shown on comic pages; MyComicShop and Atomic Avenue citations are replaced
  by the GCD wherever the GCD gives the same fact.
- **Q5 New records.** The 22 comics found tonight are added, each sourced and tagged with its relevance. They stay
  **pending** (not on the public site) until Adam approves them: writing include decisions on his behalf is blocked, so
  each is a row on his overnight review list with "Approve" recommended.
- **Q6 Parodies.** Unofficial comics that parody the show (National Lampoon's "The Twilight Zone: Pants on Fire",
  Elftrek's "The Hoolittle Zone", the Simpsons strip "The Mixed-Up Catchphrases Zone") are stories inside other
  comics, so they are Legacy works with a connection to what they parody, not rows in the Comics table.
- **Q7 Foreign anthologies.** Gold Key stories reprinted inside foreign anthologies (Avontuur Classics, Hiper, Au-delà du
  réel and others) are listed as text under "Reprinted in" on the original issue. Foreign comics published *as* The
  Twilight Zone (Australia, the Philippines, South Africa, Germany, Mexico's Dimensión Desconocida issues) get records.
- **Q8 Mexican Domingos Alegres.** Two issues the GCD shows reprinting Twilight Zone stories without the title on the
  cover (#438, #645) get records tagged related; their descriptions say this is read from the GCD contents.

## Result (2 December 2026)

210 comic records (188 before, 22 new), 3 of them variant records folded into their issue. 201 link to their GCD
issue. 1,012 contents rows with page counts and confirmed credits; 314 stories show where they were reprinted; 60
variants listed inside their issues; 13 comics link the episode they adapt (all 8 Walker graphic novels plus Now and
IDW issues). No comic page links to a shop. Records that had no other source than a shop now cite the GCD, except
the Mark Jewelers editions (below).

## Waiting on Adam

**Answered 2026-12-04:** Adam approved every row of this category in the overnight review sheet
(adam-review-2026-12-02-0600.xlsx), including every decision listed here and the publishing of every pending
record. The records are published (decisions dated 2026-12-04). The items below are kept as a record of what was asked.

- Approve or reject the 22 new comics and the 2 new Legacy works (overnight review list, review-items-comics.csv).
- Q1 to Q8 above.

## Found, for later

Each has a concrete reason it is not done tonight.
- **Comics that mention the show, story not yet read:** *American Splendor* #15, *Heroes Now: Patriot*, *Colección Misión
  Imposible* #23, and a *Heavy Metal* feature titled "The Twilight Zone Companion". The GCD gives only a title; adding
  them needs the story itself or a second source.
- **Rod Serling as a character:** *Mad* #74, Fred Hembeck's 1980 #2 and *Punchline* #7 are named in fan lists, but no
  index we could reach confirms the story. Needs a source.
- **"Rod Serling Recalls"**, an interview in Marvel's *Planet of the Apes* #1 (1974), reprinted in the UK weekly #12.
  It is media (an interview), so it belongs on Serling's and the Apes film's pages, not in Comics; the Essays thread or
  the Media Library owns it.
- ***The Art of George Wilson*** (Hermes Press, 2025): an art book of the Gold Key painted covers. The GCD shows it
  reprinting 12 Twilight Zone covers (listed under "Reprinted in"). It belongs in Books or Artwork, which other
  threads own; not added tonight.
- **Three Cayuga mini-comics** may be the same printings as the 1976 Western mini-comic. The GCD lists them apart and
  gives no page count; left as they are until a scan or an indexer confirms.
- **Mark Jewelers editions (#46 to #59)** still cite only MyComicShop, a shop. The GCD has no Mark Jewelers entry for
  them. Needs a non-shop source (Overstreet, or the GCD adding them).
- **Credits the GCD no longer confirms** (Bob Eggleton, Ken Steacy, Giorgio Cambiotti, Suly Velazquez and a few others)
  are left off and named in each record's source note. If a printed credit is found, they can return.
- ***Tales Between Light and Shadow*** (IDW) has no GCD entry yet, so it has no contents list.
- ***Stories from The Twilight Zone*** (Bantam, 1979): which episodes its comics adapt is not recorded anywhere we could
  read.
- **Tebeosfera** (the Spanish-language catalogue) refuses automated reading, so the Mexican issues rely on the GCD alone.

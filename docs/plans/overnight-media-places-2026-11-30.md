# Overnight: official music and video, more pictures, Places and Events

**Date:** 2026-11-30 (00:52 to about 09:45 UTC). **Approved by Adam** (project chat, 2026-11-30 00:51 UTC): "Keep
working autonomously until 5am. You have permission to approve things. I will provide notes if I want to modify
anything." Earlier the same night (21:08 UTC) he asked for "as many images as you can legally post", embedded videos,
"clips of the theme music" and audio players. The coordinator set the order: official theme music and video, then
pictures for the record types that still lack them, then a deep quality pass on Places and Events with a content
plan this thread writes and approves itself. Off limits: accounts, DNS, Cloudflare and Bluehost settings, sign-in
providers, Ko-fi, anything that costs money. Merging when every check passes is Adam's standing rule.

Rules followed: decision 0009 (pictures), decision 0019 (players), CLAUDE.md (sources on every fact, credit, A to Z).

## Content plan for Places and Events (self-approved under Adam's 00:51 UTC go-ahead)

### What a real place page must hold

1. **What it is and why it matters**, in our own words, without the "Twilight Zone connections:" boilerplate left
   by the 2026-11-19 import.
2. **Where:** city, region, country on every record; a street address where the place has one and it is public
   (never a private home's house number unless a public marker or the cited source gives it as a landmark);
   coordinates with their source (the place's own Wikipedia article, or OpenStreetMap for an address), marked as
   exact, or the town's centre when only the town is known.
3. **Can you visit?** Status in plain words: open to visitors, standing (private, view from the street), demolished
   or replaced, or not known. Every status a source supports; "not known" otherwise.
4. **What happened there:** the episodes and films shot there (with series and year), the events held there, and
   for Serling's places the years he was there.
5. **At least two sources** where two exist, each with a real title and publisher (not a bare domain).
6. **A picture** when a free one exists (decision 0009), looked at by eye.
7. **Nearby places** on the site (within 25 km), so a visitor can plan a trip.

### What an in-story place (a setting) must hold

Its name as said or shown in the story (or a plain description when the story never names it), the episodes it
appears in, and a source for the name. No pictures (they would be frames).

### What an event page must hold

1. **When:** a date (or a start and end) written the same way on every record; "annual" events say since when and
   the latest edition with a source.
2. **Where:** the venue, linked to its place page when the site has one.
3. **Who:** the organiser, linked to its organization page when the site has one.
4. **Coming up or past**, worked out at build from the dates.
5. **At least two sources** where two exist, titled.

### Gaps found in the audit (2026-11-30, 01:00 UTC)

- 75 real places: 43 have no coordinates of their own, 27 rest on one source, 2 have no kind, 15 say status
  "unknown", many notes end with import boilerplate, and the page shows status as a raw code ("extant").
- The place page has no "Events here", no "Nearby" and no plain-words "Can you visit?".
- 179 events and milestones: dates are written five different ways (`date`, `dates`, free text), the venue sits in
  `location`, `place` or `venue` and never links to the place page, 77 rest on one source, and many sources are
  titled with a bare domain ("wskg.org").

## Steps (one pull request each)

1. **Official theme music and video.** Search YouTube on GitHub (scripts/media/search-media.mjs on the
   `claude/media-fetch` branch) for uploads by the rights holders: CBS and Paramount channels, the labels'
   auto-generated "Topic" channels (official releases), the artists' own channels, and institutions such as the
   Television Academy Foundation. Embed only those; fan uploads stay links.
2. **Pictures for places, organizations and events.** For every real place, organization and event without a
   picture: Commons files within 300 m of the place, files named for the record, and the lead pictures of the
   Wikipedia articles each record cites. Free licenses only, each looked at by eye on contact sheets. Books,
   comics, magazines and games are not searched: their pictures would be covers, box art or machine artwork
   (decision 0009).
3. **Places data.** Every gap above that a source can close: coordinates, status, sources, kinds, notes.
4. **Place and event pages.** Plain-words status and a "Visiting" fact; "Events here" and "Nearby" on place pages;
   When / Where / Organiser facts on event pages linking to place and organization pages.
5. **Events data.** One date form (`date`, `end`, `recurs`), venues linked to places (`place_ref`), titled sources,
   second sources, and editions announced for 2026 and 2027.

## Acceptance checks

- Every check in CLAUDE.md passes in CI on each pull request.
- Every embedded video or song names a rights-holder uploader that YouTube's own oEmbed reports.
- Every new picture was looked at on a contact sheet and names creator, license and source page.
- Every real place has city and country, a status in plain words, and either coordinates with a source or a stated
  reason there are none.
- Every event has a date in the one form and a venue; every venue the site has a page for is linked.
- No fact added without a source; anything not verified is left out and listed below.
- Screenshots at 320 and 1440 px of a place, an event, the Places table and a page with a new player, saved in
  /mnt/project-files/overnight-2026-11-30/.

## Decided here (Adam reviews later)

- **Coordinates** come only from the place's own Wikipedia article or from OpenStreetMap's record for the named
  building, park or street (cited on the page as "OpenStreetMap: ... (map data © OpenStreetMap contributors)").
  A street-level match for a private home is not used (Anthony's house in Granada Hills keeps its town position).
- **Nearby** uses only exact or venue positions, never a town's centre, so no distance is guessed; straight-line
  distance, 25 km, at most 12 places.
- **Status words:** open = "Open to visitors", extant = "Still standing", demolished, replaced, unknown = "Not known".
  The page does not promise access to private property.
- **"Twilight Zone connections:"** paragraphs from the 2026-11-19 import now show as a "Tie to the show" fact;
  the record text is unchanged.
- **SerlingFest and the Rod Serling Film Festival** were records in both Places and Events. The place records now
  point to the event records (`duplicate_of`) and their addresses forward (301). Decisions keep both keys.
- **Event dates** stay as written in each record; the page reads them into one form ("September 19–21, 2025").
  Lectures read the same way and label their maker "Speaker"; honors say "Given by".
- **New records** (H&I's New Year's marathon, the Everson Museum's 2025 Serling evening) are published under
  Adam's 2026-11-23 inclusion rule, noted in data/review/decisions.json.
- **Embeds** (PR #152): only channels YouTube's oEmbed names as the rights holder or its official release ("Topic"
  channels, Paramount Plus, The Twilight Zone, SNL, CBS Sunday Morning, the Paley Center, Disney Parks, the Library
  of Congress, the Television Academy Foundation). Re-recordings (Geek Music), radio re-uploads and fan uploads stay
  links. A second Dick Cavett upload with a reworded title was skipped as a likely duplicate.
- **Pictures:** 36 accepted from 25 contact sheets; a building photo stands for an organization when it is the
  organization's own headquarters or works. Rejected: files showing a different place (other Tower of Terror parks,
  a carousel shown for the gazebo), the 1982 accident wreck (respect for the victims), logos, covers and booths.

## Waiting on Adam

- Nothing.

## Found, for later

- The 2009 stamp record puts the Forum at "236 State St"; the Forum's own record says Washington Street and its
  Wikipedia article gives no street number in the lead. Needs one source to settle.
- 13 filming locations still rest on one fan source (Chris Bungo Studios, Phantom of the Backlots, Martin Grams,
  Hollywood North Buzz, Set-Jetter, Lightpainter); no second published source was found in the Wikipedia search.
- 20 real places have no exact position: demolished MGM sets, private homes, whole cities, archives inside larger
  buildings, and Paris's Tower of Terror (OpenStreetMap had no match under that name).

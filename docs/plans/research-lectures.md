# Content plan: Listen > Lectures (second pass)

**Date:** 2026-12-04 · **Status:** self-approved inside Adam's autonomy window. Adam (2026-12-04 20:23 UTC, project
chat): "Can you work on all of those things autonomously for the next 6 hours while approving things yourself without
me needed." Lectures was one of the four things listed. Every choice below took the recommended answer and is listed
under *Decided here (Adam reviews later)*. Records are marked "Approved by Claude 2026-12-04" in the decisions ledger.
**Follows:** docs/plans/research-attend.md (first pass, 2026-11-24), docs/plans/research-essays.md (the Essays
boundary: speech and lecture kinds belong on Lectures), the Serling rule (anything he touched is in), decision 0005
(records with sources are included), decision 0019 (players: embed only from the rights holder's or an institution's
own upload) and the copyright rule (link, never copy).

The Lectures table (/listen/lectures/) holds Rod Serling's own speeches, lectures and teaching, talks about him and
the show by scholars, family, writers and fans, and The Twilight Zone in the classroom.

---

## 1. Where Lectures stands (main at dc7951e, 4 December 2026)

**44 rows** on three shelves: Rod Serling's lectures and teaching 20, Talks about the show 12, In the classroom 12.

**What is wrong or missing:**
- **Five of Serling's talks are listed twice**, once as an event (`works`) and once as a text (`essays`): Library of
  Congress 1968, Moorpark College 1968, UCLA 1966, Elmira College 1975 and the Ithaca "Writing for Television"
  recordings. The first pass noted this and left it for later.
- **Serling's campus talks are thin.** Archive catalogues and campus papers name talks that are not on file:
  the University of Wisconsin (1964), the University of Missouri's RFK symposium (1970), the University of Kansas
  (1971), Syracuse (1971), San Diego State (1973), Auburn (1973) and the Utica College commencement (1973), plus his
  guest teaching at Sherwood Oaks Experimental College and the 1964 civil-rights speech he wrote for Dick Van Dyke.
- **Talks about the show stop at a dozen.** SerlingFest's own programme talks (2024 and 2025), conference keynotes
  (Zicree 2006, George Clayton Johnson 2009), an NYU cinema-studies talk (2017), a public-library lecture with its
  video (2021), a collector's film-show lecture (2016) and the Westport Library symposium video are missing.
- **The classroom shelf** has no free national lesson sets beyond Massachusetts and the Library of Congress.

## 2. Scope

**In:** a talk, speech, lecture, keynote, commencement address, sermon, seminar or class given by Rod Serling or
about him, The Twilight Zone, Night Gallery or his work; courses and lesson materials built on the show.
**Out (other tables):** interviews (media on the person, and Articles), panels that are mainly screenings (Events),
podcasts (Podcasts), printed essays (Essays). A Serling speech whose text is online also shows on Essays as one of
"Rod Serling's own essays and speeches".

## 3. On every lecture page

Header (kind, speaker, date), facts (speaker, date, venue, event, length, archive and item number), a description
in our own words that claims only what the source shows, the recording or transcript as a link or, when the uploader
is the institution or the speaker, a player, and sources. Speakers link to People, venues to Places, events to their
Events page, holders to Organizations.

## 4. The table

Title · Kind (Serling speech, Serling lecture, Serling's teaching, Talk about the show, University course, School
lesson) · Speaker · Where · Date, with search, sort and Kind/Speaker/Where filters (unchanged). **New column:
Recording** (Video, Audio, Transcript, Archive only, None known), so a reader can find the talks they can play.

## 5. Sources and fetch budget

Archive catalogues (Wisconsin Historical Society, San Diego State, University of Missouri, Pacifica Radio Archives,
Unlocking the Airwaves), campus papers (University Daily Kansan), college histories (Utica), the Rod Serling Memorial
Foundation's programmes and newsletters, organisers' pages and the uploaders' own channels. About 60 reads.

## 6. Steps (one pull request)

1. This plan, the new records, the five duplicate pairs merged (the `works` record kept, the `essays` record marked
   `duplicate_of` it with a redirect), the Recording column, review rows.

## 7. Acceptance checks

- [x] No talk appears twice on the Lectures table.
- [x] Every new record has a source a reader can open and a description that claims nothing the source doesn't show.
- [x] Players only where the uploader is the institution, the organiser or the speaker; everything else is a link.
- [x] Serling's speeches with text online still show on Essays.
- [x] `check:data`, `tokens -- --check`, both builds, `check:site` and `check:a11y` pass; CI green.
- [x] Screenshots at 320 and 1440 of the table and a new lecture page.

## 8. Blessing-ready

Serling spent his last decade teaching and speaking, and these talks are the best record of his voice outside his
scripts. The site names the archive that keeps each recording (Wisconsin, San Diego State, Missouri, Pacifica, UCLA,
Cal State Fullerton, Ithaca College) and its item number, plays only what the institution or speaker posted, links
everything else, and never transcribes or reprints his words beyond a short quotation already printed by the source.
Organisers (the Rod Serling Memorial Foundation, the Bundy Museum, libraries and universities) and speakers are named
on every record.

## 9. Decided here (Adam reviews later)

- **D1. Merge the five pairs.** The `works` record (the event, with place and date) is kept; the `essays` record's
  links and recordings move onto it, and the `essays` record is marked `duplicate_of` with a 301 redirect.
- **D2. A Serling talk with a text online shows on Essays too** (keeps the Moorpark speech on Essays after the merge).
- **D3. SerlingFest programme talks are one row each** (the screening introductions are not). When the schedule gives
  only a title, the description says so.
- **D4. Talks known from one memoir or one attendee** (Syracuse 1971, Auburn 1973) are included at medium confidence
  and say whose account they rest on.
- **D5. The 1964 Coliseum speech** is Serling's (he wrote it) and its delivery by Dick Van Dyke is said plainly; Van
  Dyke's 2023 reading on his own channel plays on the page.
- **D6. Commercial lesson-plan sites** (Storyboard That) are listed like any other resource; nothing is endorsed.
- **D7. Recording column** added to the table.

## 9a. Second round (2026-12-04, same window)

Recordings found for talks that had none: the Rod Serling Memorial Foundation's own YouTube streams of seven of the
eight SerlingFest 2024 talks (now played on their pages) and of the SerlingFest 2025 Saturday programme (on the
festival's page); the text of Frank Spotnitz's 2025 keynote in the foundation's newsletter; the Antioch seminar's
file in Serling's Wisconsin papers. Six more talks: Mark Dawidziak's "Mark Twain and Rod Serling" (2017, with the
Center for Mark Twain Studies' recording), Serling at the University at Buffalo (1974), Joseph Dougherty's and Jonah
Tulis's SerlingFest 2025 talks, the foundation's 50th-anniversary tribute (2025) and Anne Serling's 2013 library
reading.

## 9b. Third round (2026-12-04, same window)

Ithaca College's own announcements gave the 2008 conference ("The Life and Legacy of Rod Serling", new event record)
and its Emmett Till talk, and the 2011 conference's dates (corrected from "October, not verified" to September 9-10),
keynote (Bill D'Elia) and two titled papers. The Bundy Museum's schedule gave five talks at its 2023 Rod Serling
Legacy Conference. The 2013 conference's programme could not be read (the fan forum that holds it refused the reader).

## 9c. Fourth round (2026-12-04, same window)

Ithaca College's Intercom gave the titled talks of the 2006 and 2009 conferences (seven records). The foundation's
SerlingFest 2026 schedule (May 2026) gave fourteen sessions, added as listed there with medium confidence because a
schedule published in advance may have changed on the day. "Make that Magic Live" was left out: the schedule names its
presenters only by first name. The 2013 Ithaca programme is still unreadable (the forum that holds it returns an error).

## 9d. Fifth round (2026-12-04, same window)

Looked for recordings of the conference and SerlingFest talks: none found online (the Twilight Zone Podcast's SerlingFest X
recap is a discussion, not a session recording). Added Ari Kissiloff's 2009 conference slideshow, UCLA's 2021 online
"It's Mental Work" programme with Anne Serling, and a 2026 Paley curator talk that names the series (tangential).
J. Michael Straczynski's memory of Serling reviewing his work at a Southwestern College career day (CSUDH, 2024) has no
date for the career day, so it is not a record.

## 10. Waiting on Adam

- The review rows are in /mnt/project-files/window-2026-12-04/review-items-lectures.csv for the window's workbook.

## 11. Found, for later

Each with the reason it is not done:
- **USC address, 17 March 1970:** Wikiquote cites a "Commencement Address at the University of Southern
  California" on that date; no second source was found, and March is not USC's commencement month. Not added.
- **Speaking-engagement files 1960-1971** (Wisconsin Historical Society, boxes 35-38) list every talk Serling booked;
  the folder contents are not online. Reading them needs a visit or a paid scan.
- **James Gunn interview year:** the site dates the Kansas interview film 1970; the Kansan dates Serling's Kansas
  talk 25 March 1971 and says he came "in the early 1970s". The film may have been made on that visit; not changed.
- **The Making of The Twilight Zone (Poughkeepsie Public Library):** the calendar page gives no date or presenter.
- **UF "Serling @ 100" exhibit and marathon (2024-25)** is already on Events (no talk in it); the Front Row Classics
  Zicree episode (NPR Illinois, 2026) is a podcast interview, for the Podcasts feeds, not a talk.
- **Joseph Dougherty and Jonah Tulis at SerlingFest 2025:** done in the second round (the newsletter's PDF lists them
  as presentations under those titles).
- **No Christmas This Year (Tom Elliot, SerlingFest 2024):** the only one of the eight 2024 talks the foundation did
  not stream; no recording exists online.
- **Vince Gilligan on Serling at the Paley Center (2025)** is an Events item (a conversation during Pluribus's launch),
  with no date given in the newsletter.
- **A Neville Goddard lecture Serling is said to have attended** rests on one oral account; not added.

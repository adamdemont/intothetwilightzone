# Plan: full casts for The Twilight Zone Radio Dramas

**Date:** 2026-12-04 · **Status:** self-approved in autonomy window 8. Adam (2026-12-04 20:23 UTC, project chat):
"Can you work on all of those things autonomously for the next 6 hours while approving things yourself", where the
list included the radio casts. Follows docs/plans/research-radio.md (Q7: full cast where a source lists it).

## Where it stood
176 episode records. 152 named only their star; 24 listed more of the cast (6 from the BBC Radio 4 Extra listings,
the rest from Adam's research spreadsheets). The BBC listings are the fullest source, but bbc.co.uk can only be read
with Adam's say-so (asked on a card in the thread, 2026-12-04).

## Source used
IMDb's "Full cast & crew" page for each episode of "The Twilight Zone Radio Dramas" (tt28442426), read in the
Claude browser pane on Adam's computer on 2026-12-04 (IMDb refuses automated fetches from the cloud). IMDb lists the
cast in credits order with the parts played. It is edited by its users, so every episode cites its own IMDb page,
and confidence stays as the record had it.

## Steps (one pull request)
1. Read every episode's IMDb cast page; add the 17 missing IMDb ids.
2. Add the cast to `voiced_by` in IMDb's credits order (earlier sourced names kept), the parts in a new
   `cast_roles` field, and the IMDb page as a source. Names are matched to People records by IMDb id, then name,
   then aka, so cast members link to existing pages.
3. Episode pages show a Cast line with each part; the "Full cast" note stays where the cast list names only the
   star and the announcer. The series page counts full casts without the announcer.

## Acceptance checks
- Every episode whose IMDb page names more than the star has that cast, cited to that page.
- No cast member link 404s (`npm run check:site`); all CI checks pass.
- Each episode still without a full cast is listed with the reason.

## Decided here (Adam reviews later)
- IMDb is an acceptable cast source when cited per episode (it is user-edited; the BBC listings, when allowed, rank higher).
- Doug James is listed as the announcer on every episode where IMDb credits him; he does not count toward "full cast".

## Waiting on Adam
- Whether the BBC Radio 4 Extra pages may be read in his browser (the card in the thread). They would fill the
  episodes the BBC broadcast.

## Result (2026-12-04)
- 176 IMDb cast pages read; the copy saved as data/research/radio-casts-2026-12-04/imdb-episode-casts.tsv was checked
  against the browser copy by checksum. 17 IMDb ids added.
- 87 episodes now list more than the star (24 before). 89 still name only the star: IMDb lists only the star and the
  announcer for them (The Jeopardy Room: not even the star; ours comes from Wikipedia).
- Guest stars from the Old Time Radio Researchers' broadcast log added to 29 episodes as "Special guest star".

## Decided here (Adam reviews later), continued
- Where IMDb and an earlier list spell a name differently, IMDb's spelling (tied to an IMDb profile) is kept: Karen
  Olson, Dana Bokor, Sam Derence, Brandon Paul Eells. "Jamie Brown" (spreadsheet) is Jamie Anne Allman on IMDb, as
  Pat Carter in Nick of Time; only the IMDb name is kept.
- Nothing in the Dark: the BBC credits Roslyn Alexander, IMDb gives the part (Wanda Dunn) to a separate "Roz Alexander"
  profile; the BBC name is kept. The BBC's "Jeff Morrow" is written "Jeff Marrow" as on IMDb, because the Jeff Morrow
  already on the site is the 1950s film actor (Elegy, 1960), a different person.
- Stacy Keach is listed in the cast only for The Bard, where IMDb credits him as William Shakespeare too.
- Guest stars left off: John Williams and Steve Cochran share names with people already on the site; Gary/Garry Lee
  Wright and Dave/David Kaplan are spelled two ways in the log.

## Step 2: BBC listings (Adam said yes on the card, 2026-12-05 03:59 UTC)
- The BBC broadcast 33 episodes (Radio 7 series 2, Radio 4 Extra series 3 and 4, and Night of the Meek; brand page
  b00h4qxs). Read in the browser pane 2026-12-05. Series 2 pages mostly name only the star.
- New cast names on 9 episodes; 93 of 176 now list more than the star. The six records that cited a CloudFront copy of
  the BBC pages now cite bbc.co.uk itself.
- The Howling Man: the BBC says it "stars Christian Stolte"; IMDb and Wikipedia give Fred Willard. Willard stays the
  star, Stolte is added to the cast.
- The BBC prints "Roz Alexander" in A Piano in the House but "Roslyn Alexander" in Nothing in the Dark; each is kept as
  printed (IMDb also has two profiles).

## Found, for later
- IMDb has three separate "Patrick Francis" profiles on these episodes (plus Patrick Cerny credited once as "Patrick
  Francis Cerny"); the site shows them as one Patrick Francis page. Needs a source that tells them apart.

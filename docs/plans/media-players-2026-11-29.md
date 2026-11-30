# Pictures, video and audio players

**Date:** 2026-11-29. **Approved by Adam** (project chat, 21:08 UTC, during the 6-hour run he approved): "add as many
images as you can legally post on IntoTheTwilightZone.com. If you have known video links, please feel free to embed
them too. Music could have clips of the theme music. Embedded audio players can be used for any audio clips (ie music,
podcasts, lectures, etc. Images can be displayed in various manners (ie gallery view with arrows for next and previous
images in the gallery, zoom in/out buttons, etc." Merging when every check passes is his standing rule; this window's
summary goes to him with screenshots at 320 and 1440 px.

Rules: decision 0009 (pictures) and the new decision 0019 (players). Copyrighted media is never copied: a video,
song or clip plays only in the player its rights holder or a public archive offers.

## Steps (one pull request each)

1. **Players.** A picture viewer for every record page with pictures (Previous/Next, Zoom in/out/Fit, keyboard,
   swipe, focus kept and returned, full credit under each picture). Click-to-play stand-ins for YouTube, Vimeo,
   Internet Archive, Spotify and SoundCloud players, which load nothing from those sites until pressed. A podcast audio
   bar that plays an episode's audio from the podcast's own feed, with Play buttons on podcast pages, the episode table
   and the "Podcasts" line of each episode page. Schema: `embed` and `uploader` on media items.
2. **Embeds switched on.** Every YouTube, Vimeo, Spotify, SoundCloud and Internet Archive link in the records checked
   with the host's own API (scripts/media/fetch-free-media.mjs --embeds, run on GitHub because this machine can't reach
   those hosts). `embed: true` only where the uploader is the rights holder, an institution that holds the recording, or
   the item is an Internet Archive public-domain or openly licensed item. Theme music only from official releases.
3. **More pictures.** For people, places and organizations with no picture, the lead picture of the record's own
   Wikipedia article when Wikipedia marks it free and its Commons page states public domain, CC0, CC BY or CC BY-SA.
   Every picture looked at before import (contact sheets), alt text written from what is visible, credit and license
   from the Commons page. Logos, posters, covers, screenshots and signatures are skipped.

## Acceptance checks

- Every check in CLAUDE.md passes in CI.
- The viewer opens from every record-page picture, moves with buttons, arrow keys and swipes, zooms with buttons and
  + / - / 0, closes with Escape or the close button, and returns focus to the picture that opened it. Checked at 320
  and 1440 px.
- No request goes to YouTube, Vimeo, Spotify, SoundCloud or the Internet Archive before a visitor presses Play (checked
  in the browser's network log).
- Every embedded item names its host and uploader; every new picture names its creator, license and source page.
- No page grows past the 1.5 MB limit; no layout shift over 0.1 on the slow-phone sample.

## Decided here (Adam reviews later)

- Players load on press, not on page load: no third-party cookies or tracking for visitors who don't play anything,
  and pages stay fast. YouTube plays from youtube-nocookie.com; Vimeo with "do not track".
- Podcast audio plays from the feed's own file (the address the podcast publishes for players), so the podcaster keeps
  the listen in their statistics. Nothing is copied.
- A video someone re-uploaded without being the rights holder stays a link, not a player, even if the host allows
  embedding (the blessing goal).
- Pictures are 640 px wide at most, as before; the viewer zooms up to 400%.
- Step 3 result (2026-11-29): 861 free pictures found; every one looked at on contact sheets; 784 imported, 77 left
  out. 37 were frames, screenshots or trailer grabs (decision 0009). 40 more were left out on sight: film or TV frames
  (Richard Erdman, Russ Conway, Russell Thorson, Ted de Corsia, Thomas Gomez, Vincent Price, Vladimir Sokoloff and
  others), magazine covers (Theodore Sturgeon's Weird Tales) and a shelf of book spines (DAW Books), the wrong person
  (Robert Lansing the Secretary of State, George Murdock the anthropologist, Leif Erikson's statue, Lana instead of
  Lilly Wachowski, a London square for Walker & Company), group shots that don't show which person is meant (Steve
  Franken, Sturla Gunnarsson, Terry Becker, Wood Harris), doubtful identity (Buck Houghton), a broken file, a doubtful
  license (Virna Lisi, "1960s?") and one suggestive set photo. Two-person press photos are kept with the alt text
  naming who is where.
- Step 2 result (2026-11-29): of 79 player-ready links checked on GitHub, 20 play on the page: Comedy Central's Key &
  Peele sketch, the Late Show's "Just the Twists", the Smokey Bear channel's 1968 Serling PSA, the UCLA Drasnin
  Communication Archive's two Serling talks (1966, 1971), Cal State Fullerton's 1969 lecture recording, the University
  of Mary Washington's Great Lives 2025 talk, Jonathan Napolitano's own film The Carousel, Tone Travelers' official
  release, three songs from the artists' own Spotify releases, six official videos from the artists' or labels' own channels (2 Unlimited, 311, Ministry, Rage, Rockwell, Rush) and the Planet 8 podcast's own upload. These items' rights now read "licensed" (posted by the rights holder or keeper). Left as links: fan
  re-uploads of commercials, interviews and clips, and every fan upload of a Twilight Zone theme (no official theme upload was found) (uploader not the rights holder), the "Hitchhiker" mash-up (made from
  other footage, maker not stated), magazine scans and an emulated video game on the Internet Archive, and the Library
  of Congress lecture copy on the Internet Archive (uploaded by a member, not the Library).
- Public-domain reasons are written in plain words from the Commons license tags (for example "Published in the US
  before 1978 without a copyright notice"); a picture whose only tag is the generic one says "Marked public domain on
  Wikimedia Commons."

## Waiting on Adam

- Nothing.

## Found, for later

- /credits/images/ is now 1,047 KB of HTML (limit 1.5 MB, target 300 KB) and /media/images/ 667 KB: split them into
  pages by letter or collection before more pictures are added.
- The 1,309 Wikidata matches from the People thread (people-2026-11-29/wikidata-people.json) could find pictures for
  people whose own Wikipedia article has no free lead picture; licenses need checking first.
- On person pages at 1440 px the Favorite / Later buttons sit indented under the type line (seen on Richard Thomas);
  belongs to the fan accounts layout.

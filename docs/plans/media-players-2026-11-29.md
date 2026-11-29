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

## Waiting on Adam

- Nothing.

## Found, for later

- (filled in as the work goes)

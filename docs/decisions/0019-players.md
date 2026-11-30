# 0019 Video, audio and the picture viewer

**Date:** 2026-11-29. **Decided by:** the "Add images, video and audio players" thread, on Adam's request in the
project chat (21:08 UTC: "If you have known video links, please feel free to embed them too ... Embedded audio players
can be used for any audio clips"), for Adam to review. Plan: docs/plans/media-players-2026-11-29.md.

## Decision

- **Copyrighted media plays only in its host's own player.** A video, song, lecture or clip is embedded only when the
  host offers an embed and the item was posted by the rights holder (an official channel, the artist's own release on
  Spotify or SoundCloud), by an institution that holds the recording (a university, library or archive), or is an
  Internet Archive item. Each one names its host and who posted it. Anything else stays a link (`embed` unset).
- **Nothing loads from another site until the visitor presses Play.** The page shows a play button with the title, host
  and uploader; pressing it swaps in the host's player (YouTube's no-cookie address, Vimeo with do-not-track).
- **Podcast episodes play from the podcast's own feed.** The Play button streams the audio file the feed publishes for
  players; nothing is copied, and the podcaster's host counts the listen.
- **Pictures open in a viewer** with Previous/Next, Zoom in/out/Fit, keyboard keys, swipe, and the picture's full credit.
- Data: `embed: true` and `uploader` on a media item (src/content.config.ts); `a` (audio) on podcast episodes
  (scripts/podcast-feeds.mjs). Code: src/lib/embeds.ts, MediaEmbed.astro, PlayButton.astro, public/media-players.js.

## Why

Adam asked for players and a gallery. Using only the rights holders' own players keeps the site within the blessing
goal: the rights holder controls the copy, keeps the views and can remove it, and the site never re-hosts it. Loading
players on demand keeps visitors' privacy and the site's speed.

## Set aside

- **Embedding every video the host allows:** many uploads on YouTube are by people who don't hold the rights.
- **Hosting theme-music clips:** the theme is copyrighted; only official releases are embedded.
- **Loading players with the page:** slower pages and third-party cookies for every visitor.

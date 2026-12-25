# 0027 Sights and sounds

**Date:** 2026-12-25. **Decided by:** Adam: "I feel like we could do other visual or audible things to make the site feel more
like an experience into The Twilight Zone." He tried a working preview of six ideas and chose "Build all six". Details are
ours; he can change any of them. Plan and checks: docs/plans/sights-and-sounds-2026-12-25.md.

**Changed the same day by Adam**, after using the live site: "remove the sounds option and door option altogether. It's too
clunky." The era sounds, the Sound switch, the read-aloud choice, the door and its button are gone. Don't propose them again. He
asked for "a brief twilight-zone-esque animation that loads the home page when the site is visited", one per theme, instead.

## Decision (the sound and door points no longer apply)

- **Two switches in the header**, beside the Theme menu (in the Menu on phones). Sound is off until a visitor turns it on.
  Motion follows the device's reduced-motion setting until they choose. Both stay in the browser (`tz-sound`, `tz-volume`,
  `tz-motion`) and are never sent.
- **The moving sky** (`public/zone.js`) replaces each theme's still texture, no stronger than it was. It rests in a hidden tab.
- **A sound for each era** (`public/zone-audio.js`) is worked out by the browser. No recordings, and no melody from any show. It
  loads only when sound is on, stops for that page when a visitor plays a video, song or podcast, and rests in a hidden tab.
- **The channel change:** half a second of snow when the theme changes, once, with nothing repeating.
- **The door** (`components/zone/Door.astro`) covers the home page once, for someone arriving from outside the site. Someone who
  comes from a search engine, or whose device reduces motion, goes straight to the page. Escape or "Go straight in" skips it.
  `/?door` opens it again, from a button on the home page.
- **The changing room** (`components/zone/Room.astro`): one thing differs each time the picture has been out of sight. On the
  home page, the page for a wrong address and the guessing game, never on a page of facts.
- **Story openings** (`data/fan/openings.yaml`): a button on 19 original-series episodes. Our own words, from the synopsis only.
- **Nothing is borrowed** from the shows: no theme music, narration, dialogue, logo, title design or frame.

## Set aside

- Sound that starts by itself, and any copy of the theme music: a visitor should choose, and the music is owned.
- The room on the shuffle page, as the preview said: there is no such page, so the guessing game has it.

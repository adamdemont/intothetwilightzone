# 0028. A short opening animation on the home page, one per theme

Date: 2026-12-25. Asked for by Adam: "Can't we have a brief twilight-zone-esque animation that loads the home page when the site is
visited? If so, can we have a unique one for each site theme?"

## Decision

- Under three seconds, silent, and it needs nothing from the visitor. Any key, click, tap or scroll ends it.
- Once a visit (one browser tab's session), only on arriving at the home page from outside the site.
- Never with Motion off or reduced motion. The page is loaded and ready beneath it, and a cover that fails goes by itself.
- Each era has its own picture and its own way of uncovering the page: 1959 an old set warming up, rings, then a circle opening; 1983
  dusk, stars that begin to rise, then the night lifting; 1985 splinters gathering into an orb whose rays open the page; 2002 orbits
  swinging into line and a slit of light widening; 2019 a flight toward an eclipse, then the stars opening onto the page.
- All of it is our own drawing in the theme's colors. Nothing copies the shows' title sequences, logos, music or narration.
- `/?intro` replays it, and `/?intro=1985` shows one era's without changing the visitor's theme. These links play even with Motion off
  or reduced motion, because following one is asking for it (Adam followed them with motion off and saw nothing, 2026-12-25).

## Where

`public/intro.js`, the small script in `src/layouts/Base.astro`, `.zone-intro` in `public/site.css`. Tests: `npm run check:play`.

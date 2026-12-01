# 0021 The site's mark: a door of light

**Date:** 2026-12-01. **Decided by:** Adam, in the thread "Design logo and branding options" (23:42 UTC): "Option A
(door of light). Make sure to still have the site theme's based on the 4 series and 1 movie aesthetic." He chose from
four sketched directions and today's mark, shown at https://claude.ai/artifact/QAhdr1QxnQLxP7AYDmqGGU (screenshots in
the project folder, branding-2026-12-01/). He chose the tagline "A fan-made living
history" on a decision card at 23:47 UTC.

## Decision

- **Mark:** a plain door standing ajar, with light falling on the floor in front of it, in a rounded square tile.
  `src/components/BrandDoor.astro` draws it inline beside the name in the header and the footer.
- **Name:** "Into *the* Twilight Zone" in Linden Hill, with a small italic "the" in the muted colour. **Tagline:**
  Lexend Giga capitals, from `BRAND_TAGLINE` in `src/lib/site-links.ts`: "A fan-made living history".
- **Every era theme keeps its own look.** The door is drawn with the theme's tokens (light in the accent, frame in
  the muted colour, tile in the surface colour), so it is silver in 1959, peach in 1983, violet in 1985, gold in 2002
  and pale blue in 2019. The name keeps the 1959 face in every theme, as before (decision 0014).
- **Files that can't follow the theme** (browser-tab icon, phone home-screen icon, the default link-preview picture)
  use the default 1959 colours. `npm run brand` (scripts/build-brand-assets.cjs) redraws them from the tokens.
- On phones the tagline is hidden and the door shrinks to 30 px (26 px below 360 px).

## Why

Adam picked it. It grows out of the previous mark (a gold door in two orbit rings), so the identity carries on, and
it drops the orbit rings, which sat closest to the 1985 and 2002 opening titles. "Fan-made" in the tagline tells
visitors and rights holders at a glance that the site is unofficial (the blessing goal).

## Kept away from the official designs

A door appears in the 1960s opening titles. This one stays upright and on the ground, never floating in space, with no
window, eye, shattered glass, spiral or receding title text, and no lettering modelled on any series' title card.

## Set aside

- B Twilight horizon (recommended in the sketches), C Star map, D Script page: Adam chose A.
- A separate logo per era: it would drift toward each era's official title design.

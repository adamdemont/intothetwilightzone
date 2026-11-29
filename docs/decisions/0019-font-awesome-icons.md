# 0019 Icons from Font Awesome Free, self-hosted

**Date:** 2026-11-29. **Decided by:** Adam, in the thread "Polish site design and deepen People" (21:13 UTC): "Font
awesome icons, etc. too." How they are hosted and used was decided in the thread. Amends decision 0012 (the link
icons are now Font Awesome drawings instead of our own).

## Decision

- Icons come from **Font Awesome Free 6** (icons CC BY 4.0, code MIT, https://fontawesome.com/license/free). No paid
  kit, no Font Awesome script, font or CDN: `scripts/build-icons.mjs` copies the icons the site uses into
  `src/lib/icons.generated.ts` (`npm run icons`), and `src/components/Icon.astro` draws one inline in the text colour.
- One shared set for every part of the site, including the media players and galleries. Add a name to `ICONS` in the
  script, run `npm run icons`, commit.
- Icons are decorative: each sits beside words that say the same thing and is `aria-hidden`. An icon that stands alone
  (a player's play button) passes `label`, which becomes its accessible name.
- Where: the seven groups of the main menu (Discover compass, View television, Listen headphones, Read open book,
  Play gamepad, Collect open box, Legacy hourglass), the Search and Menu buttons, and the link-kind icons of decision
  0012 (encyclopedia atlas, film, play button for where to watch, video camera, podcast, music note, book, archive box,
  mortarboard, map pin, price tag, certificate, globe). Used sparingly elsewhere.
- Credit: Font Awesome is credited on /about/#typefaces-and-icons with its licence, as CC BY asks, beside the typefaces.

## Why

Adam asked for them. Inline SVG costs no extra download, cannot shift the page when it arrives, follows every era
theme's colours, and needs nothing from another site. Generic symbols, not any company's logo, so decision 0012's
reason (no one's trademark) still holds; the brand icons in Font Awesome are not used.

## Set aside

- The Font Awesome kit or CDN script: a request to another site on every page, and a webfont that can flash or shift.
- The icon webfont: downloads every icon to show a dozen.

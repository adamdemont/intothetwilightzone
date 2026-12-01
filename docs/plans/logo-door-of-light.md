# Plan: the door-of-light mark

**Date:** 2026-12-01. **Approved by Adam:** Option A from the sketches (23:42 UTC), keeping all five era themes.

## Steps (one pull request)

1. Door mark beside the name in the header and footer, drawn in theme tokens; new tagline style.
2. Favicon (SVG and 32 px PNG), phone home-screen icon and default share picture redrawn (`npm run brand`).
3. Decision 0021, release note, CLAUDE.md design-system line.

## Acceptance checks

- [x] The door shows its era's colours in all five themes (screenshots at 320 px and 1440 px).
- [x] No raw colour in a stylesheet or template; the mark uses tokens only.
- [x] The header fits at 320 px with nothing running past the right edge.
- [x] check:data, tokens --check, build, build:preview, check:site and check:a11y pass.

## Decided here (Adam reviews later)

- Tagline "A fan-made living history" (recommended; Adam's answer is pending, a one-line change in
  src/lib/site-links.ts and scripts/build-brand-assets.cjs).
- The tab and home-screen icons and the share picture use the 1959 colours, since they can't follow a visitor's theme.
- The phone home-screen icon is drawn square; phones round it themselves.

## Waiting on Adam

- The tagline choice.

## Found, for later

- Nothing yet.

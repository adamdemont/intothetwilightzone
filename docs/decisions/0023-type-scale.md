# 0023 One type scale

**Date:** 2026-12-10. **Asked by:** Adam, in his review of the reorganization (row 1): "The font sizes are not logical
throughout the website. Improve significantly."

## What was wrong

Measured on 30 page types (every kind of record, every hub, the guides): 22 different font sizes at 1440 px and 18 at
320 px. A record page's h1 was 48 px but a hub page's 70 px; boxed h2s (Sources, connections, the site map's groups)
were 20 px, the same as an h3 and smaller than the lead paragraph; there were one-off sizes such as 14.08, 14.4, 18.4,
18.48, 19.2 and 21.6 px from hand-written rem and em values; body text was 16 px in some places on phones and 17 px in
others.

## Decision

Eight sizes, each with one job, from the tokens only (design/tokens.json; the list is at the top of public/site.css):
home title, page h1, h2 and big figures, boxed h2, h3 and lead, body, secondary, labels. Body text (step-0) is 16 px on
phones and 17 px on desktop everywhere. Step-3 starts at 28 px so an h2 always stands above a boxed h2 on phones. After:
1440 px uses 12, 14, 17, 20, 24, 33.6, 48 and 70.4 (home only); 320 px uses 12, 14, 16, 20, 24, 28, 32 and 39 (home
only). The one exception is the Lexend Giga label face, which drops to 0.7rem on phones because it is so wide.

Body text is exactly 16 px up to 640 px wide and 17 px wider (`--step-0` is reset in the phone media query), never a
fraction in between. The text face, Jost, is preloaded and set to `font-display: optional`: on a slow first visit the
size-matched fallback stays for that page instead of re-wrapping when Jost arrives, which had made Collect's long
introduction jump (layout shift 0.13, over the 0.1 limit) once the smaller titles moved it into view.

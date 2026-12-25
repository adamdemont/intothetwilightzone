// Links in the site header's utility bar and in the footer. One place, so pages and threads add links
// here instead of editing the layout. Every link must point at a page that exists (CI checks links).

/** The line under the site's name in the header (decision 0021). */
export const BRAND_TAGLINE = 'A fan-made living history';

/** The small bar above the main navigation. */
export const UTILITY_LINKS: [string, string][] = [
  // Reorganized 2026-12-10 (docs/plans/reorganize-2026-12-10.md): the guide for newcomers, the two hubs, then the
  // reference pages. The site map moved to the footer.
  ['Start here', '/start/'],
  ['Rod Serling', '/rod-serling/'],
  ['Night Gallery', '/night-gallery/'],
  ['Timeline', '/timeline/'],
  ['Media Library', '/media/'],
  ['Community', '/community/'],
];

/** Footer columns: heading, then links. */
export const FOOTER_COLUMNS: { title: string; links: [string, string][] }[] = [
  // 2026-12-10: every guide and game in one column, the reference pages in the next, the site itself last; no link twice.
  { title: 'Start here', links: [['New to the Zone?', '/start/'], ['Viewing paths', '/start/#paths'], ['Episode finder', '/finder/'], ['Themes', '/themes/'], ['Episode of the day', '/today/'], ['Map', '/map/'], ['Six degrees', '/degrees/'], ['Trivia quiz', '/quiz/'], ['Guess the episode', '/guess/'], ['Marathon planner', '/marathon/'], ['What episodes inspired', '/echoes/']] },
  { title: 'Reference', links: [['Rod Serling', '/rod-serling/'], ['Night Gallery', '/night-gallery/'], ['Timeline', '/timeline/'], ['Media Library', '/media/'], ['Site map', '/categories/'], ['Search', '/search/']] },
  { title: 'This site', links: [['About', '/about/'], ['How we source', '/policy/'], ['Corrections', '/corrections/'], ['Community', '/community/'], ['Support hosting', '/support/'], ['My Zone', '/my-zone/']] },
];

/** The site's own blog (src/content/blog). It joins the "This site" column once a post is published, never before. */
export const BLOG_LINK: [string, string] = ['Blog', '/blog/'];

/** Extra footer links (terms, privacy, image credits). The accounts work adds its pages here. */
export const FOOTER_LINKS: [string, string][] = [
  ['Terms of use', '/terms/'],
  ['Privacy', '/privacy/'],
  ['Copyright', '/copyright/'],
  ['Contact', '/about/#contact'],
  ['Image credits', '/credits/images/'],
];

/**
 * Where "Support hosting" donations go. Adam approved a donation link for hosting costs (2026-11-21), chose Ko-fi
 * (2026-11-26) and gave his page (2026-11-28). Set to null to hide the button on /support/ again.
 */
export const DONATE: { url: string; label: string } | null = { url: 'https://ko-fi.com/intothetwilightzone', label: 'Ko-fi' };

/**
 * Discover > Sources > Posts, the reader of every feed's posts. A draft for a few hours on 2026-12-10, published again
 * the same day (Adam's review: "Sources should have toggles for Feeds and Posts"). To hide it again: set this to false,
 * rename src/pages/discover/sources/posts.astro to _posts.astro (Astro skips files starting with _), and send its
 * address to /discover/sources/ with a 302 in public/_redirects and astro.config.mjs.
 */
export const SOURCES_POSTS_PUBLISHED = true;

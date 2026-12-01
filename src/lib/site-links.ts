// Links in the site header's utility bar and in the footer. One place, so pages and threads add links
// here instead of editing the layout. Every link must point at a page that exists (CI checks links).

/** The line under the site's name in the header (decision 0021). */
export const BRAND_TAGLINE = 'A fan-made living history';

/** The small bar above the main navigation. */
export const UTILITY_LINKS: [string, string][] = [
  ['Start here', '/start/'],
  ['Media Library', '/media/'],
  ['Timeline', '/timeline/'],
  ['Rod Serling', '/rod-serling/'],
  ['Night Gallery', '/night-gallery/'],
  ['Everything A to Z', '/categories/'],
  ['Community', '/community/'],
];

/** Footer columns: heading, then links. */
export const FOOTER_COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: 'Explore', links: [['Start here', '/start/'], ['Viewing paths', '/paths/'], ['Episode finder', '/finder/'], ['Themes', '/themes/'], ['Episode of the day', '/today/'], ['Map', '/map/'], ['Six degrees', '/degrees/']] },
  { title: 'Reference', links: [['Media Library', '/media/'], ['Timeline', '/timeline/'], ['Rod Serling', '/rod-serling/'], ['Night Gallery', '/night-gallery/'], ['Everything A to Z', '/categories/'], ['Search', '/search/']] },
  { title: 'This site', links: [['About', '/about/'], ['Sources and policy', '/policy/'], ['Contribute', '/contribute/'], ['Support hosting', '/support/'], ['My Zone', '/my-zone/']] },
];

/** Extra footer links (terms, privacy, community rules...). The accounts work adds its pages here. */
export const FOOTER_LINKS: [string, string][] = [
  ['Community', '/community/'],
  ['Terms of use', '/terms/'],
  ['Privacy', '/privacy/'],
  ['Copyright', '/copyright/'],
  ['Image credits', '/credits/images/'],
];

/**
 * Where "Support hosting" donations go. Adam approved a donation link for hosting costs (2026-11-21), chose Ko-fi
 * (2026-11-26) and gave his page (2026-11-28). Set to null to hide the button on /support/ again.
 */
export const DONATE: { url: string; label: string } | null = { url: 'https://ko-fi.com/intothetwilightzone', label: 'Ko-fi' };

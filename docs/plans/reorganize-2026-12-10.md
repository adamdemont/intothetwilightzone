# Reorganize the site for easier browsing (2026-12-10)

**Date:** 2026-12-10, 14:14 to 17:14 UTC (Adam's three-hour autonomy window).
**What Adam approved:** "Take 3 hours to organize the entire site to make it more logical for user experience and make it
intuitive as possible. Combine similar pages if possible. If any blog posts were created, make them drafts for now."
Then "Okay to all 5": a newcomer "Where to begin" page, site-wide search in the header, breadcrumbs and next/previous
episode links, a content check (thin, orphan and duplicate pages), and search-engine basics. In the window Claude
approves its own changes and merges once checks pass; accounts, DNS, hosting, sign-in, Ko-fi and anything costing money
are off limits. Every change goes in one review workbook (/mnt/project-files/reorg-2026-12-10/adam-review-2026-12-10.xlsx).

## What the audit found (before)

- 7,968 pages. The seven-group menu (Discover, View, Listen, Read, Play, Collect, Legacy) works and stays.
- The guides are scattered across three places: the utility bar (Start here, Timeline...), the footer's Explore column
  (Viewing paths, Episode finder, Themes, Episode of the day, Map, Six degrees) and Play (Trivia, Six degrees).
- Two pages list the viewing paths: /start/ ("Then pick a path") and /paths/.
- "Everything A to Z" (/categories/) is a site map, but its name says A to Z and it leaves out the guides and the
  pages about the site.
- Community is linked twice in the footer; Start here, Timeline, Rod Serling, Night Gallery and Media Library twice
  (utility bar and footer).
- Discover opens on Organizations, the least-visited kind of record; People (2,719) is what most visitors look up.
- Search in the header is a link to /search/; nothing can be typed until the page changes.
- Blog posts: the site has never published posts of its own (no posts collection; the old WordPress /blog/ already
  redirects home). The only posts on the site are Discover > Sources > Posts, a reader showing other sites' posts.
- Already in place: breadcrumbs on every record page, next/previous on episode pages (bottom only), structured data
  for episodes, people and most records, a newcomer page at /start/.

## Steps (one pull request)

1. Header: the utility bar becomes Start here, Rod Serling, Night Gallery, Timeline, Media Library, Community.
   "Everything A to Z" moves to the footer as "Site map".
2. Search: the header's Search button opens a search box in place, with instant results from every page, and a
   "See all results" link to /search/ (which keeps its filters).
3. /categories/ becomes the **Site map**: the seven groups and their tables, then Guides, Reference and This site.
4. /paths/ merges into /start/ (301 to /start/#paths). Start here gains "Rod Serling in brief" (facts already on
   the Rod Serling page, with its sources) and links every guide, so it is the one place to begin.
5. Footer: three columns with no repeats: Start here (every guide and game on the site), Reference, This site.
6. Discover's tables in the order visitors look things up: People, Characters, Places, Events, Organizations, Sources.
7. Sources > Posts set to draft: not built, out of the menu and the Sources toggle; the address goes to Sources
   (302, temporary). The feed job keeps collecting, so it can come back with one line.
8. Episode pages: next/previous also at the top, with "Episode N of M".
9. Search engines: BreadcrumbList structured data on every page with a breadcrumb; TVSeries data on show pages;
   WebSite with a search action on the home page.
10. Content check report: thin pages, pages nothing links to, and duplicate titles or descriptions, in the workbook.

## Acceptance checks

- [ ] `npm run check:data`, `npm run tokens -- --check`, `npm run build`, `npm run build:preview`, `npm run check:site`
      and `npm run check:a11y` pass.
- [ ] /paths/ and /discover/sources/posts/ redirect; every old link still lands on a page.
- [ ] No record, source or page content is lost (page count changes only by the two pages above).
- [ ] Header search returns results on a record page at 1440 and 320 px, keyboard only.
- [ ] Screenshots before and after at 1440 and 320 px.

## Decided here (Adam reviews later)

- Every step above, each a row in the workbook with Approve/Reject.

## Waiting on Adam

- Whether Sources > Posts comes back (recommended: keep it as a draft until the site is publicised).

## Found, for later

- (filled in from the content check)

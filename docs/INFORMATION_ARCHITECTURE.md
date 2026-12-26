# How the site is organized

The structure as it is now (checked against the build, 2026-12-26). The rules live in decisions
[0015](decisions/0015-menu-sheet.md), [0018](decisions/0018-explore-framework.md), [0022](decisions/0022-reorganize-2026-12-10.md) and
[0026](decisions/0026-types-under-discover.md); the code in `src/lib/taxonomy.mjs` and `src/lib/types.mjs`. The first design and its
reasoning, under older names, is in [archive/](archive/information-architecture-2026-11.md).

## The menu

Adam's sheet, in his order. Only he changes it.

| Group | What a visitor does | Categories, in order | Pages |
|---|---|---|---|
| **Discover** | Looks up who, where and when | People, Characters, Places, Events, Organizations, Sources | One table each; the first three and Organizations also have a page per type |
| **View** | Watches or looks | Television, Movies, Stage, Artwork | One table each |
| **Listen** | Listens | Music, Radio, Podcasts, Lectures | One table each |
| **Read** | Reads | Articles, Books, Comics, Essays, Magazines, Scripts, Short stories | One table each |
| **Play** | Plays | All in one table | Category is a column, never a link |
| **Collect** | Owns | All in one table | Category is a column, never a link |
| **Legacy** | Sees what it inspired | All in one table | Kind of link and category are columns, never links |

- **Small bar above the menu:** Start here, Rod Serling, Night Gallery, Timeline, Media Library, Community.
- **Footer:** the guides and games, the reference pages, the site's own pages. A Blog link joins with the first published post.
- **Search:** in the header of every page, with results as you type; `/search/` for everything.

## Where a record goes

Apply in order. The first yes decides.

1. **Is it about another record?** A review, quote, interview, ad, document, clip or link is *content*. It shows on that record's page
   and in the Media Library, and is never a category.
2. **Is it a person, character, place, organization or event?** Discover.
3. **Otherwise it is a work.** Its home is how it is first experienced: seen (View), heard (Listen), read (Read), played (Play) or owned (Collect).
4. **Is it related without being The Twilight Zone?** It also shows in Legacy, under the kind of link and how sure we are.

**One home, many listings.** Every record has one page and one address. Everywhere else is a listing that links there.
**Official or unofficial** is a label and a filter, never a category. Official means made or licensed by the rights holders, or by Serling himself.
**Order** is A to Z, ignoring The, A and An. By date only where order is the point.
**New categories** may be added, marked `new`, so Adam can remove them.

## Addresses

- A group is `/view/`, a category `/view/movies/`, a type `/discover/people/writers/`, a record `/films/twilight-zone-the-movie/`.
- `/discover/`, `/view/`, `/listen/` and `/read/` open on their first category, or on the one the visitor last chose.
- A record's address doesn't change. If it must, the old one redirects in `public/_redirects`, and its decision moves with it.

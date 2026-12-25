# 0026 A page per type under People, Characters, Places and Organizations

**Date:** 2026-12-25. **Decided by:** Adam: "There could be a hierarchy with a parent page for People (and each type mentioned
above (and more if i left out relevant people-based roles). We could do a similar hierarchy for Organizations and Locations,
including both real-life and fictional items for each grouping." The details below are ours; he can change any of them.
Amends decisions 0018 and 0022, which gave these categories one table and no pages below it.

## Decision

- `/discover/people/`, `/characters/`, `/places/` and `/organizations/` are **parent pages**: a link to every type with its
  count, then the table of everything as before. Each type has a page (`/discover/people/writers/`) with an introduction, the
  names with the most here, its own table and the way to the other types. All are listed in `src/lib/types.mjs`.
- **Real and from the stories, side by side.** People shows the kinds of real people and the kinds of characters. Places and
  Organizations show both sets and have a "Real or in a story" filter.
- **A person is on every type page their work earns**, from the site's own credits. The type's table lists the works and parts.
- **"Actors and actresses" is one page**, and the credit reads "Actor" for everyone. Sources seldom say which word applies, and
  the site never guesses anyone's gender from a name.
- **Added to Adam's list:** voice actors, creators and showrunners, composers, musicians and singers, cinematographers, crew,
  artists, game makers, scholars and historians, family, fans, and creators the show inspired.
- **On a person's page** the kinds of work are links under the name, and the credits come before the timeline.
- **Fictional organizations** are records with a `story-` kind and `appears_in`. A story place that is also an organization (the
  Dansburg Courier) keeps its one page, marked with `organization_kind`, and is listed under both. Story places have a `setting`.
- Play, Collect and Legacy keep one table and no sub-category links (Adam, 2026-11-28).

## Set aside

- Separate Actors and Actresses pages: see above.
- Showing real and fictional types mixed in one list: a visitor looking for a place to visit would have to sort them out.

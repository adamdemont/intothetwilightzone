// The site's own blog posts, newest first. The public site shows only finished posts; previews show drafts too. With
// nothing to show there is no blog page and no link to one.
import { getCollection } from 'astro:content';
import { reviewMode } from './review';
import { BLOG_LINK, FOOTER_COLUMNS } from './site-links';

let cache: ReturnType<typeof load> | undefined;
const load = async () => {
  const drafts = reviewMode() !== 'public';
  return (await getCollection('blog', (p) => drafts || !p.data.draft)).sort((a, b) => b.data.date.localeCompare(a.data.date) || a.data.title.localeCompare(b.data.title));
};
export const blogPosts = () => (cache ??= load());

/** The footer's columns, with the blog beside About once it has a post. */
export async function footerColumns() {
  if (!(await blogPosts()).length) return FOOTER_COLUMNS;
  return FOOTER_COLUMNS.map((c) => (c.title === 'This site' ? { ...c, links: [c.links[0]!, BLOG_LINK, ...c.links.slice(1)] } : c));
}

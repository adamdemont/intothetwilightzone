// /blog/feed.xml: the published posts, for feed readers.
import type { APIRoute } from 'astro';
import { blogPosts } from '../../lib/blog';

export const getStaticPaths = async () => ((await blogPosts()).length ? [{ params: { feed: 'feed' } }] : []);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const GET: APIRoute = async ({ site }) => {
  const at = (p: string) => new URL(p, site).href;
  const items = (await blogPosts()).filter((p) => !p.data.draft).map((p) => `<item><title>${esc(p.data.title)}</title><link>${at(`/blog/${p.id}/`)}</link><guid>${at(`/blog/${p.id}/`)}</guid><pubDate>${new Date(`${p.data.date}T12:00:00Z`).toUTCString()}</pubDate><description>${esc(p.data.summary)}</description></item>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>IntoTheTwilightZone.com blog</title><link>${at('/blog/')}</link><description>What's new, what we found, and the stories behind the records.</description><language>en-us</language>${items.join('')}</channel></rss>\n`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};

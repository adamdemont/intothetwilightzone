// Every feed in Sources as one OPML file (the XML list of feeds that Feedly, Inoreader, NetNewsWire and most feed
// readers import): Discover, Sources, "Download for your feed reader". Built with the site, so it is always current.
import type { APIRoute } from 'astro';
import { groupTables } from '../../../lib/group-table';

const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const GET: APIRoute = async () => {
  const t = (await groupTables()).get('sources/feeds')!;
  const rows = t.rows.filter((r) => r.l.feed).sort((a, b) => a.s.localeCompare(b.s));
  const body = rows.map((r) => `    <outline type="rss" text="${esc(r.t)}" title="${esc(r.t)}" xmlUrl="${esc(r.l.feed[1])}"${r.h && r.x ? ` htmlUrl="${esc(r.h)}"` : ''}/>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0">\n  <head>\n    <title>IntoTheTwilightZone.com sources</title>\n    <ownerName>IntoTheTwilightZone.com</ownerName>\n    <docs>http://opml.org/spec2.opml</docs>\n  </head>\n  <body>\n${body}\n  </body>\n</opml>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'text/x-opml; charset=utf-8' } });
};

// One row of a Media Library table as HTML. Long tables (src/components/MediaTable.astro) put their first rows in the
// page and the rest in /media/<type>-rows.json (src/pages/media/[type]-rows.json.ts), so both must come from here.
import type { LibItem } from './catalog';
import { sortKey } from './taxonomy.mjs';

/** Rows in the page before Show more, and the length from which a table keeps the rest in its own file. */
export const PAGE_ROWS = 100;
export const SPLIT_FROM = 400;

export const RIGHTS: Record<string, string> = { 'public-domain': 'Public domain', cc: 'Creative Commons', licensed: 'Rights holder', 'link-only': 'Link only', unknown: 'Unknown', summary: 'Summary, source linked', site: 'Kept on this site' };
export const rightsOf = (m: Pick<LibItem, 'external' | 'rights' | 'recordKey'>) => (m.external ? m.rights ?? 'link-only' : m.recordKey ? 'summary' : 'site');

const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const human = (s?: string) => s?.replace(/-/g, ' ');

/** `catLinks` false writes the categories as text: the rows file is not seen by the link checks that run on pages. */
export function mediaRow(m: LibItem, catLinks = true): string {
  const rights = rightsOf(m);
  const subs = m.cats.filter((c) => c.slug.includes('/'));
  const note = m.note && (m.note.length > 140 ? m.note.slice(0, 137) + '…' : m.note);
  const on = m.on.length
    ? m.on.map((o) => (o.href ? `<a href="${esc(o.href)}">${esc(o.title)}</a>` : esc(o.title))).join(' · ')
    : '<span class="muted">Not yet attached to a page</span>';
  const inCats = subs.length
    ? `<div class="muted">In: ${subs.slice(0, 3).map((c) => (catLinks ? `<a href="${esc(c.href)}">${esc(c.title)}</a>` : esc(c.title))).join(' · ')}${subs.length > 3 ? ' …' : ''}</div>`
    : '';
  return `<tr id="${esc(m.id)}" data-in="${esc(m.cats.map((c) => c.slug).join(' '))}" data-rights="${rights}" data-title="${esc(sortKey(m.title))}" data-date="${esc(m.date)}" data-on="${m.on.length}">`
    + `<td><a href="${esc(m.href)}"${m.external ? ' target="_blank" rel="noopener noreferrer" aria-describedby="ext-note"' : ''}>${esc(m.title)}</a>${m.subtype ? `<span class="tag">${esc(human(m.subtype))}</span>` : ''}${note ? `<div class="small muted">${esc(note)}</div>` : ''}</td>`
    + `<td class="small">${esc(m.creator)}${m.creator && m.host ? '<br>' : ''}${m.host ? `<span class="muted">${esc(m.host)}</span>` : ''}</td>`
    + `<td class="small nowrap">${esc(m.date)}</td>`
    + `<td><span class="tag nowrap rights-${rights}">${RIGHTS[rights]}</span></td>`
    + `<td class="small">${on}${inCats}</td></tr>`;
}

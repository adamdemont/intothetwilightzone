// The rows of a long Media Library table after its first page (src/lib/media-rows.ts), fetched by MediaTable.astro.
import type { APIRoute } from 'astro';
import { mediaLibrary, type LibItem } from '../../lib/catalog';
import { MEDIA_TYPES } from '../../lib/media-types';
import { mediaRow, PAGE_ROWS, SPLIT_FROM } from '../../lib/media-rows';

export async function getStaticPaths() {
  const all = await mediaLibrary();
  return MEDIA_TYPES.map((t) => ({ params: { type: t.slug }, props: { items: all.filter((i) => i.type === t.key) } }))
    .filter((p) => p.props.items.length > SPLIT_FROM);
}
export const GET: APIRoute = ({ props }) =>
  new Response(JSON.stringify((props.items as LibItem[]).slice(PAGE_ROWS).map((m) => mediaRow(m, false)).join('')), { headers: { 'Content-Type': 'application/json' } });

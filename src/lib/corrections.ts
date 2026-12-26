// The public corrections log (data/corrections.yaml; docs/archive/plan-2026-12-24.md, T3): what the site had wrong, what replaced it and the
// source that settled it. /corrections/ lists every entry, and a record's own page shows its entries above its sources.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getCollection } from 'astro:content';
import { parse } from 'yaml';
import { resolveRef } from './data';

export type CorrectionKind = 'fact' | 'credit' | 'link' | 'rights';
export const CORRECTION_KINDS: Record<CorrectionKind, string> = { fact: 'Fact', credit: 'Credit', link: 'Link', rights: 'Rights' };

interface Entry {
  date: string;
  record: string;
  kind: CorrectionKind;
  was: string;
  now: string;
  source: { title: string; url: string };
  reported_by?: string;
}
export interface Correction extends Entry {
  title: string;
  /** Unset when the record isn't on this version of the site. */
  url?: string;
  group: string;
}

const GROUP: Record<string, string> = {
  people: 'People', characters: 'Characters', locations: 'Places', organizations: 'Organizations',
  episodes: 'Television and movies', films: 'Television and movies', series: 'Television and movies',
  songs: 'Music, radio and podcasts', radio: 'Music, radio and podcasts', podcasts: 'Music, radio and podcasts',
  books: 'Reading', comics: 'Reading', magazines: 'Reading', essays: 'Reading', works: 'Games, art and other works',
};

async function locate(key: string): Promise<{ title: string; url?: string }> {
  const col = key.split('/')[0];
  const id = key.slice(col.length + 1);
  const known = await resolveRef(col === 'episodes' ? id : key);
  if (known) return known;
  const entry = (await getCollection(col as any)).find((e: any) => e.id === id) as any;
  if (entry && !entry.data.duplicate_of) return { title: entry.data.title ?? entry.data.name, url: `/${col}/${id}/` };
  return { title: id.replace(/-/g, ' ') };
}

async function load(): Promise<Correction[]> {
  const entries = parse(readFileSync(resolve(process.cwd(), 'data/corrections.yaml'), 'utf8')) as Entry[];
  const all = await Promise.all(entries.map(async (e) => {
    const { title, url } = await locate(e.record);
    return { ...e, title, url, group: GROUP[e.record.split('/')[0]] ?? 'Other' };
  }));
  return all.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

let cache: Promise<Correction[]> | undefined;
export function allCorrections(): Promise<Correction[]> {
  return (cache ??= load());
}

/** The corrections made to the record whose page is at this address. */
export async function correctionsAt(pathname: string): Promise<Correction[]> {
  return (await allCorrections()).filter((c) => c.url === pathname);
}

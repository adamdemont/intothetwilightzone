// Pictures on record pages (Adam, 2026-11-25: "images to supplement the content on each and every page",
// limited to what can be used without the rights holders' permission). Data: data/images/images.yaml,
// written by scripts/import-images.mjs from a sourcing pass. Every image is public domain or Creative
// Commons as its source page states, is hosted under public/media/images/, and carries its full credit:
// title, creator, license with the license's own reason or link, and the source page. Episode frames,
// logos, title cards, posters and covers are never used (decision 0007).
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';

export interface SiteImage {
  id: string;            // file stem, unique: "people-rod-serling"
  src: string;           // /media/images/people/rod-serling.webp (640 px wide at most)
  small: string;         // the 320 px copy
  width: number;
  height: number;
  records: string[];     // record keys it shows; the first is its main subject
  role: 'portrait' | 'publicity' | 'place' | 'organization' | 'event';
  title: string;
  alt: string;
  date?: string;
  creator: string;
  creator_note?: string; // more about the maker or distributor, shown on the credits page
  license: string;       // "Public domain", "CC BY-SA 4.0"
  license_reason?: string;
  license_url?: string;
  source_url: string;    // the file page the license comes from
  source_name: string;   // "Wikimedia Commons", "Library of Congress"
  original_source?: string;
}

let cache: SiteImage[] | undefined;
export function allImages(): SiteImage[] {
  if (cache) return cache;
  const f = resolve(process.cwd(), 'data/images/images.yaml');
  cache = existsSync(f) ? ((parse(readFileSync(f, 'utf8')) ?? []) as SiteImage[]) : [];
  return cache;
}

let byRecord: Map<string, SiteImage[]> | undefined;
/** Images that show a record, its own main-subject pictures first. */
export function imagesFor(key: string | undefined): SiteImage[] {
  if (!key) return [];
  if (!byRecord) {
    byRecord = new Map();
    for (const img of allImages()) for (const k of img.records) {
      const l = byRecord.get(k) ?? [];
      l.push(img);
      byRecord.set(k, l);
    }
  }
  const l = byRecord.get(key) ?? [];
  return [...l.filter((i) => i.records[0] === key), ...l.filter((i) => i.records[0] !== key)];
}

/** "Public domain" licenses are linked to the source page that explains them; CC ones to the license deed. */
export const licenseHref = (i: SiteImage) => i.license_url ?? i.source_url;

/** Credits for pictures filed under a person are split by the first letter of the file name (their first name); the rest
 *  stay on /credits/images/. public/media-players.js works out the same address from the id. */
export const creditLetter = (id: string) => /^people-([a-z])/.exec(id)?.[1];
export const creditHref = (id: string) => `/credits/images/${creditLetter(id) ? `${creditLetter(id)}/` : ''}#${id}`;
/** Letters that have a page, and what is on each: its own pictures, and others that show a person of that letter. */
export const creditLetters = () => [...new Set(allImages().map((i) => creditLetter(i.id)).filter((l): l is string => !!l))].sort();
export const imagesOfLetter = (l: string) => allImages().filter((i) => creditLetter(i.id) === l || i.records.some((k) => k.startsWith(`people/${l}`)));

/** The page of a record key: "locations/x" lives at /places/x/. */
export const recordHref = (k: string) => {
  const [c, ...rest] = k.split('/');
  return `/${c === 'locations' ? 'places' : c}/${rest.join('/')}/`;
};

/** What the picture viewer (public/media-players.js) needs for each picture of a gallery, credit included. */
export const galleryItems = (list: SiteImage[]) => list.map((i) => ({
  id: i.id, src: i.src, w: i.width, h: i.height, alt: i.alt,
  title: i.title + (i.date && !i.title.includes(i.date) ? `, ${i.date}` : ''),
  creator: i.creator, license: i.license, licenseHref: licenseHref(i), sourceUrl: i.source_url, sourceName: i.source_name,
}));

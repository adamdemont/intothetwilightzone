// When and where an event happened, read the same way from every event record (Places and Events plan,
// docs/plans/overnight-media-places-2026-11-30.md). Event records keep their dates in details.date or details.dates
// ("2024-09-13 to 2024-09-15", "2025-10-02", "Annual", "2019 (fall semester)") and their venue in details.place,
// details.location or details.venue; a value "locations/<id>" links to that place's page.
import { formatDate } from './data';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ISO = '(\\d{4}(?:-\\d{2}){0,2})';
const RANGE = new RegExp(`^${ISO}(?:,\\s*([^()]*?))?(?:\\s+(?:to|–|-)\\s+${ISO})?\\s*(?:\\((.*)\\))?\\s*$`);

export interface EventWhen { start?: string; end?: string; text: string; note?: string }

/** "September 13–15, 2024", "October 2, 2025", "April 2015"; free text is kept as written. */
export function formatRange(start: string, end?: string): string {
  if (!end || end === start) return formatDate(start) ?? start;
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(start), b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(end);
  if (a && b && a[1] === b[1] && a[2] === b[2]) return `${MONTHS[+a[2] - 1]} ${+a[3]}–${+b[3]}, ${a[1]}`;
  if (a && b && a[1] === b[1]) return `${MONTHS[+a[2] - 1]} ${+a[3]} to ${MONTHS[+b[2] - 1]} ${+b[3]}, ${a[1]}`;
  return `${formatDate(start)} to ${formatDate(end)}`;
}

export function eventWhen(details: Record<string, unknown> | undefined): EventWhen | undefined {
  const raw = details?.date ?? details?.dates;
  if (raw === undefined || raw === null || raw === '') return undefined;
  const s = String(raw).trim();
  const endRaw = typeof details?.end === 'string' ? details.end : undefined;
  const m = RANGE.exec(s);
  if (m && /^\d{4}/.test(m[1])) {
    const [, start, time, end, note] = m;
    const extra = [time, note].filter(Boolean).join('; ');
    return { start, end: end ?? endRaw, text: formatRange(start, end ?? endRaw), note: extra || undefined };
  }
  return { text: s };
}

const WHERE_KEYS = ['place', 'venue', 'location', 'venues'] as const;

/** Place pages this event links to, and the venue as written. */
export function eventWhere(details: Record<string, unknown> | undefined): { refs: string[]; text: string[] } {
  const refs: string[] = [], text: string[] = [];
  for (const k of WHERE_KEYS) {
    const v = details?.[k];
    for (const x of Array.isArray(v) ? v : v ? [v] : []) {
      const s = String(x).trim();
      if (/^locations\/[\w-]+$/.test(s)) { if (!refs.includes(s)) refs.push(s); } else if (s && !text.includes(s)) text.push(s);
    }
  }
  // A venue name already inside a fuller address ("Everson Museum of Art" in "Everson Museum of Art, 401 Harrison St") shows once.
  return { refs, text: text.filter((t) => !text.some((o) => o !== t && o.includes(t))) };
}

/** Detail keys the When and Where facts already show. */
export const SHOWN_KEYS = new Set(['date', 'dates', 'end', ...WHERE_KEYS]);

export const EVENT_KINDS = new Set(['event', 'convention', 'memorial', 'legal', 'lecture']);

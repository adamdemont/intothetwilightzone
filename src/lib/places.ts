export const PLACE_KINDS: [string, string, string][] = [
  ['backlot-set', 'Studio backlots and sets', 'Where the show was made, on the MGM lots and stages.'],
  ['filming-location', 'Filming locations', 'Real places that appear on screen.'],
  ['serling-place', "Rod Serling's places", 'Homes, schools and towns that shaped Serling and the show.'],
  ['attraction', 'Attractions', 'Rides and experiences based on the show.'],
  ['museum-exhibit', 'Museums and exhibits', 'Where Twilight Zone history is on display.'],
  ['memorial', 'Memorials', 'Graves, plaques and places named in Serling\'s honor.'],
  ['archive', 'Archives', 'Collections that hold scripts, papers and records.'],
  ['', 'Other places', ''],
];
export const PLACE_LABEL = Object.fromEntries(PLACE_KINDS.map(([k, l]) => [k, l]));
export function placeLine(d: { city?: string; region?: string; country?: string }) {
  return [d.city, d.region, d.country].filter(Boolean).join(', ');
}

/** A place's status in plain words (Places and Events plan, 2026-11-30). */
export const STATUS_TEXT: Record<string, string> = {
  open: 'Open to visitors',
  extant: 'Still standing',
  demolished: 'Demolished',
  replaced: 'Replaced by another attraction',
  closed: 'Closed',
  unknown: 'Not known',
};
export const statusText = (s?: string) => (s ? STATUS_TEXT[s] ?? s.charAt(0).toUpperCase() + s.slice(1) : undefined);

/** Great-circle distance in kilometres. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

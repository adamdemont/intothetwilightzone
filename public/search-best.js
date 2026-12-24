// "Best matches" for the header search and /search/. Pagefind ranks pages by how often the words appear, so a mug that
// says "To Serve Man" three times can come before the episode. This puts the thing itself first: an episode, person,
// character or place whose name was typed (one slip of spelling allowed), and episodes described by their story.
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['\u2018\u2019.]/g, '').replace(/(\d),(?=\d)/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim();
const bare = (s) => norm(s).replace(/^(the|a|an) /, '');
// Words that carry no meaning in "that Twilight Zone episode where the guy...".
const SKIP = new Set('the a an and or of in on at to for with by from is it its he she his her him they their them that this one who what where when which was were are be has have had as into out off up down all about man woman guy lady person someone people episode episodes twilight zone tz show story called named gets goes after before set kid child'.split(' '));
const stem = (w) => (w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(sses)$/, 'ss').replace(/([^s])s$/, '$1') : w).replace(/(.{4,})(ing|ed)$/, '$1');

/** Whether two words differ by at most `max` slips (a letter added, dropped, changed, or two swapped). */
function near(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(p[j] + 1, row[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], p2[j - 2] + 1);
    }
    p2 = p; p = row;
  }
  return p[b.length] <= max;
}
const slips = (w, words) => (w.length >= 8 ? 2 : w.length >= (words > 1 ? 4 : 5) ? 1 : 0);

let data;
const load = () => (data ??= Promise.all([fetch('/fan/names.json'), fetch('/fan/episodes.json')].map((r) => r.then((x) => x.json()))).then(([names, eps]) => {
  const byId = new Map(eps.map((e) => [e.id, e]));
  return names.map(([t, what, href, w, also, ep, words]) => {
    const keys = [t, ...(also || [])].map(bare);
    const e = href.startsWith('/episodes/') ? byId.get(href.slice(10, -1)) : undefined;
    // Weights: the remembered words and the title say most about an episode, then its story, then its cast.
    const story = e && [new Set(norm(`${t} ${words || ''}`).split(' ').map(stem)), new Set(norm(`${e.sy} ${e.th.join(' ')}`).split(' ').map(stem)), new Set(norm([...e.c, ...e.w].join(' ')).split(' ').map(stem))];
    return { t, what, href, w, keys, parts: keys.map((k) => k.split(' ')), ep, story };
  });
}));

const show = ({ t, what, href }) => ({ t, what, href });

/** The best few things for a query, best first: [{ t, what, href }]. Empty when nothing is a clear match. */
export async function best(query, max = 3) {
  const q = bare(query);
  if (q.length < 3) return [];
  const rows = await load();
  const qw = q.split(' ');
  const last = qw.length - 1;
  const hits = [];
  for (const r of rows) {
    let s = 0;
    r.keys.forEach((k, i) => {
      const parts = r.parts[i];
      if (k === q || stem(k) === stem(q)) s = Math.max(s, 100);
      else if (q.length >= 4 && k.startsWith(q) && r.what !== 'Page') s = Math.max(s, 70);
      // A surname alone means the person with the most credits.
      else if (r.what === 'Person' && qw.length === 1 && q.length >= 4 && parts.at(-1) === q) s = Math.max(s, 72);
      else if (qw.length === parts.length && qw.every((x, n) => near(x, parts[n], slips(x, qw.length)))) s = Math.max(s, 65);
      else if (qw.length > 1 && qw.every((x, n) => parts.some((y) => y === x || (x.length > (n === last ? 2 : 3) && y.startsWith(x))))) s = Math.max(s, 60);
    });
    if (s) hits.push([s + r.w, r]);
  }
  hits.sort((a, b) => b[0] - a[0]);
  const top = hits.slice(0, max).map((h) => h[1]);
  // Someone who types a character's name usually wants the episode too.
  const ep = hits[0]?.[0] >= 100 && top[0].ep && rows.find((r) => r.href === `/episodes/${top[0].ep}/`);
  if (ep && !top.includes(ep)) top.splice(1, 0, ep);
  // No name fits well: look for the episode by its story.
  if (!hits.length || (qw.length === 1 && hits[0][0] < 75)) {
    const words = [...new Set(norm(query).split(' ').filter((w) => !SKIP.has(w)).map(stem))];
    if (words.length) {
      const found = rows.filter((r) => r.story).map((r) => {
        let n = 0, s = 0;
        for (const w of words) { const at = r.story.findIndex((set) => set.has(w)); if (at >= 0) { n++; s += [3, 2, 1][at]; } }
        return [n, s, r];
      }).filter(([n, s]) => n >= Math.ceil(words.length * 0.66) && s >= 3)
        .sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2].w - a[2].w);
      // Only episodes about as good as the first one, ahead of any looser match by name.
      const same = found.filter(([n, x]) => n === found[0][0] && x >= found[0][1] - 1).map((f) => f[2]);
      return [...same, ...top.filter((r) => !same.includes(r))].slice(0, max).map(show);
    }
  }
  return top.slice(0, max).map(show);
}

// The forums the site shows (docs/archive/plan-2026-12-24.md, T4). The database holds ten; three are shown, under the names below, until
// their topics need more room. The other seven keep their addresses and their topics.
export const FORUMS = [
  { id: 'original-series', title: 'The original series', about: 'Rod Serling, the 156 episodes, and the people who wrote, acted in and filmed them.' },
  { id: 'later-series', title: 'Everything after it', about: 'Night Gallery, the 1983 movie, the three revivals, the radio dramas, and what the Zone inspired.' },
  { id: 'collecting', title: 'Collecting and making', about: 'Books, discs, props and games to find, and the art, films and stories fans make themselves.' },
];
export const forumTitle = (id: string, fallback = '') => FORUMS.find((f) => f.id === id)?.title ?? fallback;

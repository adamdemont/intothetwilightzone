// The types under Discover's four directories (Adam, 2026-12-25; decision 0026): People, Characters, Places and
// Organizations each have a parent page (/discover/people/) and a page per type (/discover/people/writers/), with the
// real ones and the ones from the stories side by side. A type's rows are the parent table's rows whose `type` holds
// its slug (src/lib/group-table.ts). Titles and introductions come from the taxonomy where the type is one of its shelves.
import { CATEGORY } from './taxonomy.mjs';

/** Kinds of story setting (locations.setting) and story organization (organizations.kind story-*). */
export const SETTING_LABEL = {
  town: 'Town or street', building: 'Home or building', business: 'Shop, bar or business', craft: 'Ship, aircraft or spacecraft',
  world: 'Planet or asteroid', beyond: 'Other dimension', land: 'Road or wilderness', real: 'Real place a story visits',
};
export const STORY_ORG_LABEL = {
  'story-airline': 'Airline', 'story-company': 'Company or brand', 'story-news': 'Newspaper or broadcaster', 'story-government': 'Government or authority',
  'story-society': 'Club, order or team', 'story-institution': 'School, home or museum',
};

const shelf = (cat, slug, extra = {}) => {
  const s = CATEGORY[cat].subs.find((x) => x.slug === slug);
  return { slug, title: s.title, blurb: s.blurb, intro: s.intro ?? s.blurb, ...extra };
};
const p = (slug, extra) => shelf('people', slug, extra), pl = (slug, extra) => shelf('places', slug, extra), o = (slug, extra) => shelf('organizations', slug, extra);

/**
 * `sets`: the headings the types sit under on the parent page. `real` says which half they are.
 * `credits`: the broad roles whose works the type's table lists beside each name (People only).
 */
export const DIRECTORIES = {
  people: {
    title: 'People', noun: 'people', href: '/discover/people/', real: 'Real people',
    // Sources seldom say "actress", and this site never guesses anyone's gender from a name: one page holds both.
    types: [
      p('actors', { title: 'Actors and actresses', credits: ['Actor'] }),
      p('voice-actors', { credits: ['Voice actor'] }),
      p('narrators-hosts', { credits: ['Narrator', 'Host', 'Voice actor', 'Actor'] }),
      p('writers', { credits: ['Writer', 'Columnist'] }),
      p('directors', { credits: ['Director'] }),
      { slug: 'creators-showrunners', title: 'Creators and showrunners', credits: ['Producer', 'Writer', 'Creator', 'Developer', 'Showrunner'], blurb: 'The people who created, developed or ran a series.', intro: 'Rod Serling created The Twilight Zone and Night Gallery. Ira Steven Behr was a showrunner of the 2002 revival; Simon Kinberg, Jordan Peele and Marco Ramirez developed the 2019 one. The creators of the series it inspired are here too.' },
      p('producers', { credits: ['Producer'] }),
      p('composers', { credits: ['Composer'] }),
      { slug: 'musicians', title: 'Musicians and singers', credits: [], blurb: 'Performers whose songs draw on the show, and the players on its music.', intro: 'Performers whose songs draw on the show or mention it, and musicians who played on its music. Their songs are under Listen.' },
      { slug: 'cinematographers', title: 'Cinematographers', credits: [], blurb: 'The directors of photography.', intro: 'George T. Clemens photographed most of the original series and won an Emmy for it. The directors of photography of the revivals and the film are here with him.' },
      p('crew', { credits: [] }),
      p('artists', { credits: ['Artist', 'Illustrator'] }),
      p('game-makers', { credits: [] }),
      p('scholars-historians', { credits: [] }),
      p('family', { credits: [] }),
      p('fans', { credits: [] }),
      p('inspired-creators', { credits: [] }),
      p('other-people', { credits: [] }),
    ],
  },
  characters: {
    title: 'Characters', noun: 'characters', href: '/discover/characters/', story: 'Characters in the stories',
    types: [
      { slug: 'humans', title: 'Humans', blurb: 'The people of the stories.', intro: 'Henry Bemis, Nan Adams, Romney Wordsworth and the other people of the stories, each with who played them and where they appear.' },
      { slug: 'aliens', title: 'Aliens', blurb: 'Kanamits, Martians and other visitors.', intro: 'The Kanamits, the Martians and the other visitors, some of whom turn out to be us.' },
      { slug: 'robots', title: 'Robots and machines', blurb: 'Androids, automatons and thinking machines.', intro: 'Alicia, Casey, the electric grandmother and the other machines that think, feel or pitch.' },
      { slug: 'supernatural', title: 'Supernatural beings', blurb: 'Devils, angels, Death, ghosts and genies.', intro: 'The Devil in his several disguises, Mr. Death, angels, ghosts, witches and genies.' },
      { slug: 'animals', title: 'Animals', blurb: 'Animals with a part to play.', intro: 'Animals with a part to play in a story.' },
      { slug: 'objects', title: 'Objects', blurb: 'Dolls, dummies and other things with a will of their own.', intro: 'Talky Tina, the Mystic Seer, ventriloquists\' dummies and the other things with a will of their own.' },
      { slug: 'others', title: 'Other beings', blurb: 'Characters that fit no other kind.', intro: 'Characters that fit no other kind.' },
    ],
  },
  places: {
    title: 'Places', noun: 'places', href: '/discover/places/', real: 'Real places', story: 'Places in the stories',
    types: [
      ...['filming-locations', 'sets-backlots', 'serling-places', 'memorials-exhibits', 'attractions', 'venues', 'real-life'].map((s) => pl(s)),
      pl('in-story', { title: 'Every place in the stories', story: true, intro: 'Fictional towns, planets, ships and rooms, and the real places the stories visit, each with the episodes it appears in.' }),
      { slug: 'story-towns', title: 'Towns and streets', story: true, blurb: 'Willoughby, Peaksville, Maple Street and the other towns.', intro: 'Willoughby, Peaksville, Homewood, Maple Street: the towns people long to reach, or cannot leave.' },
      { slug: 'story-buildings', title: 'Homes and buildings', story: true, blurb: 'Shelters, schools, castles and apartments.', intro: 'The shelters, schools, castles, mansions and apartments where the stories close in.' },
      { slug: 'story-businesses', title: 'Shops, bars and businesses', story: true, blurb: 'Diners, department stores, pool halls and hotels.', intro: 'The diners, department stores, pool halls, hotels and curio shops where somebody is offered a bargain.' },
      { slug: 'story-craft', title: 'Ships, aircraft and spacecraft', story: true, blurb: 'Flight 33, the Queen of Glasgow and the Kanamit ship.', intro: 'The airliners, ocean liners, submarines and spacecraft of the stories.' },
      { slug: 'story-worlds', title: 'Planets and asteroids', story: true, blurb: 'Asteroids, Mars and other worlds.', intro: 'The asteroids, planets and other worlds of the stories, and Earth itself once it is empty.' },
      { slug: 'story-beyond', title: 'Other dimensions', story: true, blurb: 'The Twilight Zone itself, and what lies past the wall.', intro: 'The Twilight Zone itself, the afterlife in its several forms, and the places behind the wall.' },
      { slug: 'story-land', title: 'Roads and wilderness', story: true, blurb: 'Highways, deserts, woods and caves.', intro: 'The highways, deserts, woods and caves where travelers lose their way.' },
      { slug: 'story-real', title: 'Real places the stories visit', story: true, blurb: "Ford's Theatre, Las Vegas, the Philippines.", intro: "Real places used as settings, from Ford's Theatre in 1865 to the Philippines in 1945. They were seldom filmed there; the places where the cameras were are under Filming locations." },
    ],
  },
  organizations: {
    title: 'Organizations', noun: 'organizations', href: '/discover/organizations/', real: 'Real organizations', story: 'Organizations in the stories',
    types: [
      ...['networks-studios', 'production-companies', 'publishers', 'licensees', 'sponsors', 'archives-libraries', 'museums', 'foundations-societies', 'award-bodies', 'schools', 'fan-groups', 'other-organizations'].map((s) => o(s)),
      o('in-story', { title: 'Every organization in the stories', story: true }),
      { slug: 'story-airlines', title: 'Airlines', story: true, blurb: 'The carriers of flights 33, 107 and 1015.', intro: 'The carriers whose flights do not arrive as planned.' },
      { slug: 'story-companies', title: 'Companies and brands', story: true, blurb: 'Whipple, Facsimile Ltd. and the New Life Corporation.', intro: 'The makers of electric grandmothers, new bodies and bottled youth, and Whipple, whose name runs from 1964 into the 2019 series.' },
      { slug: 'story-news', title: 'Newspapers and broadcasters', story: true, blurb: 'The Dansburg Courier and its rivals.', intro: 'The newspapers, magazines and stations of the stories, some with tomorrow\'s news.' },
      { slug: 'story-governments', title: 'Governments and authorities', story: true, blurb: 'The State, and the offices of the afterlife.', intro: 'The State of "The Obsolete Man", and the offices that run the afterlife.' },
      { slug: 'story-societies', title: 'Clubs, orders and teams', story: true, blurb: 'The Hoboken Zephyrs, the Potomac Club and the Brotherhood of Truth.', intro: 'A ball club with a robot pitcher, a gentlemen\'s club, an order of monks with a prisoner, and a society that meets after death.' },
      { slug: 'story-institutions', title: 'Schools, homes and museums', story: true, blurb: 'Rock Spring School, Sunnyvale Rest and Ferguson\'s Wax Museum.', intro: 'The schools, rest homes, orphanages and museums of the stories. Each is a place too, so its page is with the places.' },
    ],
  },
};
/** Which directory a taxonomy category's shelf belongs to, as an address: catHref in taxonomy.mjs builds the same. */
export const typeHref = (dir, slug) => `/discover/${dir}/${slug}/`;
/** A story setting's or story organization's type page. */
export const SETTING_TYPE = { town: 'story-towns', building: 'story-buildings', business: 'story-businesses', craft: 'story-craft', world: 'story-worlds', beyond: 'story-beyond', land: 'story-land', real: 'story-real' };
export const STORY_ORG_TYPE = { 'story-airline': 'story-airlines', 'story-company': 'story-companies', 'story-news': 'story-news', 'story-government': 'story-governments', 'story-society': 'story-societies', 'story-institution': 'story-institutions' };
export const CHARACTER_TYPE = { human: 'humans', alien: 'aliens', robot: 'robots', supernatural: 'supernatural', animal: 'animals', object: 'objects', other: 'others' };
/** The type pages a person's broad role links to. */
export const ROLE_TYPE = { Actor: 'actors', 'Voice actor': 'voice-actors', Narrator: 'narrators-hosts', Host: 'narrators-hosts', Writer: 'writers', Director: 'directors', Producer: 'producers', Creator: 'creators-showrunners', Composer: 'composers', Artist: 'artists', Illustrator: 'artists', Family: 'family', Fan: 'fans' };

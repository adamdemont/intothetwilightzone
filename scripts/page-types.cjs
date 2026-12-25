// One page of every type, for the checks that open pages in a browser (check-a11y.cjs, check-csp.cjs).
const fs = require('node:fs');
const path = require('node:path');
module.exports = [
  '/', '/start/', '/view/', '/view/movies/', '/view/stage/', '/view/artwork/', '/listen/', '/listen/music/', '/listen/radio/', '/listen/podcasts/', '/listen/lectures/',
  '/read/', '/read/books/', '/read/comics/', '/read/magazines/', '/magazines/rod-serlings-the-twilight-zone-magazine/', '/magazines/the-twilight-zone-magazine-14/', '/read/short-stories/', '/discover/', '/discover/people/', '/discover/characters/', '/discover/places/', '/discover/events/', '/discover/sources/', '/discover/sources/posts/', '/discover/organizations/', '/discover/people/writers/', '/discover/organizations/in-story/', '/organizations/whipple/',
  '/legacy/', '/play/', '/collect/', '/quiz/', '/marathon/', '/guess/', '/echoes/',
  '/series/twilight-zone/', '/films/the-outer-limits-1963/', '/television/american-dad/', '/films/robot-chicken/', '/series/1959/', '/episodes/1959/time-enough-at-last/', '/people/rod-serling/',
  '/films/duel-1971/', '/songs/iron-maiden-twilight-zone/', '/radio/a-stop-at-willoughby/', '/radio/twilight-zone-radio-dramas-series/', '/films/the-twilight-zone-stage-play/', '/books/more-stories-from-the-twilight-zone/', '/books/to-serve-man-knight-story/',
  '/places/willoughby/', '/organizations/cayuga-productions/', '/characters/the-gremlin-nightmare-at-20-000-feet/',
  '/media/', '/media/reviews/', '/podcasts/episodes/', '/search/', '/timeline/', '/timeline/1960s/', '/rod-serling/', '/night-gallery/', '/categories/', '/about/', '/policy/', '/corrections/', '/my-zone/', '/map/', '/finder/', '/themes/', '/themes/the-uncanny/', '/404.html',
  '/account/', '/community/', '/community/guidelines/', '/community/uploads/', '/contribute/suggest/', '/contribute/share/', '/moderation/', '/privacy/', '/support/', '/terms/', '/copyright/', '/credits/images/', '/credits/images/r/',
  // The blog exists once it has a post to show (a preview shows drafts).
  ...(fs.existsSync(path.join(__dirname, '../dist/blog')) ? ['/blog/', ...fs.readdirSync(path.join(__dirname, '../dist/blog'), { withFileTypes: true }).filter((d) => d.isDirectory()).slice(0, 2).map((d) => `/blog/${d.name}/`)].filter((p) => fs.existsSync(path.join(__dirname, '../dist', p))) : []),
];

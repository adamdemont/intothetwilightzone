// Draws the site's icons and default share picture from the door mark (decision 0021):
//   public/favicon.svg, public/favicon-32.png, public/apple-touch-icon.png (180), public/og-default.png (1200 x 630).
// Run `npm run brand` after changing the mark. Colours are the default 1959 theme's, read from design/tokens.json,
// because a browser tab and a shared link can't follow the visitor's chosen theme. Uses the Playwright that CI's
// accessibility check already uses, and the site's own self-hosted fonts.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const tokens = JSON.parse(fs.readFileSync(path.join(root, 'design/tokens.json'), 'utf8'));
const c = tokens.themes['1959'].color;

// The same drawing as src/components/BrandDoor.astro, with the 1959 colours written in.
const door = (size, rx = 12) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64"><rect x=".5" y=".5" width="63" height="63" rx="${rx}" fill="${c.surface}" stroke="${c.line}"/><path d="M22 47 L42 47 L56 58 L8 58 Z" fill="${c.brass}" fill-opacity=".3"/><rect x="22" y="9" width="20" height="38" fill="${c.brass}"/><path d="M22 9 L33 13 L33 44 L22 47 Z" fill="${c.bg}"/><rect x="20.5" y="7.5" width="23" height="39.5" fill="none" stroke="${c.muted}" stroke-width="2.5"/><circle cx="30.5" cy="30" r="1.4" fill="${c.muted}"/></svg>`;

const font = (file) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'public/fonts', file)).toString('base64');
const fonts = `@font-face{font-family:LH;src:url(${font('linden-hill-latin-400-normal.woff2')})}
@font-face{font-family:LG;font-weight:500;src:url(${font('lexend-giga-latin-500-normal.woff2')})}
@font-face{font-family:Jost;font-weight:100 900;src:url(${font('jost-latin-wght-normal.woff2')})}`;

const og = `<!doctype html><meta charset="utf-8"><style>${fonts}
html,body{margin:0}
body{width:1200px;height:630px;background:radial-gradient(70% 90% at 82% 100%,${c['glow-2']},${c.bg} 70%);color:${c.text};font-family:Jost;display:grid;grid-template-columns:1fr 250px;gap:40px;align-items:center;padding:0 80px;box-sizing:border-box;overflow:hidden}
.k{font:500 20px LG;letter-spacing:.14em;text-transform:uppercase;color:${c.muted}}
h1{font:400 84px/1 LH;margin:22px 0 0;white-space:nowrap}
h1 em{font-size:.8em;color:${c.muted}}
.t{font:500 19px LG;letter-spacing:.12em;text-transform:uppercase;color:${c['text-soft']};margin-top:22px}
p{font-size:28px;line-height:1.4;color:${c['text-soft']};margin:34px 0 0;max-width:640px}
.d{justify-self:end}
</style><body><div><div class="k">intothetwilightzone.com</div><h1>Into <em>the</em> Twilight Zone</h1><div class="t">A fan-made living history</div>
<p>Every series, episode and person, and everything it inspired. Sourced, non-commercial, by fans.</p></div><div class="d">${door(250)}</div></body>`;

(async () => {
  fs.writeFileSync(path.join(root, 'public/favicon.svg'), door(64).replace(/ width="64" height="64"/, '') + '\n');
  const browser = await chromium.launch();
  const shot = async (html, w, h, out) => {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(root, 'public', out), omitBackground: out !== 'og-default.png' });
    await page.close();
  };
  // Phones round the home-screen icon themselves, so that one is drawn square.
  const icon = (s, rx) => `<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block}</style>${door(s, rx)}`;
  await shot(icon(32), 32, 32, 'favicon-32.png');
  await shot(icon(180, 0), 180, 180, 'apple-touch-icon.png');
  await shot(og, 1200, 630, 'og-default.png');
  await browser.close();
  console.log('Wrote favicon.svg, favicon-32.png, apple-touch-icon.png, og-default.png');
})();

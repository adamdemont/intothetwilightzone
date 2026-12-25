// The opening animation on the home page (decision 0028): under three seconds, silent, one for each era's theme.
//
// It starts by itself, once per visit, when someone arrives at the home page from outside the site; the script at the
// top of Base.astro decides that and covers the page with the class "at-intro" before the first paint. Any click, tap,
// key or scroll ends it. It doesn't play by itself with Motion off. /?intro replays it and /?intro=1985 plays that era's,
// whatever the Motion setting is, because the visitor asked for it.
// Every picture here is our own: nothing from the shows' title sequences.
(() => {
  const root = document.documentElement, LENGTH = 2900, NAME = 'Into the Twilight Zone', TAU = Math.PI * 2;
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const ease = (n) => n * n * (3 - 2 * n);

  // Plays one era's opening over the window, or over the element given. Returns a function that ends it early.
  function play(era, host, done = () => {}) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    const box = host ? host.getBoundingClientRect() : { width: root.clientWidth, height: innerHeight };
    const W = box.width, H = box.height, M = Math.hypot(W, H) / 2, X = W / 2, Y = H / 2, S = Math.min(W, H);
    const sharp = Math.min(devicePixelRatio || 1, 1.5);
    canvas.className = 'zone-intro';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(W * sharp); canvas.height = Math.round(H * sharp);
    c.scale(sharp, sharp);
    const css = getComputedStyle(root), color = (name) => css.getPropertyValue(`--${name}`).trim();
    const bg = color('bg'), star = color('star'), glow = color('glow'), deep = color('glow-2'), gold = color('brass'), text = color('text');
    const face = color('font-display') || 'serif', largest = Math.min(78, W * 0.1);
    document.fonts?.load(`40px ${face}`, NAME).catch(() => {});
    const bits = Array.from({ length: 260 }, () => ({ a: Math.random() * TAU, r: Math.random(), x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8, p: Math.random() }));

    const light = (x, y, r, paint, alpha) => {
      if (r <= 0 || alpha <= 0) return;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, paint); g.addColorStop(1, 'transparent');
      c.globalAlpha = alpha; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const dot = (x, y, r, alpha) => { c.globalAlpha = clamp(alpha); c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); };
    const line = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    // Cuts a hole in the cover, so the page shows through.
    const cut = (shape) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; c.fillStyle = bg; shape(); c.restore(); };
    const name = (alpha, y = Y, paint = text) => {
      if (alpha <= 0 || (document.fonts && !document.fonts.check(`40px ${face}`, NAME))) return;
      c.font = `${largest}px ${face}`;
      const wide = c.measureText(NAME).width, fit = Math.min(1, (W * 0.86) / wide);
      // A shade behind the words keeps them easy to read over what is moving.
      c.save(); c.translate(X, y); c.scale(1, 0.32); light(0, 0, wide * fit * 0.68, bg, clamp(alpha) * 0.6); c.restore();
      c.font = `${largest * fit}px ${face}`; c.globalAlpha = clamp(alpha); c.fillStyle = paint; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(NAME, X, y);
    };

    // u runs from 0 to 1; part(a, b) is how far along the stretch from a to b is.
    const ERAS = {
      1959(u, part) { // An old set warms up, rings rush toward you, and the picture opens as a circle.
        const wide = part(0.02, 0.14), tall = part(0.13, 0.28), open = part(0.68, 1), h = 1.5 + (H / 2) * tall;
        c.save(); c.beginPath(); c.rect(X - (W / 2) * wide, Y - h, W * wide, h * 2); c.clip();
        light(X, Y, M, glow, 0.28 * tall);
        c.strokeStyle = star;
        for (let i = 0; i < 12; i++) { const k = (i + u * u * 11) % 12 / 12; c.globalAlpha = tall * 0.5 * Math.sin(k * Math.PI); c.lineWidth = 1 + k * k * M * 0.055; c.beginPath(); c.arc(X, Y, k * k * k * M * 1.25, 0, TAU); c.stroke(); }
        c.globalAlpha = 0.85 * (1 - tall); c.fillStyle = star; c.fillRect(0, Y - h, W, h * 2);
        c.restore();
        name(part(0.3, 0.42) * (1 - part(0.6, 0.7)));
        if (open > 0) {
          const r = open * M * 1.06;
          cut(() => dot(X, Y, r, 1));
          c.globalAlpha = 0.8 * (1 - open); c.strokeStyle = star; c.lineWidth = 2 + 10 * open; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.stroke();
        }
      },
      1983(u, part) { // Dusk goes down, the stars come out and begin to rise, and the night lifts away.
        const night = part(0, 0.4), rise = Math.pow(clamp((u - 0.28) / 0.72), 2.4), lift = part(0.64, 1);
        light(W * 0.5, H * (1 + night * 0.35), M * 1.1, glow, 0.75 * (1 - night * 0.55));
        light(W * 0.25, H * (0.95 + night * 0.3), M, deep, 0.6 * (1 - night * 0.4));
        c.strokeStyle = c.fillStyle = star; c.lineCap = 'round';
        for (const b of bits) {
          const y = (((b.y - rise * 2.6 * b.z) % 1) + 1) % 1 * H * 1.1, trail = rise * b.z * H * 0.22, a = clamp(night * 2.4 - b.p * 1.4) * b.z;
          if (trail < 2) dot(b.x * W, y, b.z * 1.7, a); else { c.globalAlpha = a; c.lineWidth = b.z * 2; line(b.x * W, y, b.x * W, y + trail); }
        }
        name(part(0.26, 0.4) * (1 - part(0.6, 0.72)), Y - rise * H * 0.5);
        if (lift > 0) cut(() => {
          const edge = H * 0.35, y = H - lift * (H + edge), g = c.createLinearGradient(0, y, 0, y + edge);
          g.addColorStop(0, 'transparent'); g.addColorStop(1, bg); c.fillStyle = g; c.fillRect(0, y, W, H - y + 1);
        });
      },
      1985(u, part) { // Splinters of violet light spin together into an orb, and its rays open the page.
        const pull = part(0, 0.6), open = part(0.66, 1), orb = S * (0.06 + 0.13 * pull) * (1 + 0.05 * Math.sin(u * 40));
        light(X, Y, M * 0.9, deep, 0.75 * pull);
        for (const [i, b] of bits.slice(0, 110).entries()) {
          const r = (0.25 + b.r) * M * (1 - pull) + orb * 0.5, a = b.a + pull * pull * 5 + u * 1.5, s = S * 0.045 * b.z * (1 - pull * 0.6);
          c.save(); c.translate(X + Math.cos(a) * r, Y + Math.sin(a) * r); c.rotate(a * 2 + b.p * 6);
          c.globalAlpha = clamp(u * 9 - b.p) * (0.25 + 0.6 * b.z) * (1 - pull * 0.75); c.fillStyle = i % 3 ? glow : gold;
          c.beginPath(); c.moveTo(-s, -s * 0.3); c.lineTo(s * 1.4, 0); c.lineTo(-s * 0.4, s * 0.55); c.fill(); c.restore();
        }
        light(X, Y, orb * 2.6, glow, 0.9 * pull * (1 - open)); light(X, Y, orb, gold, 0.9 * pull * (1 - open));
        name(part(0.36, 0.5) * (1 - part(0.62, 0.72)), Y + S * 0.33);
        if (open > 0) {
          const rays = 14, far = M * 1.1, half = (Math.PI / rays) * Math.min(1.05, open * 1.25), reach = far * Math.min(1, open * 2.2);
          const wedges = (grow) => { for (let i = 0; i < rays; i++) { const a = (i / rays) * TAU + open * 0.5; c.beginPath(); c.moveTo(X, Y); c.arc(X, Y, reach, a - half * grow, a + half * grow); c.closePath(); c.fill(); } };
          c.globalAlpha = 0.45 * (1 - open); c.fillStyle = glow; wedges(1.35);
          cut(() => { wedges(1); dot(X, Y, open * open * far, 1); });
        }
      },
      2002(u, part) { // Orbits draw themselves, swing into line, and a cold slit of light opens like a gate.
        const draw = part(0, 0.42), line_up = part(0.3, 0.66), open = part(0.68, 1);
        light(X, Y, M, deep, 0.7 * draw);
        c.strokeStyle = star; c.lineWidth = 1.4;
        for (let i = 1; i < 8; i++) {
          const a = i * M * 0.13, b = a * (0.42 - 0.41 * line_up), turn = (i * 0.45) * (1 - line_up) + (Math.PI / 2) * line_up, end = TAU * clamp(draw * 1.6 - i * 0.07), at = i * 2 + end;
          c.globalAlpha = 0.5; c.beginPath(); c.ellipse(X, Y, a, Math.max(0.5, b), turn, i * 2, at); c.stroke();
          const x = Math.cos(at) * a, y = Math.sin(at) * b;
          c.fillStyle = gold; dot(X + x * Math.cos(turn) - y * Math.sin(turn), Y + x * Math.sin(turn) + y * Math.cos(turn), 3.4, 1 - line_up);
        }
        name(part(0.2, 0.34) * (1 - part(0.52, 0.64)));
        const beam = part(0.5, 0.7) * (1 - open), half = open * (W / 2 + 4);
        const side = (dir) => {
          const x = X + dir * half, w = dir * S * 0.22, g = c.createLinearGradient(x, 0, x + w, 0);
          g.addColorStop(0, star); g.addColorStop(0.12, glow); g.addColorStop(1, 'transparent');
          c.globalAlpha = 0.85 * beam; c.fillStyle = g; c.fillRect(Math.min(x, x + w), 0, Math.abs(w), H);
        };
        side(1); side(-1);
        if (open > 0) cut(() => c.fillRect(X - half, 0, half * 2, H));
      },
      2019(u, part) { // Through deep space toward an eclipse, until the stars themselves open onto the page.
        const fly = u * 0.35 + Math.pow(u, 3) * 1.5, moon = part(0.12, 0.62), open = part(0.64, 1), r = S * (0.05 + 0.17 * moon);
        light(X, Y, M, deep, 0.8);
        c.fillStyle = c.strokeStyle = star; c.lineCap = 'round';
        for (const b of bits) {
          const z = 1 - ((b.r + fly) % 1), d = (0.05 / (z + 0.05)) * M * 1.7, d2 = d * (1 - 0.1 * u), a = clamp(u * 8) * clamp((1 - z) * 1.6);
          c.globalAlpha = a; c.lineWidth = 0.6 + (1 - z) * 2; line(X + Math.cos(b.a) * d, Y + Math.sin(b.a) * d, X + Math.cos(b.a) * d2, Y + Math.sin(b.a) * d2);
        }
        light(X, Y, r * 2.4, glow, moon); light(X + r * 0.75, Y - r * 0.6, r * 0.9, star, 0.85 * moon);
        c.fillStyle = bg; dot(X, Y, r, moon * 4);
        c.globalAlpha = 0.8 * moon; c.lineWidth = 1.5; c.strokeStyle = gold; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.stroke();
        name(part(0.32, 0.46) * (1 - part(0.62, 0.72)), Y + S * 0.34);
        if (open > 0) {
          const size = (b) => Math.pow(clamp(open * 1.5 - b.p * 0.5), 2) * M * 0.8;
          c.fillStyle = star;
          for (const b of bits.slice(0, 90)) light(b.x * W, b.y * H, size(b) * 1.5 + 6 * open, star, 0.3 * (1 - open));
          cut(() => { for (const b of bits.slice(0, 90)) light(b.x * W, b.y * H, size(b), bg, 1); });
          cut(() => { c.globalAlpha = part(0.88, 1); c.fillRect(0, 0, W, H); });
        }
      },
    };
    const scene = ERAS[era] || ERAS[1959];
    const at = (u) => { c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.fillStyle = bg; c.fillRect(0, 0, W, H); scene(u, (a, b) => ease(clamp((u - a) / (b - a)))); };
    let over = false, start = 0;
    const end = () => { if (over) return; over = true; canvas.remove(); done(); };
    const skip = () => { if (over) return; canvas.classList.add('leaving'); setTimeout(end, 220); };
    (host || document.body).append(canvas);
    at(0);
    requestAnimationFrame(function step(now) {
      if (over) return;
      start ||= now;
      const u = (now - start) / LENGTH;
      if (u >= 1) { end(); return; }
      at(u);
      requestAnimationFrame(step);
    });
    skip.at = at; // Lets a still be drawn at any moment.
    return skip;
  }
  window.zoneIntro = play;

  if (!root.classList.contains('at-intro')) return;
  const events = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  const skip = play(root.dataset.theme || '1959', null, () => events.forEach((e) => removeEventListener(e, skip)));
  root.classList.remove('at-intro'); // The canvas covers the page from here on.
  events.forEach((e) => addEventListener(e, skip, { passive: true }));
})();

// Sights and sounds on every page (decision 0027; plan docs/plans/sights-and-sounds-2026-12-25.md).
//
// 1. The Sound and Motion switches in the header. Sound is off until a visitor turns it on; Motion follows the device's
//    reduced-motion setting until they choose. Both choices stay in this browser. The small script at the top of
//    Base.astro puts the classes "still" and "sound-on" on <html> before the first paint; this file does the rest.
// 2. The moving sky: each era's background, redrawn slowly behind the page.
// 3. The channel change: half a second of snow when the theme changes.
// The door, the changing room and the story openings have their own components (src/components/zone/) and call
// window.zone for motion and sound effects.
(() => {
  const root = document.documentElement;
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const era = () => root.dataset.theme || '1959';
  const moving = () => !root.classList.contains('still');
  const soundOn = () => root.classList.contains('sound-on');

  // ---- 1. Sound ----
  let ctx, audio, loading;
  const volume = () => Number(read('tz-volume') ?? 60) / 100;
  const load = () => (loading ??= import('/zone-audio.js').then((m) => { audio = m.zoneAudio(ctx); audio.volume(volume()); return audio; }));
  // A browser lets a page make sound only after the visitor has pressed something, so a saved "on" waits for that.
  function startSound() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return Promise.resolve();
    ctx ??= new C();
    ctx.resume();
    return load().then(() => { if (soundOn() && !audio.playing()) audio.play(era()); });
  }
  const armed = () => { if (soundOn() && !audio?.playing()) startSound(); disarm(); };
  const disarm = () => ['pointerdown', 'keydown'].forEach((t) => document.removeEventListener(t, armed, true));
  function setSound(on, keep = true) {
    root.classList.toggle('sound-on', on);
    if (keep) save('tz-sound', on ? 'on' : 'off');
    disarm();
    return on ? startSound() : audio?.stop();
  }
  if (soundOn()) {
    ['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, armed, true));
    if (navigator.userActivation?.hasBeenActive) armed();
  }
  document.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => setSound(!soundOn())));
  document.querySelectorAll('[data-volume]').forEach((r) => {
    r.value = String(volume() * 100);
    r.addEventListener('input', () => { save('tz-volume', r.value); audio?.volume(r.value / 100); });
  });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  addEventListener('pagehide', () => ctx?.suspend());
  addEventListener('pageshow', (e) => { if (e.persisted) ctx?.resume(); });
  // A trailer, song or podcast on the page has the floor: the era's sound stops for this page.
  document.addEventListener('click', (e) => { if (e.target.closest('[data-embed], [data-audio]') && soundOn()) setSound(false, false); });

  // ---- 2. The moving sky ----
  const canvas = document.createElement('canvas');
  canvas.className = 'zone-sky';
  canvas.setAttribute('aria-hidden', 'true');
  const c = canvas.getContext('2d');
  const stars = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), z: 0.25 + Math.random() * 0.75, p: Math.random() * 6 }));
  let W = 0, H = 0, colors = {}, last = 0, running = false;
  const size = () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; };
  const tint = () => { const s = getComputedStyle(root); colors = { star: s.getPropertyValue('--star'), glow: s.getPropertyValue('--glow'), deep: s.getPropertyValue('--glow-2') }; };
  const mod = (a, n) => ((a % n) + n) % n;
  function drift(n, dx, dy, t, alpha) {
    c.fillStyle = colors.star;
    for (const s of stars.slice(0, n)) {
      c.globalAlpha = alpha * s.z * (0.75 + 0.25 * Math.sin(t * 0.6 + s.p));
      c.beginPath();
      c.arc(mod(s.x * W + dx * s.z * t, W), mod(s.y * H + dy * s.z * t - scrollY * 0.05 * s.z, H), s.z * 1.4, 0, 7);
      c.fill();
    }
  }
  function light(x, y, r, color, alpha) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'transparent');
    c.globalAlpha = alpha; c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  // Faint enough to read over: each layer is no stronger than the still texture it replaces in site.css.
  const SKIES = {
    1959(t, M) { // Rings coming slowly toward you.
      c.strokeStyle = colors.deep;
      for (let i = 0; i < 11; i++) { const k = mod(i + t * 0.09, 11) / 11; c.globalAlpha = 0.42 * Math.sin(k * Math.PI); c.lineWidth = 2 + k * k * M * 0.07; c.beginPath(); c.arc(W / 2, H * 0.3, k * k * M * 0.95, 0, 7); c.stroke(); }
    },
    1983(t, M) { // Stars rising over a dusk horizon.
      light(W / 2, H * 1.15, M * 0.6, colors.glow, 0.26); light(W * 0.3, H * 1.1, M * 0.45, colors.deep, 0.24); drift(170, 1.2, -3, t, 0.75);
    },
    1985(t, M) { // Violet light that breathes from wall to wall.
      const b = 0.09 * Math.sin(t * 0.35); light(0, H * 0.45, M * 0.3, colors.glow, 0.1 + b); light(W, H * 0.45, M * 0.3, colors.glow, 0.1 - b); drift(120, 0, 4, t, 0.6);
    },
    2002(t, M) { // Orbits, each with one traveler.
      c.strokeStyle = c.fillStyle = colors.star; c.lineWidth = 1;
      for (let i = 1; i < 7; i++) {
        const a = i * M * 0.11, b = i * M * 0.045, turn = i * 0.32 + t * 0.012, at = (t * 0.14) / i + i * 2;
        c.globalAlpha = 0.14; c.beginPath(); c.ellipse(W * 0.6, H * 0.45, a, b, turn, 0, 7); c.stroke();
        const x = Math.cos(at) * a, y = Math.sin(at) * b;
        c.globalAlpha = 0.6; c.beginPath(); c.arc(W * 0.6 + x * Math.cos(turn) - y * Math.sin(turn), H * 0.45 + x * Math.sin(turn) + y * Math.cos(turn), 2.2, 0, 7); c.fill();
      }
    },
    2019(t) { drift(220, -2.5, 0.8, t, 0.75); }, // Deep space, drifting.
  };
  function draw(ms) { c.globalAlpha = 1; c.clearRect(0, 0, W, H); SKIES[era()]?.(ms / 1000, Math.max(W, H)); }
  // Twenty pictures a second are plenty for something this slow, and easy on a phone's battery.
  function frame(ms) { if (!moving() || document.hidden) { running = false; return; } if (ms - last > 48) { last = ms; draw(ms); } requestAnimationFrame(frame); }
  function sky() {
    root.classList.toggle('sky', moving());
    if (!moving()) { canvas.remove(); return; }
    if (!canvas.isConnected) document.body.append(canvas);
    size(); tint(); draw(performance.now());
    if (!running) { running = true; requestAnimationFrame(frame); }
  }
  addEventListener('resize', () => { if (moving()) { size(); draw(performance.now()); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && moving()) sky(); });
  document.querySelectorAll('[data-motion]').forEach((b) => b.addEventListener('click', () => {
    root.classList.toggle('still');
    save('tz-motion', moving() ? 'on' : 'off');
    sky();
  }));
  sky();

  // ---- 3. The channel change ----
  function snow() {
    const s = document.createElement('canvas'), g = s.getContext('2d'), w = (s.width = 320), h = (s.height = 200), img = g.createImageData(w, h), t0 = performance.now();
    s.className = 'zone-snow'; s.setAttribute('aria-hidden', 'true');
    document.body.append(s);
    (function step(t) {
      const age = Math.max(0, t - t0);
      if (age > 520) { s.remove(); return; }
      for (let i = 0; i < img.data.length; i += 4) { img.data[i] = img.data[i + 1] = img.data[i + 2] = 40 + Math.random() * 100; img.data[i + 3] = 255; }
      g.putImageData(img, 0, 0);
      s.style.opacity = String(age < 200 ? 0.92 : 0.92 * (1 - (age - 200) / 320));
      requestAnimationFrame(step);
    })(t0);
  }
  document.querySelectorAll('[data-theme-pick]').forEach((s) => s.addEventListener('change', () => {
    if (moving()) snow();
    tint();
    if (audio?.playing()) { audio.tune(); audio.play(era()); }
  }));

  // For the door, the changing room and the story openings.
  window.zone = { moving, soundOn, setSound, sfx: (name) => { if (soundOn() && audio) audio[name](); } };
  document.dispatchEvent(new Event('zone:ready'));
})();

// The sounds of the eras (decision 0027), loaded only once a visitor turns Sound on. Every sound is worked out by the
// browser from numbers: there are no recordings, and no melody from any show. zoneAudio(ctx) works on a live or an
// offline audio context, so scripts/check-play.cjs can measure that each era is neither silent nor too loud.
export function zoneAudio(ctx) {
  const rate = ctx.sampleRate, rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.floor(Math.random() * l.length)];
  const out = ctx.createGain(); out.gain.value = 0.5;
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 8;
  out.connect(limit).connect(ctx.destination);
  const noiseBuf = ctx.createBuffer(1, rate * 4, rate); { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const hall = ctx.createConvolver(); { const b = ctx.createBuffer(2, rate * 4, rate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); } hall.buffer = b; }
  const wet = ctx.createGain(); wet.gain.value = 0.5; hall.connect(wet).connect(out);

  let bed = null;
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const osc = (type, f, to, t0, t1) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(t0); if (t1) o.stop(t1); return o; };
  const noise = (to, t0, t1) => { const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.connect(to); n.start(t0, Math.random() * 3); if (t1) n.stop(t1); return n; };
  // A slow wobble on a gain or a frequency.
  const wobble = (param, hz, depth, keep, t0) => { const g = gain(depth); g.connect(param); keep.push(osc('sine', hz, g, t0)); };
  const note = (dest, f, t, len, vol, parts) => { for (const [m, v] of parts) { const g = gain(0, dest); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len / Math.sqrt(m)); osc('sine', f * m, g, t, t + len + 0.1); } };
  const swell = (dest, f, t, len, vol, type) => { const g = gain(0, dest); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.5); g.gain.linearRampToValueAtTime(0, t + len); osc(type, f, g, t, t + len); osc(type, f * 1.006, g, t, t + len); };

  // Each era: `start` lays the steady sound, `step` adds single events at uneven, random times.
  const eras = {
    1959: { start(b, k, t) {
        const g = gain(0.2, filter('lowpass', 700, 0.5, b)); g.gain.value = 0.11; wobble(g.gain, 0.13, 0.04, k, t);
        k.push(osc('triangle', 220.4, gain(0.5, g), t), osc('triangle', 277.6, gain(0.35, g), t), osc('sine', 330.9, gain(0.4, g), t));
        k.push(osc('triangle', 55, g, t), osc('triangle', 55.4, g, t), osc('sine', 82.6, g, t));
        k.push(noise(filter('bandpass', 1900, 0.7, gain(0.02, b)), t)); },
      step(b, t) { if (Math.random() < 0.6) note(b, pick([185, 207.7, 233.1, 293.7, 329.6, 370, 415.3]), t, 4.5, 0.2, [[1, 1], [4, 0.22], [10, 0.04]]);
        else { const g = gain(0, b); const o = osc('sine', rnd(500, 640), g, t, t + 5); const v = gain(7); v.connect(o.frequency); osc('sine', 5.5, v, t, t + 5); o.frequency.linearRampToValueAtTime(rnd(420, 760), t + 4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 2); g.gain.linearRampToValueAtTime(0, t + 5); }
        return rnd(3, 7); } },
    1983: { start(b, k, t) {
        const f = filter('lowpass', 520, 0.8, gain(0.16, b)); wobble(f.frequency, 0.07, 260, k, t);
        for (const h of [73.4, 73.9, 110, 146.8, 174.6]) k.push(osc('sawtooth', h, f, t));
        k.push(noise(filter('bandpass', 620, 0.6, gain(0.02, b)), t)); },
      step(b, t) { const f = rnd(4100, 4500); for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) { const g = gain(0, b), s = t + c * 0.55 + i * 0.045; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.03, s + 0.01); g.gain.linearRampToValueAtTime(0, s + 0.035); osc('sine', f, g, s, s + 0.05); }
        if (Math.random() < 0.4) swell(b, pick([349.2, 440, 523.3]), t, 6, 0.07, 'triangle'); return rnd(2.2, 4.5); } },
    1985: { start(b, k, t) {
        const f = filter('bandpass', 520, 1.6, gain(0.3, b)); wobble(f.frequency, 0.09, 300, k, t);
        k.push(osc('square', 61.7, f, t), osc('sawtooth', 62.2, f, t), osc('square', 92.5, f, t));
        const s = gain(0.07, b); wobble(s.gain, 0.5, 0.05, k, t); k.push(osc('sine', 46.2, s, t)); },
      step(b, t) { note(b, pick([740, 831, 988, 1109, 1480]), t, 3.5, 0.13, [[1, 1], [2.76, 0.5], [5.4, 0.2]]); return rnd(2, 6); } },
    2002: { start(b, k, t) {
        const g = gain(0.22, filter('lowpass', 1100, 0.7, b)); for (const h of [60, 120, 180.3, 300.6]) k.push(osc('sawtooth', h, gain(40 / (h + 40), g), t));
        k.push(noise(filter('highpass', 5200, 0.7, gain(0.014, b)), t)); },
      step(b, t) { for (const d of [0, 0.32]) { const g = gain(0, b); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(d ? 0.4 : 0.6, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.4); const o = osc('triangle', 110, g, t + d, t + d + 0.5); o.frequency.exponentialRampToValueAtTime(55, t + d + 0.3); }
        if (Math.random() < 0.25) for (let i = 0; i < 4; i++) { const g = gain(0, b), s = t + 0.8 + i * 0.07; g.gain.setValueAtTime(0.05, s); g.gain.linearRampToValueAtTime(0, s + 0.05); osc('triangle', pick([1800, 2400, 3100]), g, s, s + 0.06); } return rnd(1.35, 1.6); } },
    2019: { start(b, k, t) {
        const w = filter('bandpass', 480, 0.9, gain(0.3, b)); wobble(w.frequency, 0.05, 240, k, t); k.push(noise(w, t));
        const g = gain(0.08, b); wobble(g.gain, 0.08, 0.04, k, t); k.push(osc('sine', 146.6, g, t), osc('sine', 220.9, gain(0.6, g), t)); k.push(osc('sine', 48.9, g, t), osc('sine', 73.6, g, t), osc('sine', 49.4, g, t)); },
      step(b, t) { const f = pick([196, 233.1, 277.2, 311.1]), g = gain(0, b); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 4); g.gain.linearRampToValueAtTime(0, t + 4.15); osc('triangle', f, g, t, t + 4.3); osc('sine', f * 2.01, g, t, t + 4.3); return rnd(5, 9); } },
  };

  function stop(fade = 1.2) { if (!bed) return; const b = bed; bed = null; clearInterval(b.timer); const t = ctx.currentTime; b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, fade / 4); for (const n of b.keep) n.stop(t + fade + 0.5); }
  function play(era, seconds) {
    stop(); const t = ctx.currentTime, g = gain(0, out), send = gain(0.55, hall); g.connect(send);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.6);
    const keep = [], e = eras[era]; e.start(g, keep, t); let next = t + 1.2;
    const run = (until) => { while (next < until) next += e.step(g, next); };
    if (seconds) { run(t + seconds); return; }
    bed = { g, keep, timer: setInterval(() => run(ctx.currentTime + 1.5), 500) }; run(t + 1.5);
  }
  return { out, play, stop, playing: () => Boolean(bed),
    volume(v) { out.gain.setTargetAtTime(v * v, ctx.currentTime, 0.05); },
    // A dry hinge: short uneven clicks through a narrow, moving band.
    creak() { let t = ctx.currentTime + 0.05; const f = filter('bandpass', 700, 9, gain(11, out)); f.connect(gain(4, hall)); f.frequency.setValueAtTime(520, t); f.frequency.linearRampToValueAtTime(980, t + 0.9); f.frequency.linearRampToValueAtTime(610, t + 2); const end = t + 1.9;
      while (t < end) { const g = gain(0, f); g.gain.setValueAtTime(rnd(0.35, 0.8), t); g.gain.linearRampToValueAtTime(0, t + 0.008); noise(g, t, t + 0.01); t += rnd(0.012, 0.03) + 0.03 * Math.pow(1 - (end - t) / 1.9, 2); } },
    tune() { const t = ctx.currentTime, g = gain(0, out), n = noise(filter('highpass', 900, 0.4, g), t, t + 0.6); g.gain.setValueAtTime(0.3, t); g.gain.setValueAtTime(0.15, t + 0.18); g.gain.linearRampToValueAtTime(0, t + 0.55);
      const w = gain(0.03, out); w.gain.linearRampToValueAtTime(0, t + 0.45); const o = osc('sine', 1600, w, t, t + 0.5); o.frequency.exponentialRampToValueAtTime(260, t + 0.4); return n; },
    tick() { const t = ctx.currentTime; note(out, 1900, t, 0.05, 0.2, [[1, 1]]); },
    thud() { const t = ctx.currentTime, g = gain(0, out); g.gain.setValueAtTime(1.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); const o = osc('sine', 80, g, t, t + 1); o.frequency.exponentialRampToValueAtTime(34, t + 0.5); g.connect(hall); },
  };
}

// Pictures, video and audio on record pages (docs/plans/media-players-2026-11-29.md, decision 0019).
//
// 1. Picture viewer. Any [data-gallery] holds a JSON list of its pictures; a link or button with data-view="<n>"
//    opens picture n in a modal viewer with Previous/Next, Zoom in/out/Fit and Close, its caption and full credit.
//    Keys: Left/Right arrows, + and -, 0 to fit, Escape to close. Swipe left or right on a touch screen. Zoomed
//    pictures scroll (drag with a mouse, or use the scroll bars and keys). Without JavaScript each link opens the
//    picture itself.
// 2. Click-to-play embeds. A [data-embed] button stands in for a player from YouTube, Vimeo, the Internet Archive,
//    Spotify or SoundCloud. Nothing loads from the other site until the visitor presses it (privacy and speed),
//    then the button is swapped for the host's own player.
// 3. Podcast audio. A button with data-audio="<url>" plays that episode's audio, from the podcast's own feed, in
//    one player bar at the bottom of the page.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (tag, attrs = {}, kids = []) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) k === 'text' ? (n.textContent = v) : n.setAttribute(k, v);
    for (const k of kids) n.append(k);
    return n;
  };
  const ICON = {
    prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    in: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2M11 8v6M8 11h6"/>', out: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2M8 11h6"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  };
  const icon = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</g></svg>`;
  const btn = (k, label, cls) => { const b = el('button', { type: 'button', class: `tz-viewer-btn ${cls ?? ''}`, 'aria-label': label, title: label }); b.innerHTML = icon(k); return b; };

  // ---- 1. Picture viewer ----
  let dlg, img, stage, count, caption, prevB, nextB, zinB, zoutB, fitB, items = [], at = 0, scale = 1, opener = null;
  const STEPS = [1, 1.5, 2, 3, 4];
  function build() {
    dlg = el('dialog', { class: 'tz-viewer', 'aria-label': 'Picture viewer' });
    count = el('p', { class: 'tz-viewer-count', 'aria-live': 'polite' });
    zoutB = btn('out', 'Zoom out'); zinB = btn('in', 'Zoom in'); fitB = btn('fit', 'Fit to screen'); const closeB = btn('close', 'Close viewer', 'tz-viewer-close');
    const bar = el('div', { class: 'tz-viewer-bar' }, [count, el('div', { class: 'tz-viewer-tools' }, [zoutB, zinB, fitB, closeB])]);
    img = el('img', { alt: '', decoding: 'async' });
    stage = el('div', { class: 'tz-viewer-stage', tabindex: '0', 'aria-label': 'Picture. When zoomed in, scroll or drag to move around it.' }, [img]);
    prevB = btn('prev', 'Previous picture', 'tz-viewer-prev'); nextB = btn('next', 'Next picture', 'tz-viewer-next');
    caption = el('div', { class: 'tz-viewer-caption' });
    dlg.append(bar, el('div', { class: 'tz-viewer-main' }, [prevB, stage, nextB]), caption);
    document.body.append(dlg);
    prevB.onclick = () => go(-1); nextB.onclick = () => go(1);
    zinB.onclick = () => zoom(1); zoutB.onclick = () => zoom(-1); fitB.onclick = () => setScale(1);
    closeB.onclick = () => dlg.close();
    dlg.addEventListener('close', () => { document.documentElement.classList.remove('tz-viewer-open'); opener?.focus(); });
    // A click on the dark area around the picture closes the viewer, as most viewers do.
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft' && scale === 1) { e.preventDefault(); go(-1); }
      else if (e.key === 'ArrowRight' && scale === 1) { e.preventDefault(); go(1); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoom(1); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoom(-1); }
      else if (e.key === '0') { e.preventDefault(); setScale(1); }
    });
    img.addEventListener('dblclick', (e) => { e.preventDefault(); setScale(scale === 1 ? 2 : 1); });
    // Mouse drag pans a zoomed picture; a horizontal swipe on an unzoomed one goes to the next or previous.
    let drag = null;
    stage.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, sl: stage.scrollLeft, st: stage.scrollTop, t: e.pointerType, moved: false }; if (scale > 1 && e.pointerType === 'mouse') { stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); } });
    stage.addEventListener('pointermove', (e) => { if (!drag || scale === 1 || drag.t !== 'mouse') return; stage.scrollLeft = drag.sl - (e.clientX - drag.x); stage.scrollTop = drag.st - (e.clientY - drag.y); });
    stage.addEventListener('pointerup', (e) => {
      stage.classList.remove('dragging');
      if (drag && scale === 1 && drag.t !== 'mouse') { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(dx < 0 ? 1 : -1); }
      drag = null;
    });
  }
  function setScale(s) {
    const old = scale; scale = s;
    const cx = (stage.scrollLeft + stage.clientWidth / 2) / (old || 1), cy = (stage.scrollTop + stage.clientHeight / 2) / (old || 1);
    dlg.classList.toggle('zoomed', s > 1);
    img.style.width = s > 1 ? `${Math.round(fitWidth() * s)}px` : '';
    stage.scrollLeft = cx * s - stage.clientWidth / 2; stage.scrollTop = cy * s - stage.clientHeight / 2;
    const i = STEPS.indexOf(s);
    zinB.disabled = i === STEPS.length - 1; zoutB.disabled = i === 0; fitB.disabled = s === 1;
    count.textContent = `${at + 1} of ${items.length}${s > 1 ? ` · ${Math.round(s * 100)}%` : ''}`;
  }
  // The width the picture has when it fits the stage.
  function fitWidth() { const it = items[at]; const r = Math.min(stage.clientWidth / it.w, stage.clientHeight / it.h, 1.6); return it.w * r; }
  function zoom(d) { const i = Math.max(0, Math.min(STEPS.length - 1, STEPS.indexOf(scale) + d)); setScale(STEPS[i]); }
  function go(d) { if (items.length < 2) return; at = (at + d + items.length) % items.length; show(); }
  function show() {
    const it = items[at];
    img.classList.remove('in'); img.src = it.src; img.alt = it.alt; img.width = it.w; img.height = it.h;
    img.onload = () => { if (!reduce) img.classList.add('in'); };
    caption.replaceChildren(el('p', { class: 'tz-viewer-title', text: it.title }), credit(it));
    prevB.hidden = nextB.hidden = items.length < 2;
    setScale(1);
  }
  function credit(it) {
    const p = el('p', { class: 'tz-viewer-credit' });
    const a = (href, text) => el('a', { href, text });
    p.append(`${it.creator} · `, a(it.licenseHref, it.license), ' · ', a(it.sourceUrl, it.sourceName), ' · ', a(`/credits/images/${/^people-[a-z]/.test(it.id) ? `${it.id[7]}/` : ''}#${it.id}`, 'Full credit'));
    return p;
  }
  function open(list, n, from) {
    if (!dlg) build();
    items = list; at = n; opener = from;
    document.documentElement.classList.add('tz-viewer-open');
    dlg.showModal(); show(); stage.focus();
  }
  // Buttons that only work with the viewer stay hidden until it is here.
  if (window.HTMLDialogElement) document.querySelectorAll('.record-gallery-all[hidden]').forEach((b) => { b.hidden = false; });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-view]');
    if (!t || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const g = t.closest('[data-gallery]'); const data = g?.querySelector('script[data-gallery-items]');
    if (!data || !window.HTMLDialogElement) return;
    e.preventDefault();
    open(JSON.parse(data.textContent), Number(t.dataset.view) || 0, t);
  });

  // ---- 2. Click-to-play embeds ----
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-embed]');
    if (!b) return;
    const f = el('iframe', { src: b.dataset.embed, title: b.dataset.title, loading: 'lazy', allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write', allowfullscreen: '', referrerpolicy: 'strict-origin-when-cross-origin', class: `tz-embed-frame tz-embed-${b.dataset.kind}` });
    const box = b.closest('.tz-embed');
    box.classList.add('playing');
    b.replaceWith(f);
    f.focus();
  });

  // ---- 3. Podcast audio ----
  let bar, audio, label, current;
  function player() {
    if (bar) return;
    audio = el('audio', { controls: '', preload: 'none' });
    label = el('p', { class: 'tz-player-title' });
    const close = btn('close', 'Close the player', 'tz-player-close');
    bar = el('section', { class: 'tz-player', 'aria-label': 'Audio player' }, [el('div', { class: 'tz-player-text' }, [label]), audio, close]);
    close.onclick = () => { audio.pause(); audio.removeAttribute('src'); audio.load(); bar.hidden = true; document.documentElement.classList.remove('tz-player-open'); mark(null); current?.focus(); };
    audio.addEventListener('play', () => mark(current)); audio.addEventListener('pause', () => mark(null));
    document.body.append(bar);
  }
  const mark = (b) => document.querySelectorAll('button[data-audio]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-audio]');
    if (!b) return;
    player();
    if (current === b && audio.getAttribute('src')) { audio.paused ? audio.play() : audio.pause(); return; }
    current = b;
    audio.src = b.dataset.audio;
    label.replaceChildren(el('span', { class: 'tz-player-show', text: b.dataset.show ?? '' }), el('span', { text: b.dataset.title ?? '' }), el('span', { class: 'tz-player-note', text: b.dataset.note ?? 'Plays from the podcast’s own feed.' }));
    bar.hidden = false; document.documentElement.classList.add('tz-player-open');
    audio.play().catch(() => {});
  });
})();

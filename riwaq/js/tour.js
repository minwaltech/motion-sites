// The tour: a full-screen stage with five resting views. A gesture plays a pre-rendered clip between two of them.
// It never rests on a half-played frame: playback is time based and always ends on a view, even if the tab sleeps.
(() => {
  const { D, $, $$ } = R, T = D.tour, stage = $('#stage'), cv = $('canvas', stage), g = cv.getContext('2d');
  const params = new URLSearchParams(location.search), conn = !/^(localhost|127\.)/.test(location.hostname) && navigator.connection || {};   // a local preview is never slow
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  // Pick frames by the pixels the picture really covers (it is cropped to fill), not by window size: a scaled laptop screen is short in CSS pixels but still needs full-size frames.
  const slow = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''), lean = slow || conn.effectiveType === '3g' || matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 600;
  const need = Math.max(innerWidth, innerHeight * 16 / 9) * Math.min(devicePixelRatio || 1, 2);
  const width = slow ? 800 : lean || need <= 1360 ? 1280 : 1920;
  const base = (params.get('film') === 'test' ? 'film-test/' : 'film/') + width + '/';
  const ROOMS = ['kitchen', 'majlis', 'bed'], VIEWS = ['exterior', 'living', ...ROOMS];
  // Horizontal centre of interest of each view (0–1 of the picture), used when a narrow screen crops it.
  const FOCUS = { exterior: .56, living: .53, kitchen: .62, majlis: .47, bed: .56 };
  const POSTER = { exterior: 'hero', living: 'living', kitchen: 'kitchen', majlis: 'majlis', bed: 'bed' };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), now = () => performance.now();

  /* ---------- loading: blobs are kept, bitmaps are decoded in a small moving window ---------- */
  const clips = {};
  for (const c in T.clips) clips[c] = { n: T.clips[c], blobs: [], got: 0, missing: false, asked: false };
  const jobs = [], MAXNET = lean ? 3 : 6; let net = 0;
  function order(n) {
    const o = [0, n - 1], seen = new Set(o);
    for (const s of [8, 4, 2, 1]) for (let i = 0; i < n; i += s) if (!seen.has(i)) { seen.add(i); o.push(i); }
    return o;
  }
  function load(c, urgent) {
    const k = clips[c];
    if (k.missing) return;
    if (!k.asked) { k.asked = true; const list = order(k.n).map(i => ({ c, i })); urgent ? jobs.unshift(...list) : jobs.push(...list); }
    else if (urgent) { const mine = jobs.filter(j => j.c === c), rest = jobs.filter(j => j.c !== c); jobs.splice(0, jobs.length, ...mine, ...rest); }
    pump();
  }
  function pump() {
    while (net < MAXNET && jobs.length) {
      // a clip's first frame is a probe: nothing else of that clip is requested until it answers
      const at = jobs.findIndex(j => clips[j.c].missing || j.i === 0 || clips[j.c].got);
      if (at < 0) return;
      const j = jobs.splice(at, 1)[0], k = clips[j.c];
      if (k.missing) continue;
      net++;
      fetch(`${base}${j.c}/${String(j.i).padStart(3, '0')}.webp`, { priority: 'low' })
        .then(r => { if (!r.ok) throw r.status; return r.blob(); })
        .then(b => { k.blobs[j.i] = b; k.got++; })
        .catch(s => { if (typeof s !== 'number' && !j.again) jobs.push({ ...j, again: true }); else if (j.i === 0) { k.missing = true; jobs.splice(0, jobs.length, ...jobs.filter(x => x.c !== j.c)); } })
        .finally(() => { net--; if (!jobs.some(x => x.c === j.c)) clipDone(j.c); if (j.i === 0) warm(); pump(); });
    }
  }
  let next = false;
  function clipDone(c) {
    if (c !== 'enter' || next) return;
    next = true; ROOMS.forEach(poster);
    if (!conn.saveData && !/2g/.test(conn.effectiveType || '')) ROOMS.forEach(r => load(r));
  }
  const posters = {};
  function poster(v) {
    if (posters[v]) return;
    const im = posters[v] = new Image();
    im.src = `img/poster-${POSTER[v]}.webp`;
    im.decode().then(() => { im.ok = true; if (!seg && state === v) rest(); }, () => {});
  }

  const cache = new Map(); let decoding = 0;                 // "clip:i" -> bitmap | null while decoding
  const nearestBlob = (k, i) => { for (let d = 0; d < k.n; d++) { if (k.blobs[i - d]) return i - d; if (k.blobs[i + d]) return i + d; } return -1; };
  const toBitmap = window.createImageBitmap ? b => createImageBitmap(b) : b => { const im = new Image(), u = URL.createObjectURL(b); im.src = u; return im.decode().then(() => im).finally(() => URL.revokeObjectURL(u)); };
  let keep = new Set();
  function want(list) {                                      // list of [clip, i]; everything else is released
    const keys = [];
    for (const [c, i] of list) { const j = nearestBlob(clips[c], i); if (j >= 0) keys.push([c, j, c + ':' + j]); }
    keep = new Set(keys.map(k => k[2])); if (shown) keep.add(shown);
    for (const [key, b] of cache) if (b && !keep.has(key)) { b.close?.(); cache.delete(key); }
    for (const [c, j, key] of keys) {
      if (cache.has(key) || decoding >= 6) continue;
      cache.set(key, null); decoding++;
      toBitmap(clips[c].blobs[j]).then(b => { if (keep.has(key)) cache.set(key, b); else { b.close?.(); cache.delete(key); } }, () => cache.delete(key))
        .finally(() => { decoding--; if (!seg && decoding < 3) warm(); });
    }
  }
  function warm() {                                          // decode the first frames of every clip that can start here
    if (seg || RM.matches) return;
    const l = [], first = c => { for (let k = 0; k < 6; k++) l.push([c, k]); }, last = c => { for (let k = 0; k < 6; k++) l.push([c, clips[c].n - 1 - k]); };
    if (state === 'exterior') first('enter'); else if (state === 'living') { last('enter'); ROOMS.forEach(first); } else last(state);
    want(l);
  }

  /* ---------- drawing ---------- */
  // On a portrait screen the interior picture fills only the part above the panel, which also shows more of the room.
  let W = 0, H = 0, inner = 0, focus = FOCUS.exterior, shown = '';
  const boxH = v => v === 'exterior' ? H : inner;
  function place(iw, ih, f, bh) { const s = Math.max(W / iw, bh / ih), w = iw * s, h = ih * s; return { w, h, x: clamp(W / 2 - f * w, W - w, 0), y: (bh - h) / 2 }; }
  function paint(im, f, bh, a = 1) {
    const p = place(im.naturalWidth || im.width, im.naturalHeight || im.height, f, bh), k = cv.width / W;
    g.imageSmoothingQuality = 'high'; g.globalAlpha = a; g.drawImage(im, p.x * k, p.y * k, p.w * k, p.h * k);
    if (bh < H) { g.fillStyle = '#1D1722'; g.fillRect(0, bh * k, cv.width, cv.height); }
    g.globalAlpha = 1; cv.style.visibility = 'visible';
  }
  function size() {
    W = stage.clientWidth; H = stage.clientHeight; inner = W < H ? H - $('.panel').offsetHeight + 70 : H;
    const d = Math.min(devicePixelRatio || 1, 2, 2560 / W);
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    const p = place(16, 9, FOCUS.exterior, H);
    stage.style.setProperty('--fx', (W - p.w ? p.x / (W - p.w) * 100 : 50) + '%');
    if (!seg) rest();
    spots();
  }
  function spots() {                                         // only measurable once they are shown, so settleAt() calls this too
    const l = place(16, 9, FOCUS.living, inner);                    // room buttons follow the same crop as the picture
    $$('.spot').forEach(b => {
      const x = clamp(l.x + b.dataset.x * l.w - b.offsetWidth / 2, 20, W - b.offsetWidth - 20), y = Math.max(l.y + b.dataset.y * l.h, 92);
      b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    });
  }
  function rest() {
    const im = posters[state]; focus = FOCUS[state];
    if (im && im.ok) paint(im, focus, boxH(state));
    else if (state !== 'exterior') { poster(state); const k = restFrame(state); if (k) paint(k, focus, boxH(state)); }
    else cv.style.visibility = 'hidden';                     // the <img> underneath is the same picture
  }
  const restFrame = v => { const [c, i] = v === 'living' ? ['enter', clips.enter.n - 1] : [v, clips[v].n - 1]; return cache.get(c + ':' + i); };

  /* ---------- playing ---------- */
  let state = 'exterior', target = 'exterior', queue = [], seg = null, raf = 0, dog = 0, hadFocus = false;
  function path(a, b) {
    const s = [];
    if (a === 'exterior') s.push(['enter', 1, 'living']); else if (a !== 'living') s.push([a, -1, 'living']);
    if (b === 'exterior') s.push(['enter', -1, 'exterior']); else if (b !== 'living') s.push([b, 1, b]);
    return s;
  }
  function go(v) {
    if (seg || glide || v === state || !VIEWS.includes(v)) return false;
    target = v; poster(v);
    const p = path(state, v).map(([c, dir, to]) => ({ c, dir, to, dur: clips[c].n / T.fps * 1000 }));
    p.forEach(s => load(s.c, true));
    // Too little of a clip to show movement, or reduced motion: one cross-fade straight to the destination.
    queue = RM.matches || p.some(s => clips[s.c].got < clips[s.c].n * .4) ? [{ fade: true, to: v, dur: RM.matches ? 350 : 650 }] : p;
    hadFocus = stage.contains(document.activeElement);
    stage.dataset.busy = ''; access(); start(queue.shift());
    clearTimeout(dog); dog = setTimeout(finish, [seg, ...queue].reduce((t, s) => t + s.dur + 500, 600));   // if frames stop coming, still arrive
    if (hadFocus) $('.skipclip').focus({ preventScroll: true });
    return true;
  }
  function start(s) {
    seg = s; s.t0 = null; s.wait = now(); s.f0 = focus;
    if (s.fade) { s.snap = document.createElement('canvas'); s.snap.width = cv.width; s.snap.height = cv.height; if (cv.style.visibility === 'visible') s.snap.getContext('2d').drawImage(cv, 0, 0); else if (posterEl.complete && posterEl.naturalWidth) { paint(posterEl, focus, H); s.snap.getContext('2d').drawImage(cv, 0, 0); } }
    cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  }
  const at = (s, f) => s.dir > 0 ? f : clips[s.c].n - 1 - f;
  function ahead(s, f) {                                     // the decode window runs on into the next clip
    const l = [], n = width > 1280 ? 12 : 18;
    for (let k = 0; k < n; k++) { if (f + k < clips[s.c].n) l.push([s.c, at(s, f + k)]); else if (queue[0]?.c) l.push([queue[0].c, at(queue[0], f + k - clips[s.c].n)]); }
    return l;
  }
  function bestFrame(c, i) { let b = null, bd = 1e9; for (const [key, bm] of cache) { if (!bm) continue; const [kc, ki] = key.split(':'); if (kc === c && Math.abs(ki - i) < bd) { bd = Math.abs(ki - i); b = key; } } return b; }
  function tick(t) {
    if (!seg) return;
    const s = seg;
    if (s.fade) {
      const im = posters[s.to];
      if (s.t0 === null && (im.ok || t - s.wait > 1500)) s.t0 = t;
      const p = s.t0 === null ? 0 : clamp((t - s.t0) / s.dur);
      if (im.ok) { g.drawImage(s.snap, 0, 0, cv.width, cv.height); paint(im, FOCUS[s.to], boxH(s.to), p); }
      if (p >= 1) return arrive();
    } else {
      const f = s.t0 === null ? 0 : Math.min(clips[s.c].n - 1, Math.floor((t - s.t0) * T.fps / 1000));
      want(ahead(s, f));
      const i = at(s, f), key = bestFrame(s.c, i);
      if (s.t0 === null && (key || t - s.wait > 450)) s.t0 = t;
      if (key) { const q = f / (clips[s.c].n - 1), h0 = boxH(s.c === 'enter' && s.dir > 0 ? 'exterior' : 'living'); focus = s.f0 + (FOCUS[s.to] - s.f0) * q; shown = key; paint(cache.get(key), focus, h0 + (boxH(s.to) - h0) * q); }
      if (s.t0 !== null && t - s.t0 >= s.dur) return arrive();
    }
    raf = requestAnimationFrame(tick);
  }
  function arrive() { if (queue.length) { focus = FOCUS[seg.to]; start(queue.shift()); } else finish(); }
  function finish() {                                        // end of the last clip, "skip", hidden tab and watchdog all land here
    if (!seg) return;
    clearTimeout(dog); cancelAnimationFrame(raf);
    seg = null; queue = []; settleAt(target);
  }
  function settleAt(v) {
    state = target = v; ended = now(); shown = ''; delete stage.dataset.busy; stage.dataset.state = v; rest(); label(); spots(); access(); warm();
    if (hadFocus) { hadFocus = false; /* the panel is still fading in, and a hidden button cannot take focus */ setTimeout(() => (v === 'exterior' ? $('#enter') : $(`.rooms [data-go=${v}]`)).focus({ preventScroll: true }), 120); }
  }
  const fill = r => { $('#rname').textContent = r.name; $('#rsize').textContent = r.size; $('#rtext').textContent = r.text; };
  function label() {
    if (state === 'exterior') { $('#say').textContent = 'واجهة البيت'; return; }
    const r = T.rooms[state]; fill(r); $('#say').textContent = `${r.name}، ${r.size}`;
    $$('.rooms button').forEach(b => b.setAttribute('aria-current', b.dataset.go === state));
  }
  function access() { const b = 'busy' in stage.dataset; $('.hero').inert = b || state !== 'exterior'; $('.inside').inert = b || state === 'exterior'; }

  /* ---------- moving between the stage and the page ---------- */
  let glide = 0, gdog = 0, ended = -1e4, lastRest = 0;
  const edge = () => stage.offsetHeight, head = $('.head');
  function glideTo(y) {
    const from = scrollY, d = y - from, t0 = now(), dur = RM.matches ? 0 : 850;
    if (Math.abs(d) < 2) return;
    R.halt?.();                                              // smooth scrolling lets go before the stage moves the page
    const end = () => { cancelAnimationFrame(glide); clearTimeout(gdog); glide = 0; scrollTo(0, y); lastRest = y; ended = now(); };
    const step = t => { const x = dur ? clamp((t - t0) / dur) : 1; if (x >= 1) return end(); scrollTo(0, from + d * (x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)); glide = requestAnimationFrame(step); };
    glide = requestAnimationFrame(step); gdog = setTimeout(end, dur + 300);
  }
  function nudge(dir) {
    if (seg || glide) return;
    const y = scrollY;
    if (y > 2) return glideTo(dir > 0 ? edge() : 0);
    if (dir > 0) state === 'exterior' ? go('living') : glideTo(edge());
    else if (state === 'living') go('exterior'); else if (state !== 'exterior') go('living');
  }
  let acc = 0, lastWheel = 0;
  addEventListener('wheel', e => {
    if (e.ctrlKey || R.locked()) return;
    const t = now(), gap = t - lastWheel, y = scrollY, h = edge(), dy = e.deltaMode ? e.deltaY * 40 : e.deltaY; lastWheel = t;
    if (!dy) return;
    if (seg || glide || (gap < 140 && t - ended < 900)) { acc = 0; if (y <= h + 2 || glide) e.preventDefault(); return; }   // locked, or the tail of the last gesture
    if (y > h + 2) { if (!R.lenis && dy < 0 && y + dy < h) { e.preventDefault(); scrollTo(0, h); } return; }
    if (y >= h - 2 && dy > 0) return;
    e.preventDefault();
    if (gap > 300) acc = 0;
    acc += dy; if (Math.abs(acc) > 24) { nudge(Math.sign(acc)); acc = 0; }
  }, { passive: false });
  let touch = null;
  stage.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  stage.addEventListener('touchmove', e => { if (touch && e.cancelable) e.preventDefault(); }, { passive: false });
  stage.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = touch[0] - e.changedTouches[0].clientX, dy = touch[1] - e.changedTouches[0].clientY; touch = null;
    if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) nudge(Math.sign(dy));
  }, { passive: true });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || R.locked() || e.target.closest?.('input, select, textarea')) return;
    const y = scrollY, h = edge(), k = e.key, onControl = e.target.closest?.('a, button');
    if (k === 'Escape' && y < h - 2) { if (seg) finish(); else if (ROOMS.includes(state)) go('living'); return; }
    const dir = k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey && !onControl) ? 1 : k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey && !onControl) ? -1 : 0;
    if (!dir || y > h + 2 || (y >= h - 2 && dir > 0)) return;
    e.preventDefault(); if (!e.repeat) nudge(dir);
  });
  // Scrollbar drags, anchors and Tab stay native; once they settle, the page rests on the stage or on the content, never between.
  let idle = 0;
  const onScroll = () => {
    const h = edge(); head.classList.toggle('on-stage', scrollY < h - head.offsetHeight);
    if (glide) return;
    clearTimeout(idle); idle = setTimeout(() => {
      const y = scrollY, h = edge();
      if (y >= h * .88 && state === 'exterior' && !seg) settleAt('living');   // someone already on the page returns to the living room
      if (y > 1 && y < h - 1) glideTo(lastRest < h / 2 ? (y > h * .12 ? h : 0) : (y < h * .88 ? 0 : h)); else lastRest = y;
    }, 180);
  };
  addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });
  addEventListener('resize', () => {                          // a phone's address bar also fires this: ignore it unless the stage itself changed
    if (stage.clientWidth === W && stage.clientHeight === H) return;
    const atEdge = Math.abs(scrollY - H) < 3; size(); if (atEdge && !glide) scrollTo(0, edge());
  });

  /* ---------- controls ---------- */
  $('#enter').addEventListener('click', () => go('living'));
  $('#on').addEventListener('click', () => { glideTo(edge()); setTimeout(() => $('#main').focus({ preventScroll: true }), 900); });
  stage.addEventListener('focusin', () => { if (scrollY > 2 && !glide) scrollY > edge() ? (R.halt?.(), scrollTo(0, 0)) : glideTo(0); });   // the page covers the stage: a focused control must be visible
  $('.skipclip').addEventListener('click', finish);
  $$('[data-go]').forEach(b => {
    b.addEventListener('click', () => go(b.dataset.go));
    if (ROOMS.includes(b.dataset.go)) ['pointerenter', 'focus'].forEach(ev => b.addEventListener(ev, () => load(b.dataset.go, true)));
  });

  const posterEl = $('.poster', stage);
  const room = params.get('room');
  stage.dataset.state = state; fill(T.rooms.living); size(); access();
  if (T.rooms[room]) settleAt(room);                         // property page links straight to a room
  onScroll(); setTimeout(() => stage.dataset.ready = '', 80);
  const film = () => load('enter'), boot = () => { poster('living'); document.readyState === 'complete' ? film() : (addEventListener('load', film, { once: true }), setTimeout(film, 6000)); };
  posterEl.complete ? boot() : ['load', 'error'].forEach(ev => posterEl.addEventListener(ev, boot, { once: true }));
  document.fonts?.ready.then(size);

  window.RiwaqTour = { edge, go, finish, tick, nudge, get state() { return state; }, get busy() { return !!seg; }, get seg() { return seg; }, get gliding() { return !!glide; }, clips, cache, base };
})();

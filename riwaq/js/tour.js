// The tour: a full-screen stage with five resting views. A gesture plays a pre-rendered clip between two of them.
// It never rests on a half-played frame: playback is time based and always ends on a view, even if the tab sleeps.
(() => {
  const { D, $, $$ } = R, T = D.tour, stage = $('#stage'), cv = $('canvas', stage), g = cv.getContext('2d');
  const params = new URLSearchParams(location.search), conn = !/^(localhost|127\.)/.test(location.hostname) && navigator.connection || {};   // a local preview is never slow
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  // Pick frames by the pixels the picture really covers (it is cropped to fill), not by window size: a scaled laptop screen is short in CSS pixels but still needs full-size frames.
  const slow = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''), lean = slow || conn.effectiveType === '3g' || matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 600;
  const need = Math.max(innerWidth, innerHeight * 16 / 9) * Math.min(devicePixelRatio || 1, 2);
  const av1 = !!document.createElement('video').canPlayType('video/mp4; codecs="av01.0.08M.10"');
  const base = 'film/' + (!av1 ? 'h264' : lean || need <= 1360 ? '1280' : '1600') + '/';
  const ROOMS = ['kitchen', 'majlis', 'bed'], VIEWS = ['exterior', 'living', ...ROOMS];
  // Horizontal centre of interest of each view (0–1 of the picture), used when a narrow screen crops it.
  const FOCUS = { exterior: .56, living: .53, kitchen: .62, majlis: .47, bed: .56 };
  const POSTER = { exterior: 'hero', living: 'living', kitchen: 'kitchen', majlis: 'majlis', bed: 'bed' };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), now = () => performance.now();

  /* ---------- loading: every clip is one small video, fetched whole so that playing never waits for the network ---------- */
  const clips = {};                                          // "kitchen" goes there, "kitchen-back" returns
  for (const c in T.clips) for (const k of [c, c + '-back']) clips[k] = { n: T.clips[c], url: '', el: null, ready: false, missing: false, asked: false };
  const jobs = []; let net = 0;
  function load(k, urgent) {
    const v = clips[k];
    if (v.ready || v.missing) return;
    if (!v.asked) { v.asked = true; urgent ? jobs.unshift(k) : jobs.push(k); }
    else if (urgent && jobs.includes(k)) jobs.unshift(...jobs.splice(jobs.indexOf(k), 1));
    pump();
  }
  function pump() {
    while (net < 2 && jobs.length) {
      const k = jobs.shift(), v = clips[k]; net++;
      fetch(`${base}${k}.mp4`, { priority: 'low' })
        .then(r => { if (!r.ok) throw r.status; return r.blob(); })
        .then(b => { v.url = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); v.ready = true; })
        .catch(e => { if (typeof e === 'number' || v.again) v.missing = true; else { v.again = true; jobs.push(k); } })
        .finally(() => { net--; if (k === 'enter') others(); warm(); pump(); });
    }
  }
  let next = false;
  function others() {                                        // the rooms, then the ways back; a light connection gets each way back when its room is entered
    if (next) return;
    next = true; ROOMS.forEach(poster);
    if (slow) return;
    ROOMS.forEach(r => load(r));
    if (!lean) ['enter', ...ROOMS].forEach(r => load(r + '-back'));
  }
  const posters = {};
  function poster(v) {
    if (posters[v]) return;
    const im = posters[v] = new Image();
    im.src = `img/poster-${POSTER[v]}.webp`;
    im.decode().then(() => { im.ok = true; if (!seg && state === v) rest(); }, () => {});
  }

  function player(k) {
    const v = clips[k];
    if (!v.el && v.ready) { const e = v.el = document.createElement('video'); e.muted = e.playsInline = true; e.setAttribute('muted', ''); e.setAttribute('playsinline', ''); e.preload = 'auto'; e.src = v.url; e.load(); }
    return v.el;
  }
  function only(keys) { for (const k in clips) if (clips[k].el && !keys.includes(k)) { const e = clips[k].el; clips[k].el = null; e.pause(); e.removeAttribute('src'); e.load(); } keys.forEach(player); }   // phones allow few decoders at once
  function warm() { if (!seg && !RM.matches) only(state === 'exterior' ? ['enter'] : state === 'living' ? ['enter-back', ...ROOMS] : [state + '-back']); }   // the first picture of every clip that can start here is decoded and waiting

  /* ---------- drawing ---------- */
  // On a portrait screen the interior picture fills only the part above the panel, which also shows more of the room.
  let W = 0, H = 0, inner = 0, focus = FOCUS.exterior, melt = 0;
  const boxH = v => v === 'exterior' ? H : inner;
  function place(iw, ih, f, bh) { const s = Math.max(W / iw, bh / ih), w = iw * s, h = ih * s; return { w, h, x: clamp(W / 2 - f * w, W - w, 0), y: (bh - h) / 2 }; }
  function paint(im, f, bh, a = 1) {
    const p = place(im.videoWidth || im.naturalWidth || im.width, im.videoHeight || im.naturalHeight || im.height, f, bh), k = cv.width / W;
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
    const im = posters[state]; focus = FOCUS[state]; cancelAnimationFrame(melt);
    if (im && im.ok) paint(im, focus, boxH(state));
    else if (state !== 'exterior') poster(state);            // the clip's last picture stays until the still arrives
    else cv.style.visibility = 'hidden';                     // the <img> underneath is the same picture
  }
  function restSoftly() {                                    // the still is a touch sharper than the video: let it melt in
    const im = posters[state], t0 = now();
    if (!im?.ok || RM.matches) return rest();
    focus = FOCUS[state]; cancelAnimationFrame(melt);
    const step = t => { const p = clamp((t - t0) / 320); if (seg) return; if (p >= 1) return rest(); paint(im, focus, boxH(state), .22); melt = requestAnimationFrame(step); };
    melt = requestAnimationFrame(step);
  }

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
    const p = path(state, v).map(([c, dir, to]) => ({ c, k: dir > 0 ? c : c + '-back', dir, to, dur: T.clips[c] / T.fps * 1000 }));
    p.forEach(s => load(s.k, true));
    // A clip that has not arrived yet, or reduced motion: one cross-fade straight to the destination.
    queue = RM.matches || p.some(s => !clips[s.k].ready) ? [{ fade: true, to: v, dur: RM.matches ? 350 : 650 }] : p;
    hadFocus = stage.contains(document.activeElement);
    stage.dataset.busy = ''; access(); start(queue.shift());
    clearTimeout(dog); dog = setTimeout(finish, [seg, ...queue].reduce((t, s) => t + s.dur + 1200, 800));   // if the video stalls, still arrive
    if (hadFocus) $('.skipclip').focus({ preventScroll: true });
    return true;
  }
  function start(s) {
    seg = s; s.t0 = null; s.wait = now(); s.f0 = focus; cancelAnimationFrame(melt);
    if (s.k) { only([s.k, queue[0]?.k].filter(Boolean)); s.el = player(s.k); if (s.el.currentTime) s.el.currentTime = 0; s.el.play().catch(() => { if (seg === s) { s.el.pause(); queue = []; start({ fade: true, to: target, dur: 650 }); } }); }
    if (s.fade) { s.snap = document.createElement('canvas'); s.snap.width = cv.width; s.snap.height = cv.height; if (cv.style.visibility === 'visible') s.snap.getContext('2d').drawImage(cv, 0, 0); else if (posterEl.complete && posterEl.naturalWidth) { paint(posterEl, focus, H); s.snap.getContext('2d').drawImage(cv, 0, 0); } }
    cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  }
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
      const e = s.el;
      if (e.readyState > 1 && !e.seeking) {
        const q = clamp(e.currentTime / e.duration || 0), h0 = boxH(s.c === 'enter' && s.dir > 0 ? 'exterior' : 'living');
        focus = s.f0 + (FOCUS[s.to] - s.f0) * q; paint(e, focus, h0 + (boxH(s.to) - h0) * q);
        if (e.ended) return arrive();
      }
    }
    raf = requestAnimationFrame(tick);
  }
  function arrive() { if (queue.length) { focus = FOCUS[seg.to]; start(queue.shift()); } else finish(); }
  function finish() {                                        // end of the last clip, "skip", hidden tab and watchdog all land here
    if (!seg) return;
    clearTimeout(dog); cancelAnimationFrame(raf); seg.el?.pause();
    const played = seg.el?.ended; seg = null; queue = []; settleAt(target, played);
  }
  function settleAt(v, soft) {
    state = target = v; ended = now(); delete stage.dataset.busy; stage.dataset.state = v; soft ? restSoftly() : rest(); label(); spots(); access(); warm();
    if (next && !slow && v !== 'exterior') load((v === 'living' ? 'enter' : v) + '-back', v !== 'living');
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
  const film = () => state === 'exterior' ? load('enter') : others(), boot = () => { poster('living'); document.readyState === 'complete' ? film() : (addEventListener('load', film, { once: true }), setTimeout(film, 6000)); };
  posterEl.complete ? boot() : ['load', 'error'].forEach(ev => posterEl.addEventListener(ev, boot, { once: true }));
  document.fonts?.ready.then(size);

  window.RiwaqTour = { edge, go, finish, tick, nudge, get state() { return state; }, get busy() { return !!seg; }, get seg() { return seg; }, get gliding() { return !!glide; }, clips, base };
})();

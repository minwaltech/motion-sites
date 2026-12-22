// All scroll-driven movement. Without this file, or with reduced motion, every page is a plain readable page.
(() => {
  const { $, $$, D } = R, root = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: 'power4.out', duration: 1.1 }); ScrollTrigger.config({ ignoreMobileResize: true });
  root.classList.add('motion');
  const S = root.dir === 'rtl' ? 1 : -1, T = window.RiwaqTour, fine = matchMedia('(hover: hover) and (pointer: fine)').matches, wide = innerWidth >= 900;
  const clamp = gsap.utils.clamp(0, 1), main = $('main'), head = $('.head'), edge = () => T ? T.edge() : 0, vh = () => innerHeight;
  const topOf = e => { let y = 0; for (; e; e = e.offsetParent) y += e.offsetTop; return y; };

  /* ---------- smooth wheel ---------- */
  const lenis = R.lenis = new Lenis({ lerp: .095, wheelMultiplier: 1, smoothWheel: true, syncTouch: false,
    virtualScroll: ({ deltaY, event }) => {
      if (event.ctrlKey || R.locked()) return false;
      if (!T || !event.type.includes('wheel')) return true;
      const h = edge(), y = scrollY;
      if (y < h - 2 || T.gliding || T.busy || (y <= h + 2 && deltaY < 0)) return false;                 // the tour owns the stage
      if (deltaY < 0 && lenis.targetScroll + deltaY < h) { event.preventDefault(); lenis.scrollTo(h, { lerp: .1 }); return false; }   // coming back up, stop at its door
      return true; } });
  R.halt = () => { lenis.stop(); lenis.start(); };
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  const glide = (y, d = 1.15) => lenis.scrollTo(y, { duration: d, easing: x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, lock: false });

  /* ---------- pinned scenes come to rest only on finished states ---------- */
  const scenes = []; let idle = 0, held = false, dir = 1, lastY = scrollY;
  const scene = (el, stops) => scenes.push({ el, stops });                                            // stops: () => [scroll positions]
  function settle() {
    if (held || R.locked() || T?.gliding || T?.busy) return;
    const y = scrollY;
    for (const s of scenes) {
      const st = s.stops(); if (!st.length || y <= st[0] + 2 || y >= st.at(-1) - 2) continue;
      let i = 0; while (i < st.length - 1 && st[i + 1] < y) i++;
      const a = st[i], b = st[i + 1], q = (y - a) / (b - a); if (Math.min(y - a, b - y) < 3) return;
      return glide(dir > 0 ? (q > .14 ? b : a) : (q < .86 ? a : b), Math.min(1.5, .7 + Math.abs(b - a) / vh() * .5));
    }
  }
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - lastY) > .5) dir = y > lastY ? 1 : -1;
    if (y > edge() + 200) { if (Math.abs(y - lastY) > 2) head.classList.toggle('up', dir > 0); } else head.classList.remove('up');
    lastY = y; clearTimeout(idle); idle = setTimeout(settle, 170); }, { passive: true });
  for (const [on, off] of [['touchstart', 'touchend'], ['pointerdown', 'pointerup']]) { addEventListener(on, () => held = true, { passive: true }); addEventListener(off, () => { held = false; clearTimeout(idle); idle = setTimeout(settle, 220); }, { passive: true }); }
  addEventListener('touchcancel', () => held = false, { passive: true }); addEventListener('pointercancel', () => held = false, { passive: true });

  /* ---------- small things ---------- */
  $$('.btn').forEach(b => { if (b.children.length || b.matches('#back, #copy, [data-close], .skipclip')) return; const t = b.textContent; b.innerHTML = `<span class="rl" data-t="${R.esc(t)}"><span>${R.esc(t)}</span></span>`; });
  if (fine) $$('.btn.go').forEach(b => { const x = gsap.quickTo(b, 'x', { duration: .7 }), y = gsap.quickTo(b, 'y', { duration: .7 });
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .22); y((e.clientY - r.top - r.height / 2) * .3); }); b.addEventListener('pointerleave', () => { x(0); y(0); }); });
  R.roll = (el, s) => {                                                                                 // digits turn like a counter
    if (el.dataset.v === s) return; const old = $$('.dg', el); el.dataset.v = s; el.setAttribute('aria-label', s);
    if (old.length !== s.replace(/\D/g, '').length) { el.innerHTML = `<span class="roll" aria-hidden="true">${[...s].map(c => /\d/.test(c) ? `<span class="dg"><i>0\n1\n2\n3\n4\n5\n6\n7\n8\n9</i></span>` : `<span>${c}</span>`).join('')}</span>`; el.offsetHeight; }
    const d = s.replace(/\D/g, ''); requestAnimationFrame(() => $$('.dg i', el).forEach((i, k) => { i.style.transitionDelay = k * .05 + 's'; i.style.transform = `translateY(${-d[k] * 1.4}em)`; }));
  };
  if (fine) {
    const c = document.createElement('div'); c.className = 'cur'; c.setAttribute('aria-hidden', true); c.innerHTML = '<b></b>'; document.body.append(c);
    const x = gsap.quickTo(c, 'x', { duration: .45, ease: 'power3' }), y = gsap.quickTo(c, 'y', { duration: .45, ease: 'power3' });
    let mx = -1, my = -1; const word = t => { const s = !t || t.closest('.heart, .btn, .link') ? '' : t.closest('.reel.pinned .reel-track') ? 'اسحب' : t.closest('.card, .gal button') ? 'شاهد' : ''; c.classList.toggle('on', !!s); if (s) c.firstChild.textContent = s; };
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; x(mx); y(my); word(e.target.closest ? e.target : null); }, { passive: true });
    let due = 0; addEventListener('scroll', () => { if (mx >= 0 && !due) due = setTimeout(() => { due = 0; word(document.elementFromPoint(mx, my)); }, 90); }, { passive: true });   // the page moved under a still pointer
    document.addEventListener('pointerleave', () => c.classList.remove('on'));
  }

  /* ---------- text and pictures arriving ---------- */
  const enter = (el, fn, start = 'top 88%') => ScrollTrigger.create({ trigger: el, start, once: true, onEnter: fn });
  function lines() {
    $$('[data-lines]').forEach(el => SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true, aria: 'none', onSplit: s => {
      if (el.dataset.done) return;
      return gsap.from(s.lines, { yPercent: 125, rotate: 2.2, transformOrigin: S > 0 ? '100% 0' : '0 0', duration: 1.35, stagger: .11, scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onComplete: () => el.dataset.done = 1 }); } }));
    $$('.lead, .prose p, .big, .feats, .area > p, .does li, .two li').forEach(e => { if (!e.closest('.stage, .screen, .page-head')) gsap.from(e, { opacity: 0, y: 34, duration: 1.2, scrollTrigger: { trigger: e, start: 'top 92%', once: true } }); });
    gsap.from('.page-head .lead, .page-head .jump', { opacity: 0, y: 30, delay: .35 });
  }
  const unveil = e => { const im = $('img', e); gsap.set(e, { clipPath: 'inset(100% 0% 0% 0% round 28px)' }); enter(e.parentElement, () => { gsap.to(e, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.5, ease: 'power4.inOut', clearProps: 'clipPath' }); if (im && !e.closest('.area')) gsap.from(im, { scale: 1.35, duration: 1.9, ease: 'power3.out', clearProps: 'scale' }); }, 'top 82%'); };
  $$('.area .pic, .gal .pic').forEach(unveil);
  $$('.area .pic img').forEach(i => gsap.fromTo(i, { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: i.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  if (wide) $$('.gal button').forEach((b, i) => gsap.fromTo(b, { y: i % 2 ? 90 : 30 }, { y: i % 2 ? -90 : -30, ease: 'none', scrollTrigger: { trigger: b, start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('.grid').forEach(g => { if (g.id !== 'grid') gsap.from($$('.card', g), { y: 120, opacity: 0, stagger: .12, duration: 1.4, scrollTrigger: { trigger: g, start: 'top 85%', once: true } }); });
  if ($('#grid')) gsap.from($$('#grid .card:not(.out)').slice(0, 4), { y: 110, opacity: 0, stagger: .1, duration: 1.3, delay: .25, clearProps: 'all' });

  /* ---------- day and night chapters ---------- */
  function tone() {
    const at = (y, q) => $$(q).some(e => { const b = e.getBoundingClientRect(); return b.top <= y && b.bottom > y; });
    const day = at(vh() * .55, '[data-tone=day]'); main.classList.toggle('day', day);
    const inFoot = $('.foot') && main.getBoundingClientRect().bottom < head.offsetHeight / 2;
    head.classList.toggle('day', day && !inFoot); head.classList.toggle('over', at(head.offsetHeight / 2, '[data-over]') || inFoot);
  }
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: tone, onRefresh: tone });

  /* ---------- home ---------- */
  if (T) {
    const stage = $('#stage'), wrap = $('.tourwrap');
    gsap.fromTo(stage, { yPercent: 0, scale: 1, borderRadius: 0 }, { yPercent: 38, scale: .86, borderRadius: 48, ease: 'none', immediateRender: false, scrollTrigger: { trigger: wrap, start: 'top top', end: 'bottom top', scrub: true, onLeaveBack: () => gsap.set(stage, { clearProps: 'transform,borderRadius' }) } });
    if (T.state === 'exterior') { gsap.from('.stage > .poster', { scale: 1.16, duration: 2.6, ease: 'power3.out', clearProps: 'transform' });
      const h = $('.hero h1'); SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'ln', aria: 'none', onSplit: s => gsap.from(s.lines, { yPercent: 120, duration: 1.7, delay: .25 }) });
      gsap.from('.hero p, .hero .btn', { y: 50, opacity: 0, duration: 1.3, stagger: .12, delay: .6, clearProps: 'all' }); }
    gsap.fromTo('.stage .inside', { autoAlpha: 1 }, { autoAlpha: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: wrap, start: 'top top', end: '30% top', scrub: true, onLeaveBack: () => gsap.set('.stage .inside', { clearProps: 'opacity,visibility' }) } });
  }

  const say = $('#say-s');
  if (say) {
    const sp = SplitText.create('#line', { type: 'words', aria: 'none' });
    gsap.fromTo(sp.words, { opacity: .13 }, { opacity: 1, stagger: .5, duration: 1, ease: 'none', scrollTrigger: { trigger: say, start: 'top 45%', end: 'bottom bottom-=12%', scrub: true } });
    scene(say, () => { const a = topOf(say); return [a - vh() * .0, a + say.offsetHeight - vh()]; });
  }

  const reel = $('#reel');
  if (reel && fine && wide) {
    reel.classList.add('pinned'); const track = $('.reel-track', reel), shots = $$('.shot', reel), bar = $('.reel-bar i', reel); let X = [], P = [], start = 0;
    const setX = gsap.quickSetter(track, 'x', 'px');
    const parts = shots.map(s => ({ s, im: gsap.quickSetter($('img', s), 'xPercent'), h: gsap.quickSetter($('h3', s), 'x', 'px') }));
    const measure = () => { gsap.set(track, { x: 0 }); X = shots.map(s => { const b = s.getBoundingClientRect(); return innerWidth / 2 - (b.left + b.width / 2); }); P = [0]; for (let i = 1; i < X.length; i++) P.push(P[i - 1] + Math.max(vh() * .85, Math.abs(X[i] - X[i - 1]) * .95)); reel.style.height = P.at(-1) + vh() + 'px'; };
    const render = () => { const y = scrollY - start; let i = 0; while (i < P.length - 2 && P[i + 1] < y) i++; const q = clamp((y - P[i]) / (P[i + 1] - P[i])), lead = Math.min(0, y), x = X[i] + (X[i + 1] - X[i]) * q + lead * .35 * S;
      setX(x); bar.style.transform = `scaleX(${clamp(y / P.at(-1))})`; parts.forEach((p, k) => { const off = gsap.utils.clamp(-1.2, 1.2, (x - X[k]) / innerWidth); p.im(off * -8); p.h(off * 190); }); };
    measure(); ScrollTrigger.addEventListener('refreshInit', measure);
    ScrollTrigger.create({ trigger: reel, start: 'top bottom', end: 'bottom top', onUpdate: render, onRefresh: () => { start = topOf(reel); render(); } });
    scene(reel, () => P.map(p => start + p));
    let dn = null, moved = 0;
    track.addEventListener('pointerdown', e => { if (e.button) return; dn = [e.clientX, scrollY]; moved = 0; });
    addEventListener('pointermove', e => { if (!dn) return; moved = e.clientX - dn[0]; if (Math.abs(moved) > 6) { track.classList.add('drag'); lenis.scrollTo(gsap.utils.clamp(start, start + P.at(-1), dn[1] + moved * 1.25 * S), { immediate: true }); } });
    addEventListener('pointerup', () => { dn = null; track.classList.remove('drag'); });
    track.addEventListener('click', e => { if (Math.abs(moved) > 6) { e.preventDefault(); e.stopPropagation(); } }, true); track.addEventListener('dragstart', e => e.preventDefault());
    shots.forEach((s, i) => s.addEventListener('focusin', () => { if (!s.matches(':hover')) { reel.scrollLeft = track.scrollLeft = 0; glide(start + P[i]); } }));
  }

  const flag = $('#flag');
  if (flag) {
    const clip = $('.flag-clip', flag), im = $('img', clip), nums = $$('[data-roll]', flag), vals = nums.map(n => n.textContent), rest = wide ? (S > 0 ? [19, 35, 19, 41] : [19, 39, 19, 37]) : [31, 12, 29, 12];
    nums.forEach((n, i) => { R.roll(n, vals[i].replace(/\d/g, '0')); });
    const st = { t: rest[0], r: rest[1], b: rest[2], l: rest[3], c: 40 }, draw = () => clip.style.clipPath = `inset(${st.t}% ${st.r}% ${st.b}% ${st.l}% round ${st.c}px)`; draw();
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: flag, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => { const on = s.progress > .74; if (on !== flag.on) { flag.on = on; nums.forEach((n, i) => R.roll(n, on ? vals[i] : vals[i].replace(/\d/g, '0'))); } } } })
      .to(st, { t: 0, r: 0, b: 0, l: 0, c: 0, duration: .66, ease: 'power2.inOut', onUpdate: draw }, 0).fromTo(im, { scale: 1.3 }, { scale: 1, duration: .8, ease: 'power1.out' }, 0)
      .to('.flag-word .a', { xPercent: 70 * S, duration: .6, ease: 'power2.in' }, 0).to('.flag-word .b', { xPercent: -70 * S, duration: .6, ease: 'power2.in' }, 0)
      .fromTo('.flag-shade', { opacity: 0 }, { opacity: 1, duration: .24 }, .6).fromTo('.flag-body > *', { y: 90, opacity: 0 }, { y: 0, opacity: 1, duration: .24, stagger: .05, ease: 'power3.out' }, .66);
    gsap.from('.flag-word .a', { x: wide ? 260 * S : 0, scrollTrigger: { trigger: flag, start: 'top 80%', end: 'top top', scrub: true }, ease: 'none' }); gsap.from('.flag-word .b', { x: wide ? -260 * S : 0, scrollTrigger: { trigger: flag, start: 'top 80%', end: 'top top', scrub: true }, ease: 'none' });
    scene(flag, () => { const a = topOf(flag); return [a, a + flag.offsetHeight - vh()]; });
  }

  const ars = $$('.ar');
  if (ars.length) {
    const on = a => ars.forEach(x => x.classList.toggle('on', x === a));
    if (fine && wide) {
      const list = $('.ars'), tr = document.createElement('div'); tr.className = 'trail'; tr.setAttribute('aria-hidden', true); const pics = ars.map(a => { const p = $('.pic', a)?.cloneNode(true); if (p) { $('img', p).loading = 'eager'; tr.append(p); } return p; }); document.body.append(tr);
      const w = () => tr.offsetWidth, h = () => tr.offsetHeight, x = gsap.quickTo(tr, 'x', { duration: .9, ease: 'power3' }), y = gsap.quickTo(tr, 'y', { duration: .9, ease: 'power3' }), rot = gsap.quickTo(tr, 'rotation', { duration: .9 }); let px = 0;
      list.addEventListener('pointermove', e => { x(gsap.utils.clamp(20, innerWidth - w() - 20, S > 0 ? e.clientX - w() - 60 : e.clientX + 60)); y(gsap.utils.clamp(20, innerHeight - h() - 20, e.clientY - h() / 2)); rot(gsap.utils.clamp(-9, 9, (e.clientX - px) * .5)); px = e.clientX; });
      let z = 1; ars.forEach((a, i) => ['pointerenter', 'focusin'].forEach(ev => a.addEventListener(ev, () => { on(a); tr.classList.toggle('on', !!pics[i] && ev === 'pointerenter'); pics.forEach(p => p?.classList.toggle('on', p === pics[i])); if (pics[i]) pics[i].style.zIndex = ++z; })));
      list.addEventListener('pointerleave', () => { tr.classList.remove('on'); }); addEventListener('scroll', () => { if (tr.classList.contains('on') && !list.matches(':hover')) tr.classList.remove('on'); }, { passive: true }); on(ars[0]);
    } else ars.forEach(a => ScrollTrigger.create({ trigger: a, start: 'top 58%', end: 'bottom 58%', onToggle: s => s.isActive && on(a) }));
    ars.forEach(a => gsap.from($('h3', a), { yPercent: 60, opacity: 0, duration: 1.3, scrollTrigger: { trigger: a, start: 'top 94%', once: true }, clearProps: 'all' }));
  }

  const deck = $$('.deck li');
  deck.forEach((li, i) => {
    if (i < deck.length - 1) gsap.to(li, { scale: .9 + i * .02, rotate: i % 2 ? 1.6 : -1.6, ease: 'none', scrollTrigger: { trigger: deck[i + 1], start: 'top bottom', end: () => `top ${vh() * .11 + (i + 1) * 14}px`, scrub: true } });
    gsap.fromTo($('.n', li), { yPercent: 34, rotate: -10 }, { yPercent: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: li, start: 'top bottom', end: 'top 15%', scrub: true } });
  });

  const sv = $$('.sv');
  if (sv.length) {
    const open = s => sv.forEach(x => { const o = x === s; x.classList.toggle('on', o); $('.sv-k', x).setAttribute('aria-expanded', o); });
    sv.forEach(s => { $('.sv-k', s).addEventListener('click', () => open(s)); if (fine) s.addEventListener('pointerenter', () => open(s)); });
    gsap.from(sv, { yPercent: 28, clipPath: 'inset(60% 0% 0% 0% round 28px)', duration: 1.5, stagger: .1, scrollTrigger: { trigger: '#svcs', start: 'top 80%', once: true }, clearProps: 'transform,clipPath' });
  }

  const close = $('#close');
  if (close) {
    const g = $('.giant', close), w = $('.giant-w', close);
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: close, start: 'top top', end: 'bottom bottom', scrub: true } })
      .fromTo('.close-pic img', { scale: 1.25 }, { scale: 1, duration: 1 }, 0).to(w, { scale: 9, duration: .62, ease: 'power3.in' }, 0).to(g, { opacity: 0, duration: .16 }, .5)
      .fromTo('.close-shade', { opacity: 0 }, { opacity: 1, duration: .24 }, .58).fromTo('.close-b > *', { y: 110, opacity: 0 }, { y: 0, opacity: 1, duration: .26, stagger: .06, ease: 'power3.out' }, .64);
    gsap.from(w, { yPercent: 40, ease: 'none', scrollTrigger: { trigger: close, start: 'top bottom', end: 'top top', scrub: true } });
    scene(close, () => { const a = topOf(close); return [a, a + close.offsetHeight - vh()]; });
  }

  /* ---------- property ---------- */
  const ph = $('.ph');
  if (ph) {
    const c = $('.ph-clip', ph), s = { v: 0 }, gut = () => parseFloat(getComputedStyle(root).getPropertyValue('--gut')) || innerWidth * .036;
    gsap.to(s, { v: 1, ease: 'none', scrollTrigger: { trigger: ph, start: 'top top', end: 'bottom bottom', scrub: true }, onUpdate: () => { const k = s.v; c.style.clipPath = `inset(${k * 11}svh ${k * innerWidth * .036}px ${k * 3}svh ${k * innerWidth * .036}px round ${k * 34}px)`; } });
    gsap.fromTo($('img', c), { scale: 1.14 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: ph, start: 'top top', end: 'bottom bottom', scrub: true } });
    gsap.from('.ph-t .lead', { y: 40, opacity: 0, delay: .5 });
    $$('.prop .facts dd').forEach(d => { const e = $('.num', d) || d, v = e.textContent.trim(); if (!/^[\d,]+$/.test(v)) return; const n = e === d ? d.appendChild(Object.assign(document.createElement('span'), { className: 'num' })) : e; if (e === d) d.firstChild.remove(); R.roll(n, v.replace(/\d/g, '0')); enter(d, () => R.roll(n, v)); });
    const plan = $('.plan'); if (plan) { gsap.set('.plan .w', { strokeDasharray: 1, strokeDashoffset: 1 }); gsap.set('.plan text', { opacity: 0 }); enter(plan, () => { gsap.to('.plan .w', { strokeDashoffset: 0, duration: 1.5, stagger: .14, ease: 'power2.inOut' }); gsap.to('.plan text', { opacity: 1, duration: .8, stagger: .05, delay: 1 }); }, 'top 72%'); }
    dispatchEvent(new Event('riwaq:motion'));
  }

  /* ---------- services, about ---------- */
  $$('.kin').forEach((k, i) => { const far = () => Math.max(innerWidth * .28, k.offsetWidth - innerWidth + innerWidth * .1); gsap.fromTo(k, { x: () => S * (i % 2 ? far() : -innerWidth * .3) }, { x: () => S * (i % 2 ? -innerWidth * .3 : far()), ease: 'none', scrollTrigger: { trigger: k.parentElement, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } }); });
  const arc = $('#arcade');
  if (arc) {   // walking through three arches into the courtyard
    const ly = $$('.ly', arc), arch = (e, k) => { const w = innerWidth, h = innerHeight, r = 90 + k * w * .85, x = w / 2, top = Math.max(-r, h * .3 - k * h * 1.1); e.style.clipPath = `path(evenodd, "M0 0H${w}V${h}H0Z M${x - r} ${h + 9}V${top + r}A${r} ${r} 0 0 1 ${x + r} ${top + r}V${h + 9}Z")`; };
    ly.forEach((e, i) => e.style.zIndex = 3 - i); const upd = p => ly.forEach((e, i) => arch(e, clamp((p * 1.5 - i * .22) / .75) ** 1.6 + i * -.0 + (2 - i) * .07));
    upd(0); ScrollTrigger.create({ trigger: arc, start: 'top top', end: 'bottom bottom', onUpdate: s => upd(s.progress), onRefresh: s => upd(s.progress) }); gsap.set('.arcade-t', { zIndex: 5 });
    gsap.fromTo($('.pic img', arc), { scale: 1.4 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: arc, start: 'top top', end: 'bottom bottom', scrub: true } }); gsap.fromTo('.arcade-t', { y: 0 }, { y: 0, scrollTrigger: { trigger: arc } });
    scene(arc, () => { const a = topOf(arc); return [a, a + arc.offsetHeight - vh()]; });
  }

  /* ---------- footer under the page; measurements once type and pictures are in ---------- */
  const foot = $('.foot'), fit = () => foot.classList.toggle('under', foot.offsetHeight <= innerHeight);
  fit(); addEventListener('resize', fit); gsap.from('.foot .mark', { yPercent: 40, opacity: 0, scrollTrigger: { trigger: foot, start: 'top 95%', once: true } });
  const fresh = () => ScrollTrigger.refresh();
  document.fonts.ready.then(() => { lines(); fresh(); tone(); }); addEventListener('load', fresh); addEventListener('riwaq:layout', fresh); addEventListener('pageshow', e => { if (e.persisted) { R.halt(); fresh(); } });
  window.RiwaqMotion = { lenis, scenes, settle };
})();

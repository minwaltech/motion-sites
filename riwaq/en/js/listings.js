(() => {
  const { D, $, $$, norm, count, budgets, budgetLabel, options, card, isFav, paintFavs, esc } = R;
  const f = $('#filters'), KEYS = ['deal', 'q', 'city', 'type', 'beds', 'min', 'max', 'sort', 'fav'];
  const DEAL = { sale: 'Sale', rent: 'Rent' };
  let st, first = true;
  const grid = $('#grid'); grid.innerHTML = D.properties.map(card).join('');
  const node = Object.fromEntries($$('.card', grid).map(c => [c.dataset.id, c]));
  D.properties.forEach(p => { if (p.shots[1] && matchMedia('(hover: hover)').matches) node[p.id].addEventListener('pointerenter', () => {
    const im = new Image(); im.className = 'alt'; im.alt = ''; im.onload = () => im.classList.add('ok'); im.src = `../img/p/${p.id}-2.webp`; $('.pic', node[p.id]).append(im); }, { once: true }); });
  function read() {                                          // URL -> state; unknown values are dropped
    const u = new URLSearchParams(location.search), s = Object.fromEntries(KEYS.map(k => [k, u.get(k) || '']));
    if (!DEAL[s.deal]) s.deal = '';
    if (!D.cities.includes(s.city)) s.city = ''; if (!D.types.includes(s.type)) s.type = '';
    if (!['3', '4', '5'].includes(s.beds)) s.beds = '';
    for (const k of ['min', 'max']) if (!s.deal || !budgets[s.deal].includes(+s[k])) s[k] = '';
    if (![...$('#f-sort').options].some(o => o.value === s.sort)) s.sort = '';
    s.fav = s.fav === '1' ? '1' : ''; return s;
  }
  const url = () => { const u = new URLSearchParams(KEYS.filter(k => st[k]).map(k => [k, st[k]])).toString(); return location.pathname + (u ? '?' + u : ''); };
  function fill() {                                          // state -> controls
    f.deal.value = st.deal; if (document.activeElement !== f.q) f.q.value = st.q;
    f.city.innerHTML = options(D.cities, 'All cities', st.city); f.type.innerHTML = options(D.types, 'All types', st.type);
    f.beds.innerHTML = options([[3, '3 or more'], [4, '4 or more'], [5, '5 or more']], 'Any number', st.beds);
    const b = st.deal ? budgets[st.deal].map(v => [v, budgetLabel(v)]) : [];
    f.min.innerHTML = options(b, 'No minimum', st.min); f.max.innerHTML = options(b, 'No maximum', st.max);
    f.min.disabled = f.max.disabled = !st.deal; $('#pricehint').hidden = !!st.deal;
    $('#f-sort').value = st.sort; $('#onlyfav').setAttribute('aria-pressed', !!st.fav);
  }
  function list() {
    const q = norm(st.q).split(/\s+/).filter(Boolean);
    const r = D.properties.filter(p => (!st.deal || p.deal === DEAL[st.deal]) && (!st.city || p.city === st.city) && (!st.type || p.type === st.type)
      && (!st.beds || p.beds >= +st.beds) && (!st.min || p.price >= +st.min) && (!st.max || p.price <= +st.max) && (!st.fav || isFav(p.id))
      && q.every(w => norm([p.name, p.city, p.area, p.type, p.line, ...p.features].join(' ')).includes(w)));
    const [k, d] = st.sort.split('-'); if (k) r.sort((a, b) => (a[k] - b[k]) * (d === 'asc' ? 1 : -1));
    return r;
  }
  function draw() {
    const r = list(), on = KEYS.filter(k => k !== 'sort' && st[k]).length;
    $('#count').textContent = count(r.length); $('#clear').hidden = !on;
    $('#fsum').textContent = on ? `Filter results (${on})` : 'Filter results';
    $('#big').textContent = r.length;
    const drop = Object.keys(LABEL).filter(k => st[k]);
    $('#chips').innerHTML = drop.map(k => `<button class="tog" type="button" data-drop="${k}" aria-label="Remove: ${esc(LABEL[k](st[k]))}">${esc(LABEL[k](st[k]))}</button>`).join('');
    const all = Object.values(node), show = new Set(r.map(p => p.id)), same = r.map(p => p.id).join() === $$('.card:not(.out)', grid).map(c => c.dataset.id).join();
    if (!same) {
      const go = !first && window.Flip && document.documentElement.classList.contains('motion');
      if (go) { Flip.killFlipsOf(all); gsap.set(all, { clearProps: 'transform,opacity,clipPath' }); }
      const from = go && Flip.getState($$('.card:not(.out)', grid));
      r.forEach(p => grid.append(node[p.id])); all.forEach(c => c.classList.toggle('out', !show.has(c.dataset.id)));
      if (go) Flip.from(from, { duration: .9, ease: 'power4.inOut', stagger: .03, simple: true, onEnter: e => gsap.fromTo(e, { clipPath: 'inset(100% 0% 0% 0% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: .9, ease: 'power4.inOut', clearProps: 'clipPath' }) });
      dispatchEvent(new Event('riwaq:layout'));
    }
    $('#none').innerHTML = r.length ? '' : empty();
    first = false;
  }
  const LABEL = { deal: v => v === 'sale' ? 'For sale' : 'For rent', q: v => `“${v}”`, city: v => v, type: v => v, beds: v => `${v} bedrooms or more`, min: v => 'From ' + budgetLabel(+v), max: v => 'Up to ' + budgetLabel(+v), fav: () => 'Favourites' };
  function empty() {
    const noFav = st.fav && !D.properties.some(p => isFav(p.id));
    const swap = st.min && st.max && +st.min > +st.max;
    const [h, t] = noFav ? ['You have not saved any homes yet', 'Press the heart on any home’s photo, and you will find it here next time you visit from this device.']
      : swap ? ['The minimum price is above the maximum', 'Swap the two values or clear one of them.']
      : ['No homes match these filters', 'Remove one of these filters to see results closer to what you want.'];
    return `<div class="empty"><h3>${h}</h3><p>${t}</p><button class="btn" type="button" data-drop="all">Show all homes</button></div>`;
  }
  function set(patch, replace) {
    st = { ...st, ...patch };
    if ('deal' in patch) st.min = st.max = '';
    if (url() !== location.pathname + location.search) history[replace ? 'replaceState' : 'pushState'](null, '', url());
    fill(); draw();
  }
  const CLEAR = Object.fromEntries(KEYS.filter(k => k !== 'sort').map(k => [k, '']));
  const reset = () => { set(CLEAR); f.q.value = ''; };
  f.addEventListener('submit', e => e.preventDefault());
  f.addEventListener('change', e => { if (e.target.name !== 'q') set({ [e.target.name]: e.target.value }); });
  f.q.addEventListener('input', () => set({ q: f.q.value.trim() }, true));
  $('#f-sort').addEventListener('change', e => set({ sort: e.target.value }));
  $('#onlyfav').addEventListener('click', () => set({ fav: st.fav ? '' : '1' }));
  $('#clear').addEventListener('click', () => { reset(); $('#count').tabIndex = -1; $('#count').focus(); });
  $('.wrap', $('#main')).addEventListener('click', e => { const b = e.target.closest('[data-drop]'); if (!b) return; b.dataset.drop === 'all' ? reset() : set({ [b.dataset.drop]: '' }); if (!st.q) f.q.value = ''; $('#count').tabIndex = -1; $('#count').focus(); });
  addEventListener('riwaq:fav', () => { if (st.fav) draw(); });
  addEventListener('popstate', () => { st = read(); fill(); f.q.value = st.q; draw(); });
  const wide = matchMedia('(min-width: 761px)'), open = () => { if (wide.matches) $('#fbar').open = true; };
  wide.addEventListener('change', open); open();
  st = read(); fill(); draw();
})();

(() => {
  const { D, $, $$, esc, num, n, price, card, pic, find, paintFavs } = R;
  const root = $('#prop'), p = find(new URLSearchParams(location.search).get('id'));
  if (!p) {
    document.title = 'Home not found | Riwaq';
    root.innerHTML = `<div class="wrap" style="padding-block-start:var(--head)"><div class="page-head"><h1>There is no home at this link</h1><p class="lead">The link may be incomplete, or the home may have been removed. Here are other homes on offer now.</p><p><a class="link" href="listings.html">All homes</a></p></div><div class="grid" style="padding-block-end:var(--gap)">${D.properties.slice(0, 3).map(card).join('')}</div></div>`;
    return paintFavs();
  }
  const rent = p.deal === 'Rent', area = D.areas.find(a => a.name === p.area), T = D.tour.rooms;
  document.title = `${p.name}, ${p.area} | Riwaq`;
  $('meta[name=description]').content = $('meta[property="og:description"]').content = p.line; $('meta[property="og:title"]').content = document.title;
  const fact = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`, m2 = v => n(v, 'm²');
  const mark = a => D.areas.includes(a) ? `areas.html#${encodeURIComponent(a.name.replace(/ /g, '-'))}` : '';
  const like = D.properties.filter(x => x !== p).map(x => [x, (x.deal === p.deal) * 4 + (x.city === p.city) * 3 + (x.type === p.type) * 2 - Math.abs(Math.log(x.price / p.price))]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);

  const crop = i => `<div class="pic" data-room="${i}">${pic(p, i).replace(/^<div[^>]*>|<\/div>$/g, '')}</div>`;
  root.innerHTML = `<section class="ph" data-over><div class="screen"><div class="ph-clip" data-id="${p.id}">${pic(p, 1, true)}</div>
    <nav class="crumb" aria-label="Breadcrumb"><a href="listings.html">Homes</a> / <a href="listings.html?city=${encodeURIComponent(p.city)}">${esc(p.city)}</a> / ${esc(p.area)}</nav>
    <div class="ph-t"><h1 data-lines>${esc(p.name)}</h1><p class="lead">${esc(p.line)}</p></div></div></section>
  <div class="wrap prop"><div class="prop-main">
    <section><p class="big">${esc(p.text)}</p><div class="btns">${p.tour ? '<a class="btn" href="index.html?room=living">Enter the house in the tour</a>' : ''}<button class="btn" type="button" data-shot="0">Enlarge the photos (${p.shots.length})</button></div></section>
    <section><h2 class="vh">Areas and figures</h2><dl class="facts">${fact('Built area', m2(p.built))}${p.land ? fact('Plot area', m2(p.land)) : ''}${fact('Bedrooms', p.beds)}${fact('Bathrooms', p.baths)}${fact('Parking', p.parking)}${fact('Year built', p.year)}</dl></section></div>
    <aside class="book" aria-label="Book a viewing"><p>${esc(p.type)} ${rent ? 'for rent' : 'for sale'}</p><p class="price">${price(p)}</p>
    <a class="btn go" href="contact.html?id=${p.id}">Book a viewing</a>
    <button class="btn" type="button" data-fav="${p.id}" aria-pressed="false"><span id="favtext"></span></button>
    <p class="hint">A viewing takes about half an hour. The price is illustrative.</p></aside></div>
  <div class="gal wrap">${p.shots.map((s, i) => i ? `<button type="button" data-shot="${i}" aria-label="Enlarge photo: ${esc(s)}">${pic(p, i + 1)}<span class="cap">${esc(s)}</span></button>` : '').join('')}</div>
  <div class="wrap prop-main">
    <section><h2 data-lines>What the house has</h2><ul class="feats">${p.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul></section>
    ${p.tour ? `<section><h2 data-lines>Floor plan</h2><p>The sea is at the bottom of the drawing. Move over a room to see its photo, and press it to enter it in the tour.</p><p class="hint planhint">Drag the drawing sideways to see the whole house.</p><div class="planbox"><div class="plan" tabindex="0" role="group" aria-label="Plan of the ground and upper floors">${plan()}</div><div class="planpic" aria-hidden="true">${[2, 3, 4, 5].map(crop).join('')}</div></div></section>` : ''}
    ${rent ? '' : calcHTML()}
    <section><h2 data-lines>${esc(p.area)}, ${esc(p.city)}</h2>${area ? `<p class="lead">${esc(area.text)} ${esc(area.fits)}</p><p><a class="link" href="${mark(area)}">Read about ${esc(p.area)}</a></p>` : `<p class="lead">We send the exact location when the viewing is confirmed.</p><p><a class="link" href="listings.html?city=${encodeURIComponent(p.city)}">More homes in ${esc(p.city)}</a></p>`}</section>
  </div>
  <section class="wrap sec"><h2 data-lines style="margin-block-end:clamp(30px,5vw,80px)">Homes close to this one</h2><div class="grid">${like.map(card).join('')}</div></section>
  <div class="mbar"><p class="price">${price(p)}</p><a class="btn go" href="contact.html?id=${p.id}">Book a viewing</a></div>
  <dialog class="lb" aria-label="Photos of ${esc(p.name)}"><div class="lb-bar"><span id="lb-n" class="num"></span><button class="btn" type="button" id="lb-x">Close</button></div><div class="lb-img"></div><div class="lb-bar"><button class="btn" type="button" id="lb-p">Previous</button><span id="lb-c" aria-live="polite" style="text-align:center"></span><button class="btn" type="button" id="lb-f">Next</button></div></dialog>`;
  const photo = { living: 2, majlis: 3, kitchen: 4, bed: 5 };
  $$('.plan a').forEach(a => { const room = new URL(a.getAttribute('href'), location.href).searchParams.get('room');
    ['pointerenter', 'focus'].forEach(ev => a.addEventListener(ev, () => { $$('.plan a').forEach(x => x.classList.toggle('on', x === a)); $$('.planpic .pic').forEach(x => x.classList.toggle('on', +x.dataset.room === photo[room])); })); });
  $('.planpic .pic')?.classList.add('on');

  const favText = () => $('#favtext').textContent = R.isFav(p.id) ? 'Saved to favourites' : 'Save to favourites';
  addEventListener('riwaq:fav', favText); favText(); paintFavs();

  /* lightbox: the page is right-to-left, so the left arrow moves forward */
  const lb = $('.lb'), last = p.shots.length; let cur = 0;
  const show = i => { cur = (i + last) % last; $('.lb-img').innerHTML = pic(p, cur + 1, true); $('#lb-n').textContent = `${cur + 1} / ${last}`; $('#lb-c').textContent = p.shots[cur]; };
  $$('[data-shot]').forEach(b => b.addEventListener('click', () => { show(+b.dataset.shot); lb.showModal(); }));
  lb.addEventListener('close', () => { $(`[data-shot="${cur}"]`).focus(); });
  $('#lb-x').addEventListener('click', () => lb.close()); $('#lb-f').addEventListener('click', () => show(cur + 1)); $('#lb-p').addEventListener('click', () => show(cur - 1));
  lb.addEventListener('keydown', e => { const go = { ArrowRight: () => show(cur + 1), ArrowLeft: () => show(cur - 1), Home: () => show(0), End: () => show(last - 1) }[e.key]; if (go) { e.preventDefault(); go(); } });
  let x0 = null;
  $('.lb-img').addEventListener('pointerdown', e => { x0 = e.isPrimary ? e.clientX : null; });
  $('.lb-img').addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 40) show(cur - Math.sign(d)); });   // dragging right brings the next one in from the left
  $('.lb-img').addEventListener('dragstart', e => e.preventDefault());

  /* finance estimate: equal instalments on the reducing balance */
  function calcHTML() {
    return `<section><h2 data-lines>Monthly payment calculator</h2><p class="hint">An estimate. Equal payments on a reducing balance, without fees or insurance. The lender sets the actual rate.</p>
    <form class="calc" id="calc"><div class="ins">
      <div><div class="lab"><label for="c-down">Down payment</label><output id="o-down" for="c-down"></output></div><input type="range" id="c-down" min="10" max="90" step="5" value="30"></div>
      <div><div class="lab"><label for="c-years">Finance period</label><output id="o-years" for="c-years"></output></div><input type="range" id="c-years" min="5" max="30" step="1" value="20"></div>
      <div class="field"><label for="c-rate">Yearly profit rate (%)</label><input class="inp" type="number" inputmode="decimal" id="c-rate" min="0" max="15" step="0.1" value="5" style="max-width:150px" aria-describedby="rate-e"><p class="err" id="rate-e" role="alert"></p></div>
    </div><div class="out"><span>Estimated monthly payment</span><b id="o-month"></b><dl><div><dt>Amount financed</dt><dd id="o-loan"></dd></div><div><dt>Total profit</dt><dd id="o-profit"></dd></div><div><dt>Total you pay</dt><dd id="o-total"></dd></div></dl></div></form></section>`;
  }
  if (!rent) {
    const c = $('#calc'), run = () => {
      const down = p.price * $('#c-down').value / 100, years = +$('#c-years').value, raw = $('#c-rate').value, rate = +raw, loan = p.price - down, m = years * 12, r = rate / 1200;
      $('#o-down').innerHTML = `${n(down, 'SAR')} (${$('#c-down').value}%)`; $('#o-years').textContent = years < 11 ? `${years} years` : `${years} years`;
      const bad = raw === '' || rate < 0 || rate > 15; $('#c-rate').setAttribute('aria-invalid', bad); $('#rate-e').textContent = bad ? 'Enter a rate between 0 and 15.' : '';
      if (bad) { ['month', 'loan', 'profit', 'total'].forEach(k => $('#o-' + k).textContent = '—'); return; }
      const month = r ? loan * r / (1 - (1 + r) ** -m) : loan / m;
      const mo = $('#o-month'); if (!mo.firstElementChild) mo.innerHTML = '<span class="num"></span> SAR'; R.roll ? R.roll(mo.firstElementChild, num(month)) : mo.firstElementChild.textContent = num(month); $('#o-loan').innerHTML = n(loan, 'SAR'); $('#o-profit').innerHTML = n(month * m - loan, 'SAR'); $('#o-total').innerHTML = n(down + month * m, 'SAR');
    };
    c.addEventListener('input', run); c.addEventListener('submit', e => e.preventDefault()); run(); addEventListener('riwaq:motion', run);
  }

  /* the true plan, in metres: x −15..11, y 0 is the glass front, sea towards −y (drawn at the bottom) */
  function plan() {
    const K = 30, X = x => (x + 16.5) * K, up = 40, Y = y => up + (9 - y) * K, GY = y => 400 + (9 - y) * K, W = 29 * K;
    const box = (F, x0, x1, y0, y1, a = '') => `<rect x="${X(x0)}" y="${F(y1)}" width="${(x1 - x0) * K}" height="${(y1 - y0) * K}" ${a}/>`;
    const wall = (F, x0, y0, x1, y1) => `<path d="M${X(x0)} ${F(y0)}L${X(x1)} ${F(y1)}" class="w" pathLength="1" stroke="#F3EEF3" stroke-width="7" stroke-linecap="square"/>`;
    const glass = (F, x0, x1, y) => `<path d="M${X(x0)} ${F(y) - 2.5}H${X(x1)}M${X(x0)} ${F(y) + 2.5}H${X(x1)}" class="w" pathLength="1" stroke="#74C7CB" stroke-width="1.6"/>`;
    const t = (x, y, s, sz = 17, w = 400, c = '#F3EEF3') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${sz}" font-weight="${w}" fill="${c}">${s}</text>`;
    const room = (F, k, x0, x1, y0, y1) => { const cx = X((x0 + x1) / 2), cy = F((y0 + y1) / 2); return `<a href="index.html?room=${k}" aria-label="${T[k].name}, ${T[k].size}, see it in the tour">${box(F, x0, x1, y0, y1, 'class="fl"')}${t(cx, cy, T[k].name, 21, 600)}${t(cx, cy + 27, T[k].size, 16, 400, '#C3B8CA')}</a>`; };
    const h = GY(-11.6) + 34;
    return `<svg viewBox="0 0 ${W} ${h}" fill="none" xmlns="http://www.w3.org/2000/svg">
      ${t(X(8.2), Y(5), 'Upper floor', 18, 600)}${t(X(-11), GY(9) - 62, 'Ground floor', 18, 600)}
      ${box(Y, -4, 5, -.9, .6, 'fill="#CDBBA3" fill-opacity=".16"')}${room(Y, 'bed', -4, 5, .6, 9)}${t(X(.5), Y(-.42), 'Balcony', 15)}
      ${wall(Y, -4, .6, -4, 9)}${wall(Y, -4, 9, 5, 9)}${wall(Y, 5, 9, 5, .6)}${glass(Y, -4, 5, .6)}
      ${box(GY, -15, 11, -3.4, 0, 'fill="#CDBBA3" fill-opacity=".16"')}
      ${room(GY, 'majlis', -15, -8, 0, 9)}${room(GY, 'living', -8, 2, 0, 9)}${room(GY, 'kitchen', 2, 11, 0, 9)}
      ${wall(GY, -15, 0, -15, 9)}${wall(GY, -15, 9, 11, 9)}${wall(GY, 11, 9, 11, 0)}${wall(GY, -8, 3.2, -8, 9)}${box(GY, 1.7, 2.3, 5, 9, 'fill="#8A6247"')}${glass(GY, -15, 11, 0)}
      ${t(X(5.6), GY(8.1), 'Fireplace in a stone wall', 14, 400, '#C3B8CA')}
      ${t(X(6.5), GY(-1.9), 'Terrace', 16)}
      ${box(GY, -10, 3, -11, -3.4, 'fill="#2C8A8F" fill-opacity=".45" stroke="#74C7CB" stroke-width="2"')}${t(X(-3.5), GY(-7), 'Pool', 21, 600)}${t(X(-3.5), GY(-7) + 27, '13 × 7.5 m', 16)}
      ${t(X(7.6), GY(-10.6), 'Towards the sea', 17, 600, '#74C7CB')}<path d="M${X(7.6)} ${GY(-7.4)}V${GY(-9.6)}m-6 -9l6 9l6 -9" stroke="#74C7CB" stroke-width="2"/>
      <path d="M${X(-15)} ${GY(9) - 24}H${X(11)}m0 -7v14M${X(-15)} ${GY(9) - 31}v14" stroke="#C3B8CA"/><rect x="${X(-2) - 38}" y="${GY(9) - 37}" width="76" height="24" fill="#2B2331"/>${t(X(-2), GY(9) - 18, '26 m', 16)}
      <path d="M${X(-15) - 24} ${GY(9)}V${GY(0)}m-7 0h14M${X(-15) - 31} ${GY(9)}h14" stroke="#C3B8CA"/><g transform="rotate(-90 ${X(-15) - 24} ${GY(4.5)})"><rect x="${X(-15) - 60}" y="${GY(4.5) - 12}" width="72" height="24" fill="#2B2331"/>${t(X(-15) - 24, GY(4.5) + 6, '9 m', 16)}</g>
    </svg>`;
  }
})();

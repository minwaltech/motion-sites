(() => {
  const { D, $, esc, num, price, count, pic, find } = R;
  $('#feat').innerHTML = ['courtyard', 'hittin', 'penthouse', 'halfmoon', 'malqa'].map(find).map(p => `<article class="shot" data-id="${p.id}">${pic(p, 1)}<h3><a href="property.html?id=${p.id}" draggable="false"><span>${esc(p.name)}</span></a></h3><div class="shot-t"><p class="price">${price(p)}</p><p>${esc(p.type)} ${p.deal === 'Rent' ? 'for rent' : 'for sale'} in ${esc(p.area)}, ${esc(p.city)}</p></div></article>`).join('');
  const s = find('sahel'), [a, b] = s.name.split(' '), fact = (t, v, u = '') => `<div><dt>${t}</dt><dd><span class="num" data-roll>${v}</span>${u && ` <small>${u}</small>`}</dd></div>`;
  $('#flag .screen').innerHTML = `<div class="flag-word" aria-hidden="true"><span class="a">${esc(a)}</span><span class="b">${esc(b)}</span></div><div class="flag-clip" data-id="${s.id}">${pic(s, 6).replace('sizes="', 'sizes="100vw" data-s="')}</div><div class="flag-shade"></div>
    <div class="flag-body"><h2 id="flag-h">${esc(s.name)}</h2><dl class="facts">${fact('SAR', num(s.price))}${fact('land', num(s.land), 'm²')}${fact('built', num(s.built), 'm²')}${fact('bedrooms', s.beds)}</dl>
    <a class="btn go" href="property.html?id=${s.id}">Plan and details</a></div>`;
  $('#areas').innerHTML = D.areas.map(a => { const ps = D.properties.filter(p => p.area === a.name);
    return `<li class="ar"><a href="areas.html#${encodeURIComponent(a.name.replace(/ /g, '-'))}"><h3>${esc(a.name)}<small>${esc(a.city)}, ${count(ps.length)}</small></h3><div class="ar-b"><div><p>${esc(a.fits)}</p></div></div>${ps[0] ? pic(ps[0], 1) : ''}</a></li>`; }).join('');
})();

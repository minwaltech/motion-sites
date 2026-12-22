(() => {
  const { D, $, $$, esc, count, pic } = R;
  $('#areas').innerHTML = D.cities.map(c => `<section class="city"><h2 class="city-n">${esc(c)}</h2><div>${D.areas.filter(a => a.city === c).map(a => {
    const ps = D.properties.filter(p => p.area === a.name), q = new URLSearchParams({ city: a.city, q: a.name });
    return `<article class="area" id="${esc(a.name.replace(/ /g, '-'))}">${ps.length ? pic(ps[0], 1) : ''}<h3 data-lines>${esc(a.name)}</h3><p class="fits">${esc(a.fits)}</p><p>${esc(a.text)}</p>
      <a class="link" href="listings.html?${q}">${ps.length === 1 ? 'View the available home' : `View ${count(ps.length)}`}</a></article>`; }).join('')}</div></section>`).join('');
  const go = () => { const t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); };
  go(); addEventListener('load', go, { once: true }); addEventListener('hashchange', go);
})();

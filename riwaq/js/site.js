// Shared helpers: data lookups, formatting, cards, favourites, image fallback, header menu.
(() => {
  const D = window.RIWAQ, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Math.round(n).toLocaleString('en-US');
  const n = (v, unit = '') => `<span class="num">${num(v)}</span>${unit ? ' ' + unit : ''}`;
  const price = p => `<span class="num">${num(p.price)}</span> <small>${p.deal === 'إيجار' ? 'ريال سنوياً' : 'ريال'}</small>`;
  const count = c => c === 0 ? 'لا عقارات' : c === 1 ? 'عقار واحد' : c === 2 ? 'عقاران' : `${c} ${c < 11 ? 'عقارات' : 'عقاراً'}`;
  // one spelling for search: no diacritics, unified alef, taa marbuta and yaa
  const norm = s => s.replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase().trim();
  const digits = s => s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0);
  // Budget steps depend on the deal: sale prices are millions, rents are thousands a year.
  const budgets = { sale: [3e6, 5e6, 8e6, 10e6, 15e6], rent: [150e3, 200e3, 300e3, 400e3] };
  const budgetLabel = v => v >= 1e6 ? `${v / 1e6} ${v / 1e6 < 11 ? 'ملايين' : 'مليون'} ريال` : `${v / 1e3} ألف ريال`;
  const options = (list, first, sel) => `<option value="">${first}</option>` + list.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(t)}</option>`; }).join('');

  const pic = (p, i, eager) => { const cap = esc(p.shots[i - 1]);
    return `<div class="pic" data-cap="${cap}"><img src="img/p/${p.id}-${i}.webp" srcset="img/p/${p.id}-${i}-s.webp 800w, img/p/${p.id}-${i}.webp 1600w" sizes="${eager ? '(max-width: 900px) 100vw, 92vw' : '(max-width: 700px) 100vw, 46vw'}" alt="${cap}" width="1600" height="900" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div>`; };

  let mem = [];   // used when storage is blocked
  const favs = () => { try { return JSON.parse(localStorage.getItem('riwaq-fav')) || []; } catch { return mem; } };
  const isFav = id => favs().includes(id);
  const toggleFav = id => { const f = favs(), next = f.includes(id) ? f.filter(x => x !== id) : [...f, id]; mem = next; try { localStorage.setItem('riwaq-fav', JSON.stringify(next)); } catch {} paintFavs(); dispatchEvent(new Event('riwaq:fav')); };
  const heart = p => `<button class="heart" type="button" data-fav="${p.id}" aria-pressed="${isFav(p.id)}" aria-label="حفظ ${esc(p.name)} في المفضلة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.3 3.5 9.2A4.7 4.7 0 0 1 12 6.5a4.7 4.7 0 0 1 8.5 2.7c0 6.1-8.5 11.3-8.5 11.3z"/></svg></button>`;
  function paintFavs() {
    $$('[data-fav]').forEach(b => b.setAttribute('aria-pressed', isFav(b.dataset.fav)));
    const c = favs().filter(id => D.properties.some(p => p.id === id)).length;
    $$('[data-favcount]').forEach(e => e.textContent = c ? ` (${c})` : '');
  }
  const card = p => `<article class="card" data-id="${p.id}">${pic(p, 1)}
    <div class="card-t"><h3><a href="property.html?id=${p.id}">${esc(p.name)}</a></h3><p class="price">${price(p)}</p>
    <p class="where">${esc(p.type)} ${p.deal === 'إيجار' ? 'للإيجار' : 'للبيع'} في ${esc(p.area)}، ${esc(p.city)}. ${p.beds} غرف نوم، <span class="num">${num(p.built)}</span> م² بناء</p></div>${heart(p)}</article>`;

  document.addEventListener('click', e => { const b = e.target.closest('[data-fav]'); if (b) toggleFav(b.dataset.fav); });
  // a missing small version falls back to the full picture; only then is the picture itself missing
  document.addEventListener('error', e => { const im = e.target; if (im.tagName !== 'IMG') return; if (im.srcset) return im.removeAttribute('srcset'); im.closest('.pic')?.classList.add('missing'); if (im.classList.contains('alt')) im.remove(); }, true);
  addEventListener('storage', paintFavs);
  addEventListener('pageshow', e => { if (e.persisted) { paintFavs(); dispatchEvent(new Event('riwaq:fav')); } });   // back button

  const burger = $('.burger'), nav = $('.nav'), root = document.documentElement;
  const menu = open => { nav.classList.toggle('open', open); root.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open); burger.textContent = open ? 'إغلاق' : 'القائمة'; };
  burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });
  matchMedia('(min-width: 1081px)').addEventListener('change', e => e.matches && menu(false));
  const here = location.pathname.split('/').pop() || 'index.html';
  $$('.nav a').forEach(a => { if (a.getAttribute('href') === here && !a.matches('.btn')) a.setAttribute('aria-current', 'page'); });
  paintFavs(); addEventListener('DOMContentLoaded', paintFavs);
  // the other language opens the same page: ids and numbers carry over, city and district names do not
  $('.lang').addEventListener('click', e => { const q = new URLSearchParams(location.search); ['q', 'city', 'type'].forEach(k => q.delete(k)); const s = q.toString(); e.currentTarget.search = s; });

  /* search panel, opened from the header and from the floating pill */
  const finder = $('#finder'), f = $('#search');
  f.city.innerHTML = options(D.cities, 'كل المدن'); f.type.innerHTML = options(D.types, 'كل الأنواع');
  const fill = () => f.max.innerHTML = options(budgets[f.deal.value].map(v => [v, 'حتى ' + budgetLabel(v)]), 'أي ميزانية');
  f.addEventListener('change', e => { if (e.target.name === 'deal') fill(); }); fill();
  f.addEventListener('submit', e => { e.preventDefault(); const q = new URLSearchParams([...new FormData(f)].filter(([, v]) => v)); location.href = 'listings.html?' + q; });
  $$('[data-find]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); menu(false); finder.showModal(); }));
  finder.addEventListener('click', e => { const b = finder.getBoundingClientRect(); if (e.target.closest('[data-close]') || (e.target === finder && (e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right))) finder.close(); });

  /* while the menu or a dialog is open the page behind it stays still, and nothing else may move it */
  const locked = () => root.classList.contains('menu-open') || !!$('dialog[open]');
  const still = e => { if (!locked() || e.ctrlKey || e.touches?.length > 1) return; const s = e.target.closest?.('.finder, .nav'); if (!s || s.scrollHeight <= s.clientHeight + 1) e.preventDefault(); };
  addEventListener('wheel', still, { passive: false }); addEventListener('touchmove', still, { passive: false });

  /* page transitions: the picture of a property becomes the hero of its page, and the other way round */
  const idOf = u => { const x = new URL(u, location.href); return x.pathname.endsWith('/property.html') ? x.searchParams.get('id') : null; };
  const inView = e => { const b = e.getBoundingClientRect(); return b.width > 20 && b.bottom > 60 && b.top < innerHeight - 60 && b.right > 20 && b.left < innerWidth - 20; };
  let clicked = null;
  document.addEventListener('click', e => { clicked = e.target.closest('[data-id]'); }, true);
  const picOf = id => { const all = $$(`[data-id="${CSS.escape(id)}"]`), e = all.includes(clicked) && inView(clicked) ? clicked : all.find(inView); return e && (e.matches('.pic') ? e : $('.pic', e)); };
  const name = (e, vt) => { e.style.viewTransitionName = 'home'; vt.finished.finally(() => e.style.viewTransitionName = ''); };
  const store = v => { try { if (v === undefined) { const x = sessionStorage.getItem('riwaq-vt'); sessionStorage.removeItem('riwaq-vt'); return x; } sessionStorage.setItem('riwaq-vt', v); } catch {} };
  addEventListener('pageswap', e => {
    if (!e.viewTransition || !e.activation?.entry) return;
    const id = idOf(e.activation.entry.url) || idOf(location.href), el = id && picOf(id);
    store(el ? id : ''); if (el) name(el, e.viewTransition);
  });
  addEventListener('pagereveal', e => {
    const id = store(); if (!e.viewTransition || !id) return;
    const el = picOf(id); if (el) { name(el, e.viewTransition); e.viewTransition.types?.add('morph'); }
  });

  window.R = { locked, D, $, $$, esc, num, n, price, count, norm, digits, budgets, budgetLabel, options, pic, card, heart, isFav, favs, paintFavs, find: id => D.properties.find(p => p.id === id) };
})();

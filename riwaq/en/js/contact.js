(() => {
  const { D, $, esc, price, pic, find, digits } = R, f = $('#book'), q = new URLSearchParams(location.search);
  const SERVICE = { sell: 'sell my home', rent: 'let my home', manage: 'manage my home', value: 'value my home' }, svc = SERVICE[q.get('service')];
  f.property.innerHTML = '<option value="">Not decided yet</option>' + (svc ? `<option value="" data-svc selected>I want to ${svc}</option>` : '') + D.properties.map(p => `<option value="${p.id}">${esc(p.name)}, ${esc(p.area)}, ${esc(p.city)}</option>`).join('');
  if (find(q.get('id'))) f.property.value = q.get('id');
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;   // local time, not UTC
  const day = k => { const d = new Date(); d.setDate(d.getDate() + k); return iso(d); };
  f.date.min = day(1); f.date.max = day(60);

  const side = () => { const p = find(f.property.value);
    $('#side').innerHTML = p ? `<div class="side-p">${pic(p, 1)}<div><p>${esc(p.name)}, ${esc(p.area)}</p><p class="price">${price(p)}</p><a class="link" href="property.html?id=${p.id}">Property details</a></div></div>` : ''; };
  f.property.addEventListener('change', side); side();

  const phone = () => digits(f.phone.value).replace(/[\s\-().]/g, '').replace(/^00/, '+').replace(/^(?=9665\d{8}$)/, '+');
  const checks = {
    name: () => f.name.value.trim().length >= 2 ? '' : 'Enter your name so we know who to expect.',
    phone: () => !phone() ? 'Enter your mobile number.' : /^(05\d{8}|\+9665\d{8}|\+(?!966)\d{9,14})$/.test(phone()) ? '' : 'The number is incomplete. For example: 0512345678, or start with + and the country code.',
    date: () => !f.date.value ? 'Choose a viewing day.' : f.date.value < f.date.min ? 'The earliest viewing is tomorrow. Choose a later day.' : f.date.value > f.date.max ? 'Choose a day within the next sixty days.' : '',
    slot: () => f.slot.value ? '' : 'Choose a time that suits you.'
  };
  const check = k => { const m = checks[k](); $(`#${k}-e`).textContent = m; if (k !== 'slot') f[k].setAttribute('aria-invalid', !!m); return !m; };
  function lines() {
    const p = find(f.property.value), wantsSvc = f.property.selectedOptions[0].hasAttribute('data-svc');
    const [y, m, d] = f.date.value.split('-').map(Number), when = y && new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return [['', 'Hello, I would like to book an appointment.'], ['Name: ', f.name.value.trim()], ['Mobile: ', phone() && `\u2066${phone()}\u2069`],
      wantsSvc ? ['Service: ', svc] : ['Home: ', p ? `${p.name}, ${p.area}, ${p.city}` : 'Not decided yet'], ['Day: ', when || ''], ['Time: ', f.slot.value], ['Notes: ', f.notes.value.trim()]];
  }
  const live = () => $('#live').innerHTML = lines().filter(l => l[1] || l[0] !== 'Notes: ').map(l => `<span${l[1] ? '' : ' class="wait"'}>${esc(l[0] + (l[1] || '...'))}</span>`).join('\n');
  f.addEventListener('input', live); f.addEventListener('change', live); live();
  let tried = false;
  f.addEventListener('focusout', e => { if (checks[e.target.name] && e.target.name !== 'slot' && e.target.value) check(e.target.name); });
  f.addEventListener('input', e => { if (checks[e.target.name] && (tried || $(`#${e.target.name}-e`).textContent)) check(e.target.name); });
  f.addEventListener('submit', e => {
    e.preventDefault(); tried = true;
    const bad = Object.keys(checks).filter(k => !check(k));
    if (bad.length) return (bad[0] === 'slot' ? f.slot[0] : f[bad[0]]).focus();
    $('#msg').textContent = lines().filter(l => l[1]).map(l => l[0] + l[1]).join('\n');
    $('.side').hidden = true;
    $('#copied').textContent = ''; f.hidden = true; $('#done').hidden = false; $('#done-h').focus();
  });
  $('#edit').addEventListener('click', () => { $('#done').hidden = true; $('.side').hidden = false; f.hidden = false; f.name.focus(); });
  $('#copy').addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText($('#msg').textContent); }
    catch { const r = document.createRange(); r.selectNodeContents($('#msg')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); ok = document.execCommand('copy'); }
    $('#copied').textContent = ok ? 'Message copied.' : 'Your browser did not allow copying. The message is selected, so you can copy it yourself.';
  });
})();

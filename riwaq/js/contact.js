(() => {
  const { D, $, esc, price, pic, find, digits } = R, f = $('#book'), q = new URLSearchParams(location.search);
  const SERVICE = { sell: 'بيع عقاري', rent: 'تأجير عقاري', manage: 'إدارة عقاري', value: 'تقييم عقاري' }, svc = SERVICE[q.get('service')];
  f.property.innerHTML = '<option value="">لم أحدد بعد</option>' + (svc ? `<option value="" data-svc selected>أريد ${svc}</option>` : '') + D.properties.map(p => `<option value="${p.id}">${esc(p.name)}، ${esc(p.area)}، ${esc(p.city)}</option>`).join('');
  if (find(q.get('id'))) f.property.value = q.get('id');
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;   // local time, not UTC
  const day = k => { const d = new Date(); d.setDate(d.getDate() + k); return iso(d); };
  f.date.min = day(1); f.date.max = day(60);

  const side = () => { const p = find(f.property.value);
    $('#side').innerHTML = p ? `<div class="side-p">${pic(p, 1)}<div><p>${esc(p.name)}، ${esc(p.area)}</p><p class="price">${price(p)}</p><a class="link" href="property.html?id=${p.id}">تفاصيل العقار</a></div></div>` : ''; };
  f.property.addEventListener('change', side); side();

  const phone = () => digits(f.phone.value).replace(/[\s\-().]/g, '').replace(/^00/, '+').replace(/^(?=9665\d{8}$)/, '+');
  const checks = {
    name: () => f.name.value.trim().length >= 2 ? '' : 'اكتب اسمك كي نعرف من نستقبل.',
    phone: () => !phone() ? 'اكتب رقم جوالك.' : /^(05\d{8}|\+9665\d{8}|\+(?!966)\d{9,14})$/.test(phone()) ? '' : 'الرقم غير مكتمل. مثال: 0512345678، أو ابدأ بـ + ورمز الدولة.',
    date: () => !f.date.value ? 'اختر يوم المعاينة.' : f.date.value < f.date.min ? 'أقرب موعد غداً. اختر يوماً لاحقاً.' : f.date.value > f.date.max ? 'اختر يوماً خلال الستين يوماً القادمة.' : '',
    slot: () => f.slot.value ? '' : 'اختر الوقت المناسب.'
  };
  const check = k => { const m = checks[k](); $(`#${k}-e`).textContent = m; if (k !== 'slot') f[k].setAttribute('aria-invalid', !!m); return !m; };
  // the message, one [label, value] per line; the preview shows it filling up while the form is being completed
  function lines() {
    const p = find(f.property.value), wantsSvc = f.property.selectedOptions[0].hasAttribute('data-svc');
    const [y, m, d] = f.date.value.split('-').map(Number), when = y && new Date(y, m - 1, d).toLocaleDateString('ar-u-nu-latn-ca-gregory', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return [['', 'السلام عليكم، أريد حجز موعد.'], ['الاسم: ', f.name.value.trim()], ['الجوال: ', phone() && `\u2066${phone()}\u2069`],
      wantsSvc ? ['الخدمة: ', svc] : ['العقار: ', p ? `${p.name}، ${p.area}، ${p.city}` : 'لم أحدد بعد'], ['اليوم: ', when || ''], ['الوقت: ', f.slot.value], ['ملاحظات: ', f.notes.value.trim()]];
  }
  const live = () => $('#live').innerHTML = lines().filter(l => l[1] || l[0] !== 'ملاحظات: ').map(l => `<span${l[1] ? '' : ' class="wait"'}>${esc(l[0] + (l[1] || '...'))}</span>`).join('\n');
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
    $('#copied').textContent = ok ? 'نُسخت الرسالة.' : 'لم يسمح المتصفح بالنسخ. الرسالة محددة، انسخها يدوياً.';
  });
})();

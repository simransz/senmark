/* Senmark — Admin paneli */
const A = $('#app');
let CATS = [], tab = 'stats', ORD_FILTER = 'all';
const TABS = [['stats', 'Panel'], ['products', 'Məhsullar'], ['orders', 'Sifarişlər'], ['sale', 'Satış'], ['customers', 'Müştərilər'], ['banners', 'Bannerlər'], ['settings', 'Parametrlər']];
const ACT = {};
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (el && ACT[el.dataset.a]) { e.preventDefault(); ACT[el.dataset.a](el, e); } });
const spin = '<div class="sentinel"><div class="spin"></div></div>';
const errMsg = e => (e && e.message) || 'Xəta baş verdi';
const clean = s => String(s || '').replace(/[%,()*\\]/g, ' ').trim();

/* ---------- Giriş ---------- */
async function init() {
  if (!sb) { A.innerHTML = '<div class="setup"><h2>Quraşdırma tələb olunur</h2><p>config.js faylında Supabase məlumatlarını doldurun.</p></div>'; return; }
  await loadSettings();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return loginView();
  const { data: ok } = await sb.rpc('sm_is_admin');
  if (!ok) return loginView('Bu hesabın admin icazəsi yoxdur.');
  const { data } = await sb.from('sm_categories').select('*').order('sort'); CATS = data || [];
  shell();
}
function loginView(msg = '') {
  A.innerHTML = `<div class="about-logo" style="padding-top:40px"><img src="logo.png" alt=""></div>
    <form class="form" id="lf"><h2 style="margin:0;text-align:center">Admin giriş</h2>${msg ? `<div class="err">${esc(msg)}</div>` : ''}
    <div class="field"><label>Telefon</label><input name="ph" type="tel" required placeholder="0XX XXX XX XX"></div>
    <div class="field"><label>Parol</label><input name="pw" type="password" required></div>
    <button class="btn btn-g btn-lg">Daxil ol</button>
    <a href="./" class="note" style="text-align:center">← Sayta qayıt</a></form>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), ph = normPhone(f.get('ph'));
    if (!ph) return loginView('Nömrə düzgün deyil');
    const { error } = await sb.auth.signInWithPassword({ email: `${ph}@senmark.app`, password: f.get('pw') });
    if (error) return loginView('Telefon və ya parol yanlışdır');
    init();
  };
}
function shell() {
  A.innerHTML = `<div class="atop"><img src="logo-card.png" alt=""><h1>Admin panel</h1><button data-a="site">Sayt</button><button data-a="out">Çıxış</button></div>
    <div class="atabs">${TABS.map(([k, t]) => `<button data-a="tab" data-k="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div><div id="pane"></div><div id="modal"></div>`;
  show();
}
ACT.site = () => { location.href = './'; };
ACT.out = async () => { await sb.auth.signOut(); loginView(); };
ACT.tab = el => { tab = el.dataset.k; $$('.atabs button').forEach(b => b.classList.toggle('on', b.dataset.k === tab)); show(); };
function show() {
  const f = { stats: vStats, products: vProducts, orders: vOrders, sale: vSale, customers: vCustomers, banners: vBanners, settings: vSettings }[tab];
  $('#pane').innerHTML = spin; f().catch(e => { $('#pane').innerHTML = `<div class="err" style="margin:12px">${esc(errMsg(e))}</div>`; });
}
function modal(html) {
  const m = $('#modal'); m.innerHTML = `<div class="modal"><div class="sheet">${html}</div></div>`;
  m.firstChild.addEventListener('mousedown', e => { if (e.target === m.firstChild) closeModal(); });
}
const closeModal = () => { $('#modal').innerHTML = ''; };
ACT.close = closeModal;

/* ---------- Panel ---------- */
async function vStats() {
  const [{ data: s, error }, { data: recent }] = await Promise.all([sb.rpc('sm_stats'), sb.from('sm_orders').select('*').order('created_at', { ascending: false }).limit(5)]);
  if (error) throw error;
  const c = (t, v) => `<div class="stat"><small>${t}</small><b>${v}</b></div>`;
  $('#pane').innerHTML = `<div class="cards">${c('Yeni sifarişlər', s.orders_new)}${c('Bu gün sifariş', s.orders_today)}${c('Ümumi sifariş', s.orders_total)}${c('Aktiv məhsul', s.products)}
    ${c('Satış (ümumi)', fmt(s.revenue_total))}${c('Satış (bu ay)', fmt(s.revenue_month))}${c('Müştəri', s.customers)}${c('Verilmiş bonus', fmtS(s.sencoin_issued))}
    <div class="stat" style="grid-column:span 2"><small>Müştərilərdəki aktiv Sencoin (öhdəlik)</small><b>${fmtS(s.sencoin_balance)} ≈ ${fmt(s.sencoin_balance * S.sencoin_rate)}</b></div></div>
    <div class="sec-title"><h2>Son sifarişlər</h2></div>${(recent || []).map(orderCard).join('') || '<div class="empty">Sifariş yoxdur</div>'}
    <div class="sec-title"><h2>Ən çox baxılan</h2></div><div class="list">${(s.top_viewed || []).map(p => `<div class="li"><span class="grow">${esc(p.name)}</span><span>${icon('eye', 16)} ${p.views}</span></div>`).join('') || '<div class="li">—</div>'}</div>`;
}

/* ---------- Məhsullar ---------- */
let PQ = '';
async function vProducts() {
  $('#pane').innerHTML = `<div class="tb"><input class="inp" id="pq" placeholder="Axtar: ad / kod" value="${esc(PQ)}"><button class="btn btn-g" data-a="pnew">${icon('plus', 18)} Yeni</button></div><div id="plist">${spin}</div>`;
  $('#pq').oninput = e => { PQ = e.target.value; clearTimeout(vProducts.t); vProducts.t = setTimeout(loadP, 350); };
  loadP();
}
async function loadP() {
  let q = sb.from('sm_products').select('*, category:sm_categories(name)').order('created_at', { ascending: false }).limit(100);
  const t = clean(PQ); if (t) q = q.or(`name.ilike.%${t}%,code.ilike.%${t}%`);
  const { data, error } = await q; const box = $('#plist'); if (!box) return;
  if (error) { box.innerHTML = `<div class="err" style="margin:12px">${esc(error.message)}</div>`; return; }
  window.PL = {}; (data || []).forEach(p => PL[p.id] = p);
  box.innerHTML = (data || []).map(p => `<div class="ac"><div class="h"><div class="th">${p.images && p.images[0] ? `<img src="${esc(p.images[0])}">` : icon('image', 26)}</div>
    <div class="grow"><b>${esc(p.name)}</b><small>${esc(p.code)} · ${esc(p.category ? p.category.name : '—')} · ${icon('eye', 12)} ${p.views}</small><b style="color:var(--gd)">${fmt(p.price)}</b> <span class="chip ${p.status}">${STATUS_LABEL[p.status]}</span>${p.is_active ? '' : ' <span class="chip sold_out">Gizli</span>'}${p.is_premium ? ' <span class="chip order_only">Premium</span>' : ''}</div></div>
    <div class="acts"><button class="btn btn-o" data-a="pedit" data-id="${p.id}">${icon('edit', 16)} Redaktə</button><button class="btn btn-grey" data-a="ptoggle" data-id="${p.id}">${p.is_active ? 'Gizlət' : 'Göstər'}</button><button class="btn btn-red" data-a="pdel" data-id="${p.id}">${icon('trash', 16)}</button></div></div>`).join('') || '<div class="empty">Məhsul tapılmadı</div>';
}
ACT.pnew = () => pForm(null);
ACT.pedit = el => pForm(PL[el.dataset.id]);
ACT.ptoggle = async el => { const p = PL[el.dataset.id]; const { error } = await sb.from('sm_products').update({ is_active: !p.is_active }).eq('id', p.id); if (error) toast(error.message); loadP(); };
ACT.pdel = async el => {
  if (!confirm('Məhsul həmişəlik silinsin?')) return;
  const { error } = await sb.from('sm_products').delete().eq('id', el.dataset.id);
  toast(error ? error.message : 'Silindi'); loadP();
};
let FORM_IMGS = [];
function pForm(p) {
  FORM_IMGS = p ? [...(p.images || [])] : [];
  const v = k => esc(p && p[k] != null ? p[k] : '');
  modal(`<h2>${p ? 'Məhsulu redaktə et' : 'Yeni məhsul'}</h2><form class="form" id="pf" style="padding:0">
    <div class="field"><label>Ad *</label><input name="name" required value="${v('name')}"></div>
    <div class="calc"><b>Qiymət hesablayıcı</b><small>Satıcıdan aldığınız qiyməti və öz əlavə faizinizi yazın, satış qiyməti avtomatik çıxacaq. Alış qiyməti saxlanmır, müştəri görmür.</small>
    <div class="two"><div class="field"><label>Alış qiyməti (₼)</label><input id="c_cost" type="number" step="0.01" min="0" inputmode="decimal"></div>
    <div class="field"><label>Mənim faizim (%)</label><input id="c_pct" type="number" step="0.1" min="0" inputmode="decimal" value="10"></div></div>
    <div id="c_res" class="hint"></div></div>
    <div class="two"><div class="field"><label>Qiymət (₼) *</label><input name="price" type="number" step="0.01" min="0" required value="${v('price')}"></div>
    <div class="field"><label>Köhnə qiymət (endirim)</label><input name="old_price" type="number" step="0.01" min="0" value="${v('old_price')}"></div></div>
    <div class="two"><div class="field"><label>Kod (boş = avtomatik)</label><input name="code" value="${v('code')}"></div>
    <div class="field"><label>Kateqoriya</label><select name="category_id">${CATS.map(c => `<option value="${c.id}" ${p && p.category_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div></div>
    <div class="field"><label>Məkan (satıcı / yer)</label><input name="location" value="${v('location')}"></div>
    <div class="field"><label>Təsvir</label><textarea name="description" rows="4">${v('description')}</textarea></div>
    <div class="field"><label>Status</label><select name="status">${Object.entries(STATUS_LABEL).map(([k, t]) => `<option value="${k}" ${p && p.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <label class="cb"><input type="checkbox" name="is_premium" ${p && p.is_premium ? 'checked' : ''}> Premium məhsul</label>
    <label class="cb"><input type="checkbox" name="is_active" ${!p || p.is_active ? 'checked' : ''}> Saytda göstər</label>
    <div class="field"><label>Şəkillər (maks. 8)</label><div class="thumbs" id="thumbs"></div>
      <label class="btn btn-o" style="margin-top:8px">${icon('plus', 18)} Şəkil əlavə et<input type="file" id="pfile" accept="image/*" multiple hidden></label></div>
    <div id="pmsg"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Yadda saxla</button></div></form>`);
  drawThumbs();
  const cost = $('#c_cost'), pct = $('#c_pct'), pr = $('#pf [name=price]'), res = $('#c_res');
  const m2 = n => (Math.round(n * 100) / 100).toFixed(2);
  const info = () => { const c = parseFloat(cost.value), x = parseFloat(pr.value);
    if (!(c >= 0) || cost.value === '') { res.textContent = ''; return; }
    if (!(x >= 0)) { res.textContent = ''; return; }
    const gain = x - c; res.innerHTML = `Satış: <b>${m2(x)} ₼</b> · Qazancınız: <b>${m2(gain)} ₼</b>${c > 0 ? ` (${m2(gain / c * 100)}%)` : ''}`; };
  const calc = () => { const c = parseFloat(cost.value), k = parseFloat(pct.value) || 0;
    if (!(c >= 0) || cost.value === '') { res.textContent = ''; return; }
    pr.value = m2(c * (1 + k / 100)); info(); };
  cost.oninput = calc; pct.oninput = calc; pr.oninput = info;
  $('#pfile').onchange = async e => {
    const files = Array.from(e.target.files).slice(0, 8 - FORM_IMGS.length); if (!files.length) return;
    $('#pmsg').innerHTML = '<div class="hint">Şəkillər yüklənir…</div>';
    try { for (const f of files) FORM_IMGS.push(await upload(f)); $('#pmsg').innerHTML = ''; } catch (er) { $('#pmsg').innerHTML = `<div class="err">${esc(errMsg(er))}</div>`; }
    drawThumbs(); e.target.value = '';
  };
  $('#pf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    const row = { name: f.get('name').trim(), price: parseFloat(f.get('price')), old_price: f.get('old_price') ? parseFloat(f.get('old_price')) : null,
      category_id: parseInt(f.get('category_id')) || null, location: f.get('location').trim() || null, description: f.get('description').trim() || null,
      status: f.get('status'), is_premium: !!f.get('is_premium'), is_active: !!f.get('is_active'), images: FORM_IMGS };
    const code = f.get('code').trim(); if (code) row.code = code; else if (p) row.code = p.code;
    const { error } = p ? await sb.from('sm_products').update(row).eq('id', p.id) : await sb.from('sm_products').insert(row);
    if (error) { $('#pmsg').innerHTML = `<div class="err">${esc(/duplicate/i.test(error.message) ? 'Bu kod artıq istifadə olunub' : error.message)}</div>`; return; }
    closeModal(); toast('Yadda saxlandı'); loadP();
  };
}
function drawThumbs() {
  const b = $('#thumbs'); if (!b) return;
  b.innerHTML = FORM_IMGS.map((u, i) => `<div class="t"><img src="${esc(u)}"><button type="button" data-a="imgrm" data-i="${i}">${icon('x', 12)}</button>${i ? `<i data-a="imgfirst" data-i="${i}">↑ əsas</i>` : '<i>əsas</i>'}</div>`).join('') || '<small class="note">Şəkil yoxdur</small>';
}
ACT.imgrm = el => { FORM_IMGS.splice(+el.dataset.i, 1); drawThumbs(); };
ACT.imgfirst = el => { const [x] = FORM_IMGS.splice(+el.dataset.i, 1); FORM_IMGS.unshift(x); drawThumbs(); };
function compress(file, max = 1200) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const r = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(b => b ? res(b) : rej(new Error('Şəkil işlənmədi')), 'image/jpeg', 0.82); };
    img.onerror = () => rej(new Error('Şəkil oxunmadı')); img.src = url;
  });
}
async function upload(file) {
  const blob = await compress(file), path = `img/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await sb.storage.from('senmark').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw error;
  return sb.storage.from('senmark').getPublicUrl(path).data.publicUrl;
}

/* ---------- Sifarişlər ---------- */
function orderCard(o) {
  const items = (o.items || []).map(i => `${esc(i.name)} × ${i.qty} <small style="display:inline">(${esc(i.code)})</small>`).join('<br>');
  return `<div class="ac"><div class="h"><div class="grow"><b>№${o.order_no}</b> · ${o.source === 'shop' ? 'Mağaza' : 'Sayt'} <span class="statp st-${o.status}">${ORDER_LABEL[o.status]}</span>
    <small>${fmtDate(o.created_at)}</small></div><b style="color:var(--gd)">${fmt(o.total)}</b></div>
    <div style="margin-top:8px;font-size:14px">${esc(o.customer_name || 'Qonaq')}${o.customer_phone ? ` · <a href="https://wa.me/${o.customer_phone}" target="_blank" style="color:var(--g);font-weight:700">${showPhone(o.customer_phone)}</a>` : ''}</div>
    ${items ? `<div style="margin-top:6px;font-size:13.5px">${items}</div>` : ''}${o.note ? `<small>${esc(o.note)}</small>` : ''}
    ${o.sencoin_used > 0 ? `<small>Sencoin ilə ödəniş: ${fmtS(o.sencoin_used)}</small>` : ''}${o.bonus_sencoin > 0 ? `<small>Verilən bonus: ${fmtS(o.bonus_sencoin)}</small>` : ''}
    <div class="acts">${o.status === 'new' ? `<button class="btn btn-o" data-a="ost" data-id="${o.id}" data-s="confirmed">Təsdiqlə</button>` : ''}
    ${o.status !== 'completed' && o.status !== 'cancelled' ? `<button class="btn btn-g" data-a="ost" data-id="${o.id}" data-s="completed">Tamamla + bonus</button><button class="btn btn-red" data-a="ost" data-id="${o.id}" data-s="cancelled">Ləğv</button>` : ''}
    ${o.status === 'completed' || o.status === 'cancelled' ? `<button class="btn btn-grey" data-a="ost" data-id="${o.id}" data-s="new">Yenidən aç</button>` : ''}</div></div>`;
}
let ORDERS = [];
async function vOrders() {
  $('#pane').innerHTML = `<div class="tb"><select class="inp" id="of">${[['all', 'Hamısı'], ...Object.entries(ORDER_LABEL)].map(([k, t]) => `<option value="${k}" ${k === ORD_FILTER ? 'selected' : ''}>${t}</option>`).join('')}</select><button class="btn btn-grey" data-a="csv">CSV</button></div><div id="olist">${spin}</div>`;
  $('#of').onchange = e => { ORD_FILTER = e.target.value; loadO(); };
  loadO();
}
async function loadO() {
  let q = sb.from('sm_orders').select('*').order('created_at', { ascending: false }).limit(200);
  if (ORD_FILTER !== 'all') q = q.eq('status', ORD_FILTER);
  const { data, error } = await q; const box = $('#olist'); if (!box) return;
  if (error) { box.innerHTML = `<div class="err" style="margin:12px">${esc(error.message)}</div>`; return; }
  ORDERS = data || []; box.innerHTML = ORDERS.map(orderCard).join('') || '<div class="empty">Sifariş yoxdur</div>';
}
ACT.ost = async el => {
  const s = el.dataset.s;
  if (s === 'cancelled' && !confirm('Sifariş ləğv edilsin?')) return;
  const { error } = await sb.rpc('sm_set_order_status', { p_order: el.dataset.id, p_status: s });
  toast(error ? error.message : 'Status yeniləndi'); if (tab === 'orders') loadO(); else show();
};
ACT.csv = () => {
  const rows = [['№', 'Tarix', 'Mənbə', 'Status', 'Müştəri', 'Telefon', 'Məhsullar', 'Cəmi', 'Sencoin ödəniş', 'Bonus']];
  ORDERS.forEach(o => rows.push([o.order_no, fmtDate(o.created_at), o.source, ORDER_LABEL[o.status], o.customer_name || '', o.customer_phone || '', (o.items || []).map(i => `${i.name} x${i.qty}`).join('; '), o.total, o.sencoin_used, o.bonus_sencoin]));
  const csv = '\ufeff' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'senmark-sifarisler.csv'; a.click();
};

/* ---------- Mağaza satışı ---------- */
let SALE_CUST = null;
async function vSale() {
  SALE_CUST = null;
  $('#pane').innerHTML = `<div class="panel"><h3>Mağaza satışı</h3><p class="note">Müştərini kart nömrəsi, telefon və ya adla tapın. Məbləğ yazılanda bonus avtomatik hesablanır.</p>
    <div class="tb" style="padding:10px 0 0"><input class="inp" id="cs" placeholder="Kart / telefon / ad"><button class="btn btn-g" data-a="cfind">Tap</button>${'BarcodeDetector' in window ? `<button class="btn btn-grey" data-a="scan">${icon('scan', 18)}</button>` : ''}</div>
    <div id="cres"></div></div><div id="salebox"></div>`;
  $('#cs').onkeydown = e => { if (e.key === 'Enter') ACT.cfind(); };
}
ACT.cfind = async () => {
  const t = clean($('#cs').value); if (!t) return;
  const d = t.replace(/\D/g, '');
  let f = `first_name.ilike.%${t}%,last_name.ilike.%${t}%`;
  if (d.length >= 4) f += `,card_number.like.%${d}%,phone.like.%${d.replace(/^0/, '')}%`;
  const { data } = await sb.from('sm_profiles').select('*').or(f).limit(10);
  window.CR = {}; (data || []).forEach(c => CR[c.id] = c);
  $('#cres').innerHTML = (data || []).map(c => `<div class="li" style="padding:10px 0"><span class="grow"><b>${esc([c.first_name, c.last_name].join(' '))}</b><small>${showPhone(c.phone)} · ${showCard(c.card_number)}</small></span><span>${fmtS(c.sencoin)}</span><button class="btn btn-o" style="width:auto" data-a="cpick" data-id="${c.id}">Seç</button></div>`).join('')
    + `<button class="btn btn-grey" style="margin-top:10px" data-a="cnew">${icon('plus', 16)} Yeni müştəri / kart aç</button>`;
};
ACT.cpick = el => { SALE_CUST = CR[el.dataset.id]; saleForm(); };
ACT.cnew = () => modal(`<h2>Yeni müştəri</h2><form class="form" id="nf" style="padding:0"><div class="field"><label>Ad</label><input name="fn" required></div><div class="field"><label>Soyad</label><input name="ln" required></div>
  <div class="field"><label>Telefon</label><input name="ph" type="tel" required></div><div id="nmsg"></div><div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Yarat</button></div></form>`);
document.addEventListener('submit', async e => {
  if (e.target.id !== 'nf') return; e.preventDefault();
  const f = new FormData(e.target), ph = normPhone(f.get('ph'));
  if (!ph) { $('#nmsg').innerHTML = '<div class="err">Telefon düzgün deyil</div>'; return; }
  const { data, error } = await sb.from('sm_profiles').insert({ first_name: f.get('fn').trim(), last_name: f.get('ln').trim(), phone: ph, card_number: '0' }).select().single();
  if (error) { $('#nmsg').innerHTML = `<div class="err">${esc(/duplicate/i.test(error.message) ? 'Bu nömrə ilə müştəri artıq var' : error.message)}</div>`; return; }
  closeModal(); SALE_CUST = data; if (tab === 'sale') saleForm(); else show();
});
function saleForm() {
  const c = SALE_CUST;
  $('#salebox').innerHTML = `<div class="panel"><h3>${esc([c.first_name, c.last_name].join(' '))}</h3><p class="note">Kart: ${showCard(c.card_number)} · Balans: <b>${fmtS(c.sencoin)}</b> (≈ ${fmt(c.sencoin * S.sencoin_rate)})</p>
    <form class="form" id="sf" style="padding:10px 0 0"><div class="field"><label>Satış məbləği (₼)</label><input name="amt" id="amt" type="number" step="0.01" min="0.01" required></div>
    <div class="field"><label>Sencoin ilə ödəniş (maks. ${c.sencoin})</label><input name="use" id="use" type="number" step="0.01" min="0" max="${c.sencoin}" value="0"></div>
    <div class="field"><label>Qeyd</label><input name="note"></div><div class="hint" id="prev">Bonus: —</div><div id="smsg"></div><button class="btn btn-g btn-lg">Satışı qeyd et</button></form></div>`;
  const upd = () => { const a = parseFloat($('#amt').value) || 0, u = parseFloat($('#use').value) || 0; const cash = Math.max(a - u * S.sencoin_rate, 0); $('#prev').innerHTML = `Nağd hissə: <b>${fmt(cash)}</b> → bonus: <b>${fmtS(Math.round(cash * S.bonus_percent / 100 / S.sencoin_rate * 100) / 100)}</b>`; };
  $('#amt').oninput = upd; $('#use').oninput = upd;
  $('#sf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    const { data, error } = await sb.rpc('sm_shop_sale', { p_profile: c.id, p_amount: parseFloat(f.get('amt')), p_use_sencoin: parseFloat(f.get('use')) || 0, p_note: f.get('note') || null });
    if (error) { $('#smsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
    $('#salebox').innerHTML = `<div class="panel"><div class="okmsg">Satış №${data.order_no} qeyd edildi. Müştəriyə <b>${fmtS(data.bonus)}</b> bonus yazıldı.</div><button class="btn btn-g btn-lg" style="margin-top:12px" data-a="tab" data-k="sale">Yeni satış</button></div>`;
  };
}
let stream = null;
ACT.scan = async () => {
  modal(`<h2>QR skan</h2><video id="vid" playsinline muted></video><button class="btn btn-grey btn-lg" style="margin-top:10px" data-a="scanstop">Bağla</button>`);
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const v = $('#vid'); v.srcObject = stream; await v.play();
    const det = new BarcodeDetector({ formats: ['qr_code'] });
    const loop = async () => { if (!stream) return; try { const r = await det.detect(v); if (r[0]) { const val = r[0].rawValue; ACT.scanstop(); $('#cs').value = val; ACT.cfind(); return; } } catch (e) { /* davam */ } setTimeout(loop, 300); };
    loop();
  } catch (e) { toast('Kameraya icazə verilmədi'); ACT.scanstop(); }
};
ACT.scanstop = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; closeModal(); };

/* ---------- Müştərilər ---------- */
let CQ = '';
async function vCustomers() {
  $('#pane').innerHTML = `<div class="tb"><input class="inp" id="cq" placeholder="Kart / telefon / ad" value="${esc(CQ)}"><button class="btn btn-g" data-a="cnew">${icon('plus', 18)}</button></div><div id="clist">${spin}</div>`;
  $('#cq').oninput = e => { CQ = e.target.value; clearTimeout(vCustomers.t); vCustomers.t = setTimeout(loadC, 350); };
  loadC();
}
async function loadC() {
  let q = sb.from('sm_profiles').select('*').order('created_at', { ascending: false }).limit(100);
  const t = clean(CQ), d = t.replace(/\D/g, '');
  if (t) q = q.or(`first_name.ilike.%${t}%,last_name.ilike.%${t}%` + (d.length >= 4 ? `,card_number.like.%${d}%,phone.like.%${d.replace(/^0/, '')}%` : ''));
  const { data } = await q; const box = $('#clist'); if (!box) return;
  window.CR = {}; (data || []).forEach(c => CR[c.id] = c);
  box.innerHTML = (data || []).map(c => `<div class="ac"><div class="h"><div class="grow"><b>${esc([c.first_name, c.last_name].join(' ') || '—')}</b>${c.role === 'admin' ? ' <span class="chip order_only">Admin</span>' : ''}${c.user_id ? '' : ' <span class="chip sold_out">Hesabsız</span>'}<small>${showPhone(c.phone)} · ${showCard(c.card_number)}</small></div><b style="color:#7a5200">${fmtS(c.sencoin)}</b></div>
    <div class="acts"><button class="btn btn-o" data-a="chist" data-id="${c.id}">Tarixçə</button><button class="btn btn-grey" data-a="cadj" data-id="${c.id}">Balansı düzəlt</button>${c.user_id ? `<button class="btn btn-grey" data-a="cpw" data-id="${c.id}">Parolu dəyiş</button>` : ''}</div></div>`).join('') || '<div class="empty">Müştəri yoxdur</div>';
}
ACT.chist = async el => {
  const c = CR[el.dataset.id];
  const { data } = await sb.from('sm_bonus_tx').select('*').eq('profile_id', c.id).order('created_at', { ascending: false }).limit(50);
  modal(`<h2>${esc([c.first_name, c.last_name].join(' '))}</h2><div class="list" style="margin:0 0 10px">${(data || []).map(x => `<div class="li"><span class="grow">${esc(x.note || x.kind)}<small>${fmtDate(x.created_at)}</small></span><span class="${x.sencoin >= 0 ? 'plus' : 'minus'}">${x.sencoin >= 0 ? '+' : ''}${x.sencoin}</span></div>`).join('') || '<div class="li">Əməliyyat yoxdur</div>'}</div><button class="btn btn-grey btn-lg" data-a="close">Bağla</button>`);
};
ACT.cadj = el => {
  const c = CR[el.dataset.id];
  modal(`<h2>Balansı düzəlt</h2><form class="form" id="af" style="padding:0" data-id="${c.id}"><div class="hint">${esc([c.first_name, c.last_name].join(' '))} · hazırkı: ${fmtS(c.sencoin)}</div>
    <div class="field"><label>Sencoin (+ artırmaq, − azaltmaq)</label><input name="v" type="number" step="0.01" required></div><div class="field"><label>Səbəb</label><input name="n" required></div><div id="amsg"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Təsdiqlə</button></div></form>`);
};
ACT.cpw = el => {
  const c = CR[el.dataset.id];
  modal(`<h2>Parolu dəyiş</h2><form class="form" id="pf" style="padding:0" data-id="${c.id}"><div class="hint">${esc([c.first_name, c.last_name].join(' '))} · ${showPhone(c.phone)}</div>
    <div class="field"><label>Müvəqqəti parol (ən azı 6 simvol)</label><input name="p" type="text" minlength="6" required autocomplete="off"></div><div id="pmsg"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Dəyiş</button></div></form>`);
};
document.addEventListener('submit', async e => {
  if (e.target.id !== 'pf') return; e.preventDefault(); const f = new FormData(e.target);
  const { error } = await sb.rpc('sm_admin_set_password', { p_profile: e.target.dataset.id, p_password: f.get('p') });
  if (error) { $('#pmsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
  closeModal(); toast('Parol dəyişdi. Müştəriyə bildirin və Kabinetdə dəyişməsini deyin.');
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'af') return; e.preventDefault(); const f = new FormData(e.target);
  const { error } = await sb.rpc('sm_adjust_balance', { p_profile: e.target.dataset.id, p_sencoin: parseFloat(f.get('v')), p_note: f.get('n') });
  if (error) { $('#amsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
  closeModal(); toast('Balans yeniləndi'); loadC();
});

/* ---------- Bannerlər ---------- */
const LINKS = [['#/list/premium', 'Premium məhsullar'], ['#/places', 'Sevimli məkanlar'], ['#/cat/xidmetler', 'Xidmətlər'], ['#/list/sale', 'Endirimlər'], ['#/cabinet', 'Bonuslar / kabinet'], ['#/list/new', 'Yeni məhsullar'], ['#/cats', 'Kateqoriyalar']];
async function vBanners() {
  const { data } = await sb.from('sm_banners').select('*').order('sort');
  window.BN = {}; (data || []).forEach(b => BN[b.id] = b);
  $('#pane').innerHTML = `<div class="tb"><button class="btn btn-g" style="flex:1" data-a="bnew">${icon('plus', 18)} Yeni banner</button></div>` + (data || []).map(b => `<div class="ac"><div class="h"><div class="th" style="background:${esc(b.color)};color:#fff">${icon(b.icon || 'star', 26)}</div><div class="grow"><b>${esc(b.title)}</b><small>${esc(b.subtitle || '')} · sıra ${b.sort} ${b.is_active ? '' : '· gizli'}</small></div></div>
    <div class="acts"><button class="btn btn-o" data-a="bedit" data-id="${b.id}">Redaktə</button><button class="btn btn-red" data-a="bdel" data-id="${b.id}">${icon('trash', 16)}</button></div></div>`).join('');
}
ACT.bnew = () => bForm(null);
ACT.bedit = el => bForm(BN[el.dataset.id]);
ACT.bdel = async el => { if (!confirm('Banner silinsin?')) return; await sb.from('sm_banners').delete().eq('id', el.dataset.id); vBanners(); };
function bForm(b) {
  let img = b ? b.image_url : null; const v = k => esc(b && b[k] != null ? b[k] : '');
  modal(`<h2>${b ? 'Banneri redaktə et' : 'Yeni banner'}</h2><form class="form" id="bf" style="padding:0"><div class="field"><label>Başlıq</label><input name="title" required value="${v('title')}"></div><div class="field"><label>Alt yazı</label><input name="subtitle" value="${v('subtitle')}"></div>
    <div class="field"><label>Keçid</label><select name="link">${LINKS.map(([k, t]) => `<option value="${k}" ${b && b.link === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="two"><div class="field"><label>Rəng</label><input name="color" type="color" value="${b ? b.color : '#0a9a14'}" style="height:46px;padding:4px"></div><div class="field"><label>Sıra</label><input name="sort" type="number" value="${b ? b.sort : 10}"></div></div>
    <div class="field"><label>İkon</label><select name="icon">${['crown', 'pin', 'tools', 'percent', 'coin', 'gift', 'star', 'sparkle', 'home'].map(i => `<option ${b && b.icon === i ? 'selected' : ''}>${i}</option>`).join('')}</select></div>
    <div class="field"><label>Şəkil (istəyə bağlı)</label><div id="bimg" class="note">${img ? 'Şəkil var' : 'Yoxdur'}</div><label class="btn btn-o" style="margin-top:6px">Şəkil seç<input type="file" accept="image/*" id="bfile" hidden></label>${img ? '<button type="button" class="btn btn-grey" style="margin-top:6px" data-a="bimgrm">Şəkli sil</button>' : ''}</div>
    <label class="cb"><input type="checkbox" name="is_active" ${!b || b.is_active ? 'checked' : ''}> Aktiv</label><div id="bmsg"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Yadda saxla</button></div></form>`);
  ACT.bimgrm = () => { img = null; $('#bimg').textContent = 'Yoxdur'; };
  $('#bfile').onchange = async e => { try { $('#bimg').textContent = 'Yüklənir…'; img = await upload(e.target.files[0]); $('#bimg').textContent = 'Şəkil yükləndi'; } catch (er) { $('#bmsg').innerHTML = `<div class="err">${esc(errMsg(er))}</div>`; } };
  $('#bf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    const row = { title: f.get('title').trim(), subtitle: f.get('subtitle').trim(), link: f.get('link'), color: f.get('color'), sort: parseInt(f.get('sort')) || 0, icon: f.get('icon'), is_active: !!f.get('is_active'), image_url: img };
    const { error } = b ? await sb.from('sm_banners').update(row).eq('id', b.id) : await sb.from('sm_banners').insert(row);
    if (error) { $('#bmsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
    closeModal(); toast('Yadda saxlandı'); vBanners();
  };
}

/* ---------- Parametrlər ---------- */
async function vSettings() {
  const { data } = await sb.from('sm_settings').select('*'); const m = {}; (data || []).forEach(r => m[r.key] = r.value);
  const F = [['bonus_percent', 'Bonus faizi (%)', 'number'], ['sencoin_rate', '1 Sencoin neçə ₼', 'number'], ['whatsapp', 'WhatsApp nömrəsi (994 ilə, boşluqsuz)', 'text'], ['instagram', 'Instagram linki', 'text'], ['tiktok', 'TikTok linki', 'text'], ['email', 'E-poçt', 'text'], ['about', 'Haqqımızda mətni', 'area']];
  $('#pane').innerHTML = `<form class="form" id="setf">${F.map(([k, t, ty]) => `<div class="field"><label>${t}</label>${ty === 'area' ? `<textarea name="${k}" rows="6">${esc(m[k] || '')}</textarea>` : `<input name="${k}" ${ty === 'number' ? 'type="number" step="0.01" min="0"' : ''} value="${esc(m[k] || '')}">`}</div>`).join('')}
    <div class="hint">Bonus faizi və Sencoin dəyəri yalnız bundan sonrakı sifarişlərə təsir edir.</div><div id="setmsg"></div><button class="btn btn-g btn-lg">Yadda saxla</button></form>`;
  $('#setf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    const rows = F.map(([k]) => ({ key: k, value: String(f.get(k)).trim() }));
    const { error } = await sb.from('sm_settings').upsert(rows);
    $('#setmsg').innerHTML = error ? `<div class="err">${esc(error.message)}</div>` : '<div class="okmsg">Yadda saxlandı</div>';
    if (!error) await loadSettings();
  };
}

init();

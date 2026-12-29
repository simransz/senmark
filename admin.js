/* Senmark — Admin paneli */
const A = $('#app');
let CATS = [], tab = 'stats', ORD_FILTER = 'all', SUP = [], ROLE = 'user', TABS = [];
const ALL_TABS = [['mine', 'Panel', 'seller,warehouse'], ['stats', 'Panel', 'admin'], ['products', 'Məhsullar', 'admin,warehouse'], ['stock', 'Anbar', 'admin,warehouse'], ['orders', 'Sifarişlər', 'admin,seller,warehouse'], ['sale', 'Satış', 'admin,seller'], ['mycust', 'Müştərilərim', 'seller'], ['wallet', 'Balans', 'seller'], ['team', 'Komanda', 'seller'], ['sellers', 'Satıcılar', 'admin'], ['customers', 'Müştərilər', 'admin'], ['suppliers', 'Tərəfdaşlar', 'admin'], ['banners', 'Bannerlər', 'admin'], ['log', 'Jurnal', 'admin'], ['settings', 'Parametrlər', 'admin']];
const KINDS = { product: 'Məhsul', custom: 'Sifarişlə hazırlanan', property_sale: 'Əmlak (satış)', property_month: 'Əmlak (aylıq icarə)', property_day: 'Əmlak (günlük kirayə)', service: 'Xidmət', business: 'Biznes' };
const PKINDS = { shop: 'Mağaza', business: 'Biznes', service: 'Xidmət sahibi', property_owner: 'Əmlak sahibi', maker: 'Usta / istehsalçı' };
const KATTR = {
  custom: [['lead', 'Hazırlanma müddəti (məs: 5 gün)'], ['price_from', 'Qiymət «-dən» (hə / boş)']],
  property_sale: [['rooms', 'Otaq sayı'], ['area', 'Sahə (m²)'], ['floor', 'Mərtəbə'], ['address', 'Ünvan / rayon'], ['map', 'Xəritə linki']],
  property_month: [['rooms', 'Otaq sayı'], ['area', 'Sahə (m²)'], ['floor', 'Mərtəbə'], ['address', 'Ünvan / rayon'], ['deposit', 'Depozit (₼)'], ['map', 'Xəritə linki']],
  property_day: [['rooms', 'Otaq sayı'], ['beds', 'Çarpayı sayı'], ['guests', 'Maks. qonaq'], ['address', 'Ünvan / rayon'], ['checkin', 'Giriş saatı'], ['checkout', 'Çıxış saatı'], ['map', 'Xəritə linki']],
  service: [['hours', 'İş saatları'], ['address', 'Ünvan'], ['phone', 'Telefon'], ['price_from', 'Qiymət «-dən» (hə / boş)']],
  business: [['hours', 'İş saatları'], ['address', 'Ünvan'], ['phone', 'Telefon'], ['map', 'Xəritə linki']] };
const ORD_KIND_ST = { new: 'Yeni', confirmed: 'Təsdiqləndi', completed: 'Tamamlandı', cancelled: 'Ləğv edildi' };
const ROLE_LABEL = { admin: 'Admin', seller: 'Satıcı', warehouse: 'Anbardar', user: 'Müştəri' };
const START_TAB = { admin: 'stats', seller: 'mine', warehouse: 'mine' };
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
  const { data: role } = await sb.rpc('sm_my_role'); ROLE = role || 'user';
  if (!START_TAB[ROLE]) return loginView('Bu hesabın panelə girmək icazəsi yoxdur.');
  TABS = ALL_TABS.filter(t => t[2].split(',').includes(ROLE)); tab = START_TAB[ROLE];
  if (ROLE === 'admin' || ROLE === 'warehouse') { const { data } = await sb.from('sm_categories').select('*').order('sort'); CATS = data || []; }
  shell();
}
function loginView(msg = '') {
  A.innerHTML = `<div class="about-logo" style="padding-top:40px"><img src="logo.png" alt=""></div>
    <form class="form" id="lf"><h2 style="margin:0;text-align:center">Admin giriş</h2>${msg ? `<div class="err">${esc(msg)}</div>` : ''}
    <div class="field"><label>Telefon</label><input name="ph" type="tel" required placeholder="000 000 00 00"></div>
    <div class="field"><label>Parol</label><input name="pw" type="password" required></div>
    <label class="cb"><input type="checkbox" id="showpw"> Parolu göstər</label>
    <button class="btn btn-g btn-lg">Daxil ol</button>
    <a href="./" class="note" style="text-align:center">← Sayta qayıt</a></form>`;
  $('#showpw').onchange = e => { $('#lf').pw.type = e.target.checked ? 'text' : 'password'; };
  $('#lf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), ph = normPhone(f.get('ph'));
    if (!ph) return loginView('Nömrə düzgün deyil');
    const { error } = await sb.auth.signInWithPassword({ email: `${ph}@senmark.app`, password: f.get('pw') });
    if (error) return loginView('Telefon və ya parol yanlışdır');
    init();
  };
}
function shell() {
  A.innerHTML = `<div class="atop"><img src="logo-card.png" alt=""><h1>${ROLE_LABEL[ROLE]} paneli</h1><button data-a="site">Sayt</button><button data-a="out">Çıxış</button></div>
    <div class="atabs">${TABS.map(([k, t]) => `<button data-a="tab" data-k="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div><div id="pane"></div><div id="modal"></div>`;
  show();
}
ACT.site = () => { location.href = './'; };
ACT.out = async () => { await sb.auth.signOut(); loginView(); };
ACT.tab = el => { tab = el.dataset.k; $$('.atabs button').forEach(b => b.classList.toggle('on', b.dataset.k === tab)); show(); };
function show() {
  const f = { mine: vMine, stats: vStats, products: vProducts, stock: vStock, orders: vOrders, sale: vSale, mycust: vMyCust, wallet: vWallet, team: vTeam, sellers: vSellers, customers: vCustomers, suppliers: vSuppliers, banners: vBanners, log: vLog, settings: vSettings }[tab];
  $('#pane').innerHTML = spin; f().catch(e => { $('#pane').innerHTML = `<div class="err" style="margin:12px">${esc(errMsg(e))}</div>`; });
}
function modal(html) {
  const m = $('#modal'); m.innerHTML = `<div class="modal"><div class="sheet">${html}</div></div>`;
  m.firstChild.addEventListener('mousedown', e => { if (e.target === m.firstChild) closeModal(); });
}
const closeModal = () => { $('#modal').innerHTML = ''; };
ACT.close = closeModal;

/* ---------- Panel ---------- */
function trafficBlock(tr) {
  if (!tr) return '<div class="sec-title"><h2>Ən çox baxılan</h2></div><div class="list">' + ((window.STATS_TOP || []).map(p => `<div class="li"><span class="grow">${esc(p.name)}</span><span>${icon('eye', 16)} ${p.views}</span></div>`).join('') || '<div class="li">—</div>') + '</div>';
  const D = tr.days || [], today = D[0] && D[0].day === new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10) ? D[0] : { visitors: 0, hits: 0 };
  const lst = a => (a || []).map(p => `<div class="li"><span class="grow">${esc(p.name)}<small>${esc(p.code)} · ${p.uniq} nəfər</small></span><span>${icon('eye', 16)} ${p.views}</span></div>`).join('') || '<div class="li">—</div>';
  return `<div class="sec-title"><h2>Sayt trafiki</h2></div><div class="cards"><div class="stat"><small>Bu gün ziyarətçi</small><b>${today.visitors}</b><small>${today.hits} giriş</small></div><div class="stat"><small>Son 7 gün (cəmi ziyarət)</small><b>${D.slice(0, 7).reduce((a, x) => a + Number(x.visitors), 0)}</b></div></div>
    <div class="list">${D.map(x => `<div class="li"><span class="grow">${x.day.split('-').reverse().join('.')}</span><span>${x.visitors} nəfər · ${x.hits} giriş</span></div>`).join('') || '<div class="li">Hələ məlumat yoxdur</div>'}</div>
    <div class="hint" style="margin:6px 12px">Admin, satıcı və anbardar baxışları sayılmır.</div>
    <div class="sec-title"><h2>Ən çox baxılan məhsullar</h2></div>
    <div class="tabs2" style="display:flex;gap:6px;padding:0 12px 8px">${[['d1', 'Bu gün'], ['d7', '7 gün'], ['d30', '30 gün']].map(([k, tx]) => `<button class="btn ${k === 'd7' ? 'btn-g' : 'btn-o'}" data-a="trtab" data-k="${k}" style="width:auto;flex:1">${tx}</button>`).join('')}</div>
    <div class="list" id="trlist">${lst(tr.top.d7)}</div>`;
}
ACT.trtab = el => { const k = el.dataset.k, tr = window.TRAF; $$('[data-a=trtab]').forEach(b => b.className = 'btn ' + (b === el ? 'btn-g' : 'btn-o')); $('#trlist').innerHTML = (tr.top[k] || []).map(p => `<div class="li"><span class="grow">${esc(p.name)}<small>${esc(p.code)} · ${p.uniq} nəfər</small></span><span>${icon('eye', 16)} ${p.views}</span></div>`).join('') || '<div class="li">—</div>'; };
function profitBlock(pf, c) {
  if (!pf) return '';
  const P = pf.periods, net = x => Number(x.revenue) - Number(x.cost) - Number(x.comm) - Number(x.bonus), per = (t, x) => `<div class="stat"><small>${t} (${x.orders} sifariş)</small><b style="color:${net(x) >= 0 ? 'var(--gd)' : '#d0342c'}">${fmt(net(x))}</b><small>satış ${fmt(x.revenue)} − alış ${fmt(x.cost)} − satıcı ${fmt(x.comm)} − bonus ${fmt(x.bonus)}</small></div>`;
  const nc = Number(P.all.nocost);
  const owe = Number(pf.partners_owed) + Number(pf.sellers_owed);
  return `<div class="sec-title"><h2>Xalis qazancım</h2></div><div class="cards">${per('Bu gün', P.today)}${per('Bu ay', P.month)}${per('Ümumi', P.all)}
    <div class="stat"><small>Ödəməli olduğum cəmi</small><b>${fmt(owe)}</b><small>tərəfdaşlara ${fmt(pf.partners_owed)} · satıcılara ${fmt(pf.sellers_owed)}</small><a href="#" data-a="go" data-k="suppliers" style="color:var(--g);font-weight:800;font-size:13px">Tərəfdaşlar →</a></div></div>
    ${nc ? `<div class="hint" style="margin:0 12px 10px;background:#fff7dc">${nc} tamamlanmış sifarişdə alış qiyməti yazılmayıb, qazanc bu sifarişlər üçün tam məbləğ kimi görünür.</div>` : ''}
    <div class="hint" style="margin:0 12px 10px">Müştərilərin Sencoin öhdəliyi: <b>${fmt(pf.sencoin_liab)}</b> (ödənilmir, yalnız alışda istifadə olunur).</div>
    ${(pf.kinds || []).length ? `<div class="sec-title"><h2>Bu ay növlər üzrə</h2></div><div class="list">${pf.kinds.map(k => `<div class="li"><span class="grow"><b>${esc(KINDS[k.kind] || k.kind)}</b><small>${k.orders} sifariş · satış ${fmt(k.revenue)}</small></span><b>${fmt(k.profit)}</b></div>`).join('')}</div>` : ''}`;
}
async function vStats() {
  const [{ data: s, error }, { data: recent }, { data: d }] = await Promise.all([sb.rpc('sm_stats'), sb.from('sm_orders').select('*').order('created_at', { ascending: false }).limit(5), sb.rpc('sm_daily_sales', { p_days: 14 })]);
  const { data: pf } = await sb.rpc('sm_profit'); const { data: tr } = await sb.rpc('sm_traffic'); window.TRAF = tr; window.STATS_TOP = (typeof s !== 'undefined' && s && s.top_viewed) || []; window.RECENT = recent || [];
  if (error) throw error;
  const c = (t, v) => `<div class="stat"><small>${t}</small><b>${v}</b></div>`;
  const dd = d || { days: [] };
  const daily = `<div class="cards">${c('Bu gün satış (' + (dd.today_orders || 0) + ' sifariş)', fmt(dd.today_total))}${c('Ümumi satış (xalis qazanc yuxarıda)', fmt(dd.balance))}${c('Bu gün satıcı haqqı', fmt(dd.today_comm))}${c('Satıcılara borc', fmt(dd.sellers_owed))}</div>
    <div class="sec-title"><h2>Günlük satış</h2></div><div class="list">${(dd.days || []).map(x => `<div class="li"><span class="grow"><b>${x.day.split('-').reverse().join('.')}</b><small>${x.orders} sifariş · satıcı haqqı ${fmt(x.comm)}</small></span><b>${fmt(x.total)}</b></div>`).join('') || '<div class="li">Hələ satış yoxdur</div>'}</div>
    <div class="sec-title"><h2>Ümumi göstəricilər</h2></div>`;
  $('#pane').innerHTML = profitBlock(pf, c) + daily + `<div class="cards">${c('Yeni sifarişlər', s.orders_new)}${c('Bu gün sifariş', s.orders_today)}${c('Ümumi sifariş', s.orders_total)}${c('Aktiv məhsul', s.products)}
    ${c('Satış (ümumi)', fmt(s.revenue_total))}${c('Satış (bu ay)', fmt(s.revenue_month))}${c('Müştəri', s.customers)}${c('Verilmiş bonus', fmtS(s.sencoin_issued))}
    <div class="stat" style="grid-column:span 2"><small>Müştərilərdəki aktiv Sencoin (öhdəlik)</small><b>${fmtS(s.sencoin_balance)} ≈ ${fmt(s.sencoin_balance * S.sencoin_rate)}</b></div></div>
    <div class="sec-title"><h2>Son sifarişlər</h2></div>${(recent || []).map(orderCard).join('') || '<div class="empty">Sifariş yoxdur</div>'}
    ${trafficBlock(window.TRAF)}</div>`;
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
  const [{ data, error }, { data: cs }] = await Promise.all([q, ROLE === 'admin' ? sb.from('sm_product_costs').select('product_id,cost') : Promise.resolve({ data: [] })]); const box = $('#plist'); if (!box) return;
  if (error) { box.innerHTML = `<div class="err" style="margin:12px">${esc(error.message)}</div>`; return; }
  const COST = {}; (cs || []).forEach(c => COST[c.product_id] = c.cost);
  window.PL = {}; (data || []).forEach(p => PL[p.id] = p);
  box.innerHTML = (data || []).map(p => `<div class="ac"><div class="h"><div class="th">${p.images && p.images[0] ? `<img src="${esc(p.images[0])}">` : icon('image', 26)}</div>
    <div class="grow"><b>${esc(p.name)}</b><small>${esc(p.code)} · ${p.kind && p.kind !== 'product' ? '<b>' + esc(KINDS[p.kind] || p.kind) + '</b> · ' : ''}${esc(p.category ? p.category.name : '—')} · ${icon('eye', 12)} ${p.views}</small><b style="color:var(--gd)">${fmt(p.price)}</b>${COST[p.id] != null ? ` <small style="display:inline">· alış ${fmt(COST[p.id])} · qazanc <b>${fmt(p.price - COST[p.id])}</b></small>` : ''} <span class="chip ${p.status}">${STATUS_LABEL[p.status]}</span> ${p.kind && p.kind !== 'product' ? '' : `<span class="chip order_only">Qalıq: ${p.stock}</span>`}${p.is_active ? '' : ' <span class="chip sold_out">Gizli</span>'}${p.is_premium ? ' <span class="chip order_only">Premium</span>' : ''}</div></div>
    <div class="acts"><button class="btn btn-o" data-a="pedit" data-id="${p.id}">${icon('edit', 16)} Redaktə</button><button class="btn btn-grey" data-a="ptoggle" data-id="${p.id}">${p.is_active ? 'Gizlət' : 'Göstər'}</button><button class="btn btn-red" data-a="pdel" data-id="${p.id}">${icon('trash', 16)}</button></div></div>`).join('') || '<div class="empty">Məhsul tapılmadı</div>';
}
async function loadSup() { if (ROLE !== 'admin') { SUP = []; return; } const { data } = await sb.from('sm_suppliers').select('*').order('name'); SUP = data || []; }
ACT.pnew = async () => { await loadSup(); pForm(null, null); };
ACT.pedit = async el => { let p = PL[el.dataset.id]; if (!p || p.price == null) { p = (await sb.from('sm_products').select('*').eq('id', el.dataset.id).single()).data; PL[p.id] = p; } await loadSup(); const cr = ROLE === 'admin' ? (await sb.from('sm_product_costs').select('*').eq('product_id', p.id).maybeSingle()).data : null; pForm(p, cr); };
ACT.ptoggle = async el => { const p = PL[el.dataset.id]; const { error } = await sb.from('sm_products').update({ is_active: !p.is_active }).eq('id', p.id); if (error) toast(error.message); loadP(); };
ACT.pdel = async el => {
  if (!confirm('Məhsul həmişəlik silinsin?')) return;
  const { error } = await sb.from('sm_products').delete().eq('id', el.dataset.id);
  toast(error ? error.message : 'Silindi'); loadP();
};
let FORM_IMGS = [];
function pForm(p, cr) {
  FORM_IMGS = p ? [...(p.images || [])] : [];
  const v = k => esc(p && p[k] != null ? p[k] : '');
  const ADM = ROLE === 'admin';
  const pct0 = p && cr && cr.cost > 0 ? Math.round((p.price / cr.cost - 1) * 1000) / 10 : 10;
  modal(`<h2>${p ? 'Məhsulu redaktə et' : 'Yeni məhsul'}</h2><form class="form" id="pf2" style="padding:0">
    ${ADM ? `<div class="field"><label>Elanın növü</label><select name="kind" id="p_kind">${Object.entries(KINDS).map(([k, t]) => `<option value="${k}" ${(p ? p.kind : 'product') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>` : `<input type="hidden" name="kind" value="${p ? p.kind : 'product'}">`}
    <div class="field"><label>Ad *</label><input name="name" required value="${v('name')}"></div>
    <div id="p_attrs"></div>
    ${ADM ? `<div class="calc"><b>Alış və qiymət hesablayıcı</b><small>Mağazanı seçin və onun öz qiymətini yazın. Razılaşdığınız endirim avtomatik çıxılır, üstünə öz faizinizi qoyub satış qiymətini alırsınız. Alış qiyməti yalnız adminə görünür.</small>
    <div class="field"><label>Tərəfdaş (mağaza / sahib)</label><select id="c_sup" name="supplier_id"><option value="" data-d="0">— seçilməyib —</option>${SUP.filter(x => x.is_active || (cr && cr.supplier_id === x.id)).map(x => `<option value="${x.id}" data-d="${x.discount_pct}" ${cr && cr.supplier_id === x.id ? 'selected' : ''}>${esc(x.name)} (−${x.discount_pct}%)</option>`).join('')}</select></div>
    <div class="two"><div class="field"><label>Mağazanın öz qiyməti (₼)</label><input id="c_ret" name="supplier_price" type="number" step="0.01" min="0" inputmode="decimal" value="${cr && cr.supplier_price != null ? cr.supplier_price : ''}"></div>
    <div class="field"><label>Mənə alış qiyməti (₼)</label><input id="c_cost" name="cost" type="number" step="0.01" min="0" inputmode="decimal" value="${cr ? cr.cost : ''}"></div></div>
    <div class="two"><div class="field"><label>Mənim faizim (%)</label><input id="c_pct" type="number" step="0.1" min="0" inputmode="decimal" value="${pct0}"></div><div></div></div>
    <div id="c_res" class="hint"></div></div>` : ''}
    <div class="two"><div class="field"><label>Satış qiyməti (₼) *</label><input name="price" type="number" step="0.01" min="0" required value="${v('price')}"></div>
    <div class="field"><label>Köhnə qiymət (endirim)</label><input name="old_price" type="number" step="0.01" min="0" value="${v('old_price')}"></div></div>
    <div class="two"><div class="field"><label>Kod (boş = avtomatik)</label><input name="code" value="${v('code')}"></div>
    <div class="field"><label>Kateqoriya</label><select name="category_id">${CATS.map(c => `<option value="${c.id}" ${p && p.category_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div></div>
    <div class="field"><label>Məkan (satıcı / yer)</label><input name="location" value="${v('location')}"></div>
    <div class="field"><label>Təsvir</label><textarea name="description" rows="4">${v('description')}</textarea></div>
    <div id="p_stockbox"><div class="two"><div class="field"><label>Anbar qalığı (ədəd)</label><input name="stock" type="number" min="0" step="1" required value="${p ? p.stock : 1}"></div>
    <div class="field"><label>Status</label><select name="status">${Object.entries(STATUS_LABEL).map(([k, t]) => `<option value="${k}" ${p && p.status === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
    <div class="hint">Qalıq 0 olanda status avtomatik «Satılıb» olur, qalıq artanda «Mövcud». Xidmət və ya sifarişlə satılan məhsul üçün «Sifarişlə» seçin.</div></div>
    <label class="cb"><input type="checkbox" name="is_premium" ${p && p.is_premium ? 'checked' : ''}> Premium məhsul</label>
    <label class="cb"><input type="checkbox" name="is_active" ${!p || p.is_active ? 'checked' : ''}> Saytda göstər</label>
    <div class="field"><label>Şəkillər (maks. 8)</label><div class="thumbs" id="thumbs"></div>
      <label class="btn btn-o" style="margin-top:8px">${icon('plus', 18)} Şəkil əlavə et<input type="file" id="pfile" accept="image/*" multiple hidden></label></div>
    <div id="pmsg"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Yadda saxla</button></div></form>`);
  drawThumbs();
  const drawAttrs = () => {
    const k = ($('#p_kind') && $('#p_kind').value) || (p ? p.kind : 'product'), at = (p && p.attrs) || {}, L = KATTR[k] || [];
    $('#p_attrs').innerHTML = L.length ? `<div class="calc"><b>${esc(KINDS[k])} məlumatları</b>${L.map(([a, t]) => `<div class="field"><label>${t}</label><input name="at_${a}" value="${esc(at[a] != null ? at[a] : '')}"></div>`).join('')}<div class="hint">${k === 'property_day' ? 'Qiymət = bir gecənin qiyməti.' : k === 'property_month' ? 'Qiymət = aylıq icarə.' : k === 'custom' ? 'Qiymət = başlanğıc qiymət. Yekun məbləği sorğuda özünüz yazacaqsınız.' : ''}</div></div>` : '';
    $('#p_stockbox').style.display = k === 'product' ? '' : 'none'; $('#p_stockbox [name=stock]').required = k === 'product';
  };
  if ($('#p_kind')) $('#p_kind').onchange = drawAttrs; drawAttrs();
  if (ADM) {
  const sup = $('#c_sup'), ret = $('#c_ret'), cost = $('#c_cost'), pct = $('#c_pct'), pr = $('#pf2 [name=price]'), res = $('#c_res');
  const m2 = n => (Math.round(n * 100) / 100).toFixed(2);
  const disc = () => parseFloat(sup.selectedOptions[0] && sup.selectedOptions[0].dataset.d) || 0;
  const info = () => { const c = parseFloat(cost.value), x = parseFloat(pr.value);
    if (cost.value === '' || !(c >= 0) || !(x >= 0)) { res.textContent = ''; return; }
    const gain = x - c; res.innerHTML = `Alış: <b>${m2(c)} ₼</b> · Satış: <b>${m2(x)} ₼</b> · Qazancınız: <b>${m2(gain)} ₼</b>${c > 0 ? ` (${m2(gain / c * 100)}%)` : ''}`; };
  const toPrice = () => { const c = parseFloat(cost.value), k = parseFloat(pct.value) || 0;
    if (cost.value !== '' && c >= 0) pr.value = m2(c * (1 + k / 100)); info(); };
  const fromRet = () => { const r = parseFloat(ret.value);
    if (ret.value !== '' && r >= 0) { cost.value = m2(r * (1 - disc() / 100)); toPrice(); } else info(); };
  sup.onchange = fromRet; ret.oninput = fromRet; cost.oninput = toPrice; pct.oninput = toPrice; pr.oninput = info; info();
  }
  $('#pfile').onchange = async e => {
    const files = Array.from(e.target.files).slice(0, 8 - FORM_IMGS.length); if (!files.length) return;
    $('#pmsg').innerHTML = '<div class="hint">Şəkillər yüklənir…</div>';
    try { for (const f of files) FORM_IMGS.push(await upload(f)); $('#pmsg').innerHTML = ''; } catch (er) { $('#pmsg').innerHTML = `<div class="err">${esc(errMsg(er))}</div>`; }
    drawThumbs(); e.target.value = '';
  };
  $('#pf2').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    const row = { name: f.get('name').trim(), price: parseFloat(f.get('price')), old_price: f.get('old_price') ? parseFloat(f.get('old_price')) : null,
      category_id: parseInt(f.get('category_id')) || null, location: f.get('location').trim() || null, description: f.get('description').trim() || null,
      kind: f.get('kind') || 'product', status: f.get('status'), stock: Math.max(parseInt(f.get('stock')) || 0, 0), is_premium: !!f.get('is_premium'), is_active: !!f.get('is_active'), images: FORM_IMGS };
    if (row.kind !== 'product') { row.stock = 1; row.status = 'order_only'; }
    row.attrs = {}; (KATTR[row.kind] || []).forEach(([a]) => { const x = (f.get('at_' + a) || '').trim(); if (x) row.attrs[a] = x; });
    const code = f.get('code').trim(); if (code) row.code = code; else if (p) row.code = p.code;
    const r1 = p ? await sb.from('sm_products').update(row).eq('id', p.id).select('id').single() : await sb.from('sm_products').insert(row).select('id').single();
    if (r1.error) { $('#pmsg').innerHTML = `<div class="err">${esc(/duplicate/i.test(r1.error.message) ? 'Bu kod artıq istifadə olunub' : r1.error.message)}</div>`; return; }
    const pid = r1.data.id, cv = f.get('cost');
    if (!ADM) { /* anbardar alış qiymətinə toxunmur */ }
    else if (cv !== '' && cv != null) {
      const { error: e2 } = await sb.from('sm_product_costs').upsert({ product_id: pid, supplier_id: parseInt(f.get('supplier_id')) || null, supplier_price: f.get('supplier_price') !== '' ? parseFloat(f.get('supplier_price')) : null, cost: parseFloat(cv) });
      if (e2) { $('#pmsg').innerHTML = `<div class="err">Məhsul yadda qaldı, amma alış qiyməti yazılmadı: ${esc(e2.message)}</div>`; return; }
    } else if (p && cr) { await sb.from('sm_product_costs').delete().eq('product_id', pid); }
    closeModal(); toast('Yadda saxlandı'); if (tab === 'stock') loadS(); else loadP();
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
  return `<div class="ac"><div class="h"><div class="grow">${ROLE === 'admin' ? `<b>№${o.order_no}</b> · ` : ''}${o.source === 'shop' ? 'Mağaza' : o.source === 'request' ? (KINDS[o.kind] || 'Sorğu') : 'Sayt'} <span class="statp st-${o.status}">${ORDER_LABEL[o.status]}</span>
    <small>${fmtDate(o.created_at)}</small></div><b style="color:var(--gd)">${fmt(o.total)}</b></div>
    <div style="margin-top:8px;font-size:14px">${esc(o.customer_name || 'Qonaq')}${o.customer_phone ? ` · <a href="https://wa.me/${o.customer_phone}" target="_blank" style="color:var(--g);font-weight:700">${showPhone(o.customer_phone)}</a>` : ''}</div>
    ${items ? `<div style="margin-top:6px;font-size:13.5px">${items}</div>` : ''}${o.date_from ? `<div class="hint" style="margin-top:6px">📅 ${o.date_from.split('-').reverse().join('.')} → ${o.date_to.split('-').reverse().join('.')}</div>` : ''}${detTxt(o)}${o.note ? `<small>${esc(o.note)}</small>` : ''}
    ${o.staff_name ? `<small>Qeyd edən: ${esc(o.staff_name)}</small>` : ''}
    ${o.sencoin_used > 0 ? `<small>Sencoin ilə ödəniş: ${fmtS(o.sencoin_used)}</small>` : ''}${o.bonus_sencoin > 0 ? `<small>Verilən bonus: ${fmtS(o.bonus_sencoin)}</small>` : ''}
    ${!['admin','seller'].includes(ROLE) ? '' : `<div class="acts">${o.status === 'new' ? `<button class="btn btn-o" data-a="ost" data-id="${o.id}" data-s="confirmed">Təsdiqlə</button>` : ''}
    ${o.status !== 'completed' && o.status !== 'cancelled' ? `<button class="btn btn-g" data-a="ost" data-id="${o.id}" data-s="completed">Tamamla + bonus</button><button class="btn btn-red" data-a="ost" data-id="${o.id}" data-s="cancelled">Ləğv</button>` : ''}
    ${ROLE === 'admin' && o.status !== 'completed' && o.status !== 'cancelled' ? `<button class="btn btn-grey" data-a="omoney" data-id="${o.id}">₼ Məbləğ / alış</button>` : ''}
    ${ROLE === 'admin' && (o.status === 'completed' || o.status === 'cancelled') ? `<button class="btn btn-grey" data-a="ost" data-id="${o.id}" data-s="new">Yenidən aç</button>` : ''}</div>`}</div>`;
}
const DET_L = { name: 'Ad', note: 'Qeyd', size: 'Ölçü', color: 'Rəng', budget: 'Büdcə', deadline: 'Tarix', guests: 'Qonaq sayı', rooms: 'Otaq', slot: 'Vaxt', time: 'Vaxt', what: 'Nə lazımdır', contact: 'Əlaqə' };
const detTxt = o => { const d = o.details || {}; const k = Object.keys(d).filter(x => d[x] !== '' && d[x] != null && !['date_from', 'date_to'].includes(x)); return k.length ? `<div style="margin-top:6px;font-size:13.5px;background:#f6f6f2;border-radius:8px;padding:8px">${k.map(x => `<b>${esc(DET_L[x] || x)}:</b> ${esc(d[x])}`).join('<br>')}</div>` : ''; };
ACT.omoney = el => {
  const o = (window.ORDERS || []).find(x => x.id === el.dataset.id) || (window.RECENT || []).find(x => x.id === el.dataset.id); if (!o) return;
  loadSup().then(() => {
    modal(`<h2>Məbləğ və alış</h2><p class="note">${esc(o.customer_name || '')} · ${esc((o.items || []).map(i => i.name).join(', '))}</p><form class="form" id="omf" style="padding:0">
      <div class="field"><label>Müştəridən alınacaq yekun məbləğ (₼)</label><input name="t" type="number" step="0.01" min="0" required inputmode="decimal" value="${o.total}"></div>
      <div class="field"><label>Tərəfdaşa ödəniləcək (alış) məbləği (₼)</label><input name="c" type="number" step="0.01" min="0" inputmode="decimal" value="${o.manual_cost != null ? o.manual_cost : ''}"></div>
      <div class="field"><label>Tərəfdaş</label><select name="s"><option value="">— seçilməyib —</option>${SUP.map(x => `<option value="${x.id}" ${o.manual_supplier === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
      <div class="hint">Alış boş qalsa, məhsulda yazılmış alış qiyməti istifadə olunur. Sifarişlə hazırlanan işlərdə burada razılaşdığınız qiyməti yazın.</div><div id="omm"></div>
      <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Yadda saxla</button></div></form>`);
    $('#omf').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target), c = f.get('c');
      const { error } = await sb.rpc('sm_admin_set_order_money', { p_order: o.id, p_total: parseFloat(f.get('t')), p_cost: c === '' ? null : parseFloat(c), p_supplier: parseInt(f.get('s')) || null });
      if (error) { $('#omm').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; } closeModal(); toast('Yadda saxlandı'); if (tab === 'orders') loadO(); else show(); };
  });
};
let ORDERS = [];
async function vOrders() {
  $('#pane').innerHTML = `<div class="tb"><select class="inp" id="of">${[['all', 'Hamısı'], ...Object.entries(ORDER_LABEL)].map(([k, t]) => `<option value="${k}" ${k === ORD_FILTER ? 'selected' : ''}>${t}</option>`).join('')}</select>${ROLE === 'admin' ? '<button class="btn btn-grey" data-a="csv">CSV</button>' : ''}</div><div id="olist">${spin}</div>`;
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
let SALE_CUST = null, SALE_ITEMS = [];
ACT.ipadd = el => { const x = IPR[el.dataset.id]; const e = SALE_ITEMS.find(i => i.id === x.id); if (e) e.qty++; else SALE_ITEMS.push({ id: x.id, name: x.name, price: Number(x.price), qty: 1 }); $('#ipres').innerHTML = ''; $('#ipq').value = ''; DRAW_IT(); };
ACT.ipdel = el => { SALE_ITEMS.splice(+el.dataset.i, 1); DRAW_IT(); };
async function vSale() {
  SALE_CUST = null; await loadSup();
  $('#pane').innerHTML = `<div class="panel"><h3>Mağaza satışı</h3><p class="note">${ROLE === 'seller' ? 'Öz müştərilərinizi ad, telefon və ya kartla tapın. Başqasını tapmaq üçün tam telefon və ya kart nömrəsini yazın.' : 'Müştərini kart nömrəsi, telefon və ya adla tapın. Yeni müştəridirsə, kart yaradın.'}</p>
    <div class="tb" style="padding:10px 0 0"><input class="inp" id="cs" placeholder="Kart / telefon / ad"><button class="btn btn-g" data-a="cfind">Tap</button><button class="btn btn-grey" data-a="scan" title="QR skan">${icon('scan', 18)}</button></div>
    <button class="btn btn-o btn-lg" style="margin-top:10px" data-a="cnew">${icon('plus', 16)} Yeni müştəri (kart aç)</button>
    <div id="cres"></div></div><div id="salebox"></div>`;
  $('#cs').onkeydown = e => { if (e.key === 'Enter') ACT.cfind(); };
  showCust(null);
}
const custRow = c => `<div class="li" style="padding:10px 0"><span class="grow"><b>${esc([c.first_name, c.last_name].join(' '))}</b><small>${showPhone(c.phone)} · ${showCard(c.card_number)}</small>${c.free ? '<small style="color:#b07a00">Sərbəst müştəri · satışda sizə bağlanacaq</small>' : ''}</span><span>${fmtS(c.sencoin)}</span><button class="btn btn-o" style="width:auto" data-a="cpick" data-id="${c.id}">Seç</button></div>`;
async function showCust(t) {
  const box = $('#cres'); if (!box) return;
  let rows = [], extra = '';
  if (ROLE === 'seller') {
    const { data, error } = await sb.rpc('sm_seller_find', { p_q: t || '' });
    if (error) { box.innerHTML = `<div class="err" style="margin-top:10px">${esc(error.message)}</div>`; return; }
    rows = [...(data.mine || []), ...(data.free || [])];
    if (data.taken && !rows.length) extra = '<div class="hint" style="margin-top:10px">Bu müştəri başqa satıcıya aiddir.</div>';
  } else {
    let q = sb.from('sm_profiles').select('*').limit(10);
    if (t) { const d = t.replace(/\D/g, ''); let f = `first_name.ilike.%${t}%,last_name.ilike.%${t}%`; if (d.length >= 4) f += `,card_number.like.%${d}%,phone.like.%${d.replace(/^0/, '')}%`; q = q.or(f); }
    else q = q.order('created_at', { ascending: false }).limit(6);
    rows = (await q).data || [];
  }
  window.CR = {}; rows.forEach(c => CR[c.id] = c);
  const miss = t ? `<div class="hint" style="margin-top:10px">«${esc(t)}» tapılmadı. ${ROLE === 'seller' ? 'Başqa müştərini tapmaq üçün tam telefon və ya kart nömrəsini yazın. ' : ''}Yeni müştəri kimi yarada bilərsiniz.</div>` : '';
  box.innerHTML = (t ? '' : `<div class="sec-title" style="padding:12px 0 0"><h2 style="font-size:15px">${ROLE === 'seller' ? 'Müştərilərim' : 'Son müştərilər'}</h2></div>`)
    + (rows.map(custRow).join('') || extra || miss);
}
ACT.cfind = () => { const t = clean($('#cs').value); showCust(t || null); };
ACT.cpick = el => { SALE_CUST = CR[el.dataset.id]; saleForm(); };
ACT.cnew = () => {
  const t = (($('#cs') && $('#cs').value) || '').trim(), isNum = /^[\d\s+()-]{7,}$/.test(t);
  const parts = isNum ? [] : t.split(/\s+/).filter(Boolean);
  modal(`<h2>Yeni müştəri</h2><form class="form" id="nf" style="padding:0"><div class="field"><label>Ad</label><input name="fn" required value="${esc(parts[0] || '')}"></div><div class="field"><label>Soyad</label><input name="ln" required value="${esc(parts.slice(1).join(' '))}"></div>
  <div class="field"><label>Telefon</label><input name="ph" type="tel" required inputmode="tel" placeholder="000 000 00 00" value="${isNum ? esc(t) : ''}"></div><div class="hint">Kart nömrəsi avtomatik verilir. Müştəri sonra bu nömrə ilə saytda qeydiyyatdan keçsə, kartı və balansı özünə bağlanır.</div><div id="nmsg"></div><div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Yarat və satışa keç</button></div></form>`);
};
document.addEventListener('submit', async e => {
  if (e.target.id !== 'nf') return; e.preventDefault();
  const f = new FormData(e.target), ph = normPhone(f.get('ph'));
  if (!ph) { $('#nmsg').innerHTML = '<div class="err">Telefon düzgün deyil</div>'; return; }
  const { data, error } = await sb.rpc('sm_create_customer', { p_first: f.get('fn').trim(), p_last: f.get('ln').trim(), p_phone: ph });
  if (error) { $('#nmsg').innerHTML = `<div class="err">${esc(/duplicate/i.test(error.message) ? 'Bu nömrə ilə müştəri artıq var. Tam nömrə ilə axtarın.' : error.message)}</div>`; return; }
  closeModal(); SALE_CUST = data; if (tab === 'sale') saleForm(); else show();
});
function saleForm() {
  const c = SALE_CUST, bal = Number(c.sencoin) || 0, rate = S.sencoin_rate, pct = S.bonus_percent;
  $('#cres').innerHTML = '';
  $('#salebox').innerHTML = `<div class="panel"><div class="h" style="display:flex;gap:8px;align-items:center"><div class="grow"><h3 style="margin:0">${esc([c.first_name, c.last_name].join(' '))}</h3><p class="note" style="margin:4px 0 0">${showPhone(c.phone)} · Kart: ${showCard(c.card_number)}</p></div><button class="btn btn-grey" style="width:auto" data-a="tab" data-k="sale">Dəyiş</button></div>
    <div class="hint" style="margin-top:10px">Balans: <b>${fmtS(bal)}</b> (≈ ${fmt(bal * rate)})</div>
    <form class="form" id="sf" style="padding:10px 0 0">
    <div class="field"><label>Məhsul / xidmət (alış qiyməti bilinsin deyə)</label><input class="inp" id="ipq" placeholder="Ad və ya kod ilə axtar"><div id="ipres"></div><div id="ipsel"></div></div>
    <div class="field"><label>Satış məbləği (₼)</label><input name="amt" id="amt" type="number" step="0.01" min="0.01" required inputmode="decimal"></div>
    ${ROLE === 'admin' ? `<div id="mcost" class="two"><div class="field"><label>Alış məbləği (₼) <small>məhsul seçilməyibsə</small></label><input name="mc" type="number" step="0.01" min="0" inputmode="decimal"></div><div class="field"><label>Tərəfdaş</label><select name="ms"><option value="">—</option>${SUP.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></div></div>` : ''}
    ${bal > 0 ? `<div class="field"><label>Sencoin ilə ödəniş (maks. ${bal})</label><div class="tb" style="padding:0"><input name="use" id="use" class="inp" type="number" step="0.01" min="0" max="${bal}" value="0" inputmode="decimal"><button type="button" class="btn btn-grey" style="width:auto" data-a="useall">Hamısı</button></div></div>` : '<input type="hidden" name="use" id="use" value="0">'}
    <div class="field"><label>Qeyd</label><input name="note"></div><div class="hint" id="prev">Məbləği yazın</div><div id="smsg"></div><button class="btn btn-g btn-lg">Satışı qeyd et</button></form></div>`;
  SALE_ITEMS = [];
  const drawIt = () => { $('#ipsel').innerHTML = SALE_ITEMS.map((x, i) => `<div class="li" style="padding:6px 0"><span class="grow"><b>${esc(x.name)}</b><small>${fmt(x.price)}</small></span><input type="number" min="1" max="999" value="${x.qty}" data-i="${i}" class="inp ipq" style="width:64px"><button type="button" class="btn btn-red" style="width:auto" data-a="ipdel" data-i="${i}">×</button></div>`).join('');
    if (SALE_ITEMS.length) { $('#amt').value = Math.round(SALE_ITEMS.reduce((a, x) => a + x.price * x.qty, 0) * 100) / 100; if ($('#mcost')) $('#mcost').style.display = 'none'; } else if ($('#mcost')) $('#mcost').style.display = '';
    $$('.ipq').forEach(i => i.onchange = () => { SALE_ITEMS[+i.dataset.i].qty = Math.max(parseInt(i.value) || 1, 1); drawIt(); }); upd(); };
  window.DRAW_IT = drawIt;
  let ipt; $('#ipq').oninput = e => { clearTimeout(ipt); ipt = setTimeout(async () => { const t = clean(e.target.value); if (t.length < 2) { $('#ipres').innerHTML = ''; return; }
    const { data } = await sb.from('sm_products').select('id,code,name,price').or(`name.ilike.%${t}%,code.ilike.%${t}%`).limit(6); window.IPR = {}; (data || []).forEach(x => IPR[x.id] = x);
    $('#ipres').innerHTML = (data || []).map(x => `<div class="li" style="padding:6px 0"><span class="grow">${esc(x.name)} <small style="display:inline">${esc(x.code)} · ${fmt(x.price)}</small></span><button type="button" class="btn btn-o" style="width:auto" data-a="ipadd" data-id="${x.id}">+</button></div>`).join('') || '<small>Tapılmadı</small>'; }, 300); };
  const calc = () => { const a = parseFloat($('#amt').value) || 0; let u = parseFloat($('#use').value) || 0; const maxU = Math.min(bal, a / rate); if (u > maxU) u = maxU;
    const cash = Math.max(a - u * rate, 0), bonus = Math.round(cash * pct / 100 / rate * 100) / 100; return { a, u, cash, bonus }; };
  const upd = () => { const { a, u, cash, bonus } = calc();
    $('#prev').innerHTML = a > 0 ? `Müştəri ödəyir: <b>${fmt(cash)}</b>${u > 0 ? ` + ${fmtS(u)}` : ''}<br>Yazılacaq bonus: <b>${fmtS(bonus)}</b> · yeni balans: <b>${fmtS(bal - u + bonus)}</b>` : 'Məbləği yazın'; };
  $('#amt').oninput = upd; $('#use').oninput = upd; window.SALE_UPD = upd;
  $('#sf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), { a, u, bonus } = calc();
    const btn = e.target.querySelector('button.btn-g'); btn.disabled = true;
    const mc = f.get('mc');
    const { data, error } = await sb.rpc('sm_shop_sale', { p_profile: c.id, p_amount: a, p_use_sencoin: u, p_note: f.get('note') || null, p_items: SALE_ITEMS.map(x => ({ id: x.id, qty: x.qty })), p_cost: mc ? parseFloat(mc) : null, p_supplier: parseInt(f.get('ms')) || null });
    if (error) { btn.disabled = false; $('#smsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
    $('#salebox').innerHTML = `<div class="panel"><div class="okmsg">Satış qeyd edildi.${ROLE === 'admin' ? ' (№' + data.order_no + ')' : ''}<br>${esc([c.first_name, c.last_name].join(' '))}: <b>${fmt(a)}</b>${u > 0 ? ` (o cümlədən ${fmtS(u)} ilə)` : ''}<br>Bonus: <b>${fmtS(data.bonus)}</b> · yeni balans: <b>${fmtS(bal - u + Number(data.bonus))}</b></div><button class="btn btn-g btn-lg" style="margin-top:12px" data-a="tab" data-k="sale">Yeni satış</button></div>`;
  };
}
ACT.useall = () => { const a = parseFloat($('#amt').value) || 0, u = $('#use'), max = parseFloat(u.max) || 0; u.value = Math.round(Math.min(max, a ? a / S.sencoin_rate : max) * 100) / 100; if (window.SALE_UPD) SALE_UPD(); };
let stream = null;
ACT.scan = async () => {
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices) return toast('Bu brauzer QR oxumur. Chrome-da açın və ya kart nömrəsini yazın');
  modal(`<h2>QR skan</h2><video id="vid" playsinline muted></video><button class="btn btn-grey btn-lg" style="margin-top:10px" data-a="scanstop">Bağla</button>`);
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const v = $('#vid'); v.srcObject = stream; await v.play();
    const det = new BarcodeDetector({ formats: ['qr_code'] });
    const loop = async () => { if (!stream) return; try { const r = await det.detect(v); if (r[0]) { const val = r[0].rawValue; ACT.scanstop(); if (tab === 'customers') { CQ = val; vCustomers(); } else { $('#cs').value = val; ACT.cfind(); } return; } } catch (e) { /* davam */ } setTimeout(loop, 300); };
    loop();
  } catch (e) { toast('Kameraya icazə verilmədi'); ACT.scanstop(); }
};
ACT.scanstop = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; closeModal(); };

/* ---------- Müştərilər ---------- */
let CQ = '';
async function vCustomers() {
  $('#pane').innerHTML = `<div class="tb"><input class="inp" id="cq" placeholder="Kart / telefon / ad" value="${esc(CQ)}"><button class="btn btn-grey" data-a="scan" title="QR skan">${icon('scan', 18)}</button><button class="btn btn-g" data-a="cnew">${icon('plus', 18)}</button></div><div id="clist">${spin}</div>`;
  $('#cq').oninput = e => { CQ = e.target.value; clearTimeout(vCustomers.t); vCustomers.t = setTimeout(loadC, 350); };
  loadC();
}
async function loadC() {
  let q = sb.from('sm_profiles').select('*').order('created_at', { ascending: false }).limit(100);
  const t = clean(CQ), d = t.replace(/\D/g, '');
  if (t) q = q.or(`first_name.ilike.%${t}%,last_name.ilike.%${t}%` + (d.length >= 4 ? `,card_number.like.%${d}%,phone.like.%${d.replace(/^0/, '')}%` : ''));
  const [{ data }, { data: sl }] = await Promise.all([q, sb.from('sm_profiles').select('id,first_name,last_name,phone').eq('role', 'seller')]); const box = $('#clist'); if (!box) return;
  window.CR = {}; (data || []).forEach(c => CR[c.id] = c); window.SELL = sl || [];
  const sname = id => { const p = SELL.find(x => x.id === id); return p ? ([p.first_name, p.last_name].join(' ').trim() || p.phone) : ''; };
  const sline = c => { if (!c.seller_id || c.role !== 'user') return ''; const left = c.seller_until ? Math.ceil((new Date(c.seller_until) - Date.now()) / 864e5) : 0; return `<small>Satıcı: <b>${esc(sname(c.seller_id) || '—')}</b> · ${left > 0 ? left + ' gün qalıb' : 'müddət bitib'}</small>`; };
  box.innerHTML = (data || []).map(c => `<div class="ac"><div class="h"><div class="grow"><b>${esc([c.first_name, c.last_name].join(' ') || '—')}</b>${c.role && c.role !== 'user' ? ` <span class="chip order_only">${ROLE_LABEL[c.role] || c.role}</span>` : ''}${c.user_id ? '' : ' <span class="chip sold_out">Hesabsız</span>'}<small>${showPhone(c.phone)} · ${showCard(c.card_number)}</small>${sline(c)}</div><b style="color:#7a5200">${fmtS(c.sencoin)}</b></div>
    <div class="acts g2"><button class="btn btn-o" data-a="chist" data-id="${c.id}">Tarixçə</button><button class="btn btn-grey" data-a="cadj" data-id="${c.id}">Balansı düzəlt</button>${c.user_id ? `<button class="btn btn-grey" data-a="cpw" data-id="${c.id}">Parolu dəyiş</button><button class="btn btn-grey" data-a="crole" data-id="${c.id}">Rol</button>` : ''}${c.role === 'user' ? `<button class="btn btn-grey" data-a="cseller" data-id="${c.id}">Satıcı təyin et</button>` : ''}</div></div>`).join('') || '<div class="empty">Müştəri yoxdur</div>';
}
ACT.chist = async el => {
  const c = CR[el.dataset.id];
  const { data } = await sb.from('sm_bonus_tx').select('*').eq('profile_id', c.id).order('created_at', { ascending: false }).limit(50);
  modal(`<h2>${esc([c.first_name, c.last_name].join(' '))}</h2><div class="list" style="margin:0 0 10px">${(data || []).map(x => `<div class="li"><span class="grow">${esc(x.note || x.kind)}<small>${fmtDate(x.created_at)}${x.staff_name ? ' · ' + esc(x.staff_name) : ''}</small></span><span class="${x.sencoin >= 0 ? 'plus' : 'minus'}">${x.sencoin >= 0 ? '+' : ''}${x.sencoin}</span></div>`).join('') || '<div class="li">Əməliyyat yoxdur</div>'}</div><button class="btn btn-grey btn-lg" data-a="close">Bağla</button>`);
};
ACT.cadj = el => {
  const c = CR[el.dataset.id], cur = Number(c.sencoin) || 0;
  modal(`<h2>Balansı düzəlt</h2><form class="form" id="af" style="padding:0" data-id="${c.id}"><div class="hint">${esc([c.first_name, c.last_name].join(' '))} · hazırkı: <b>${fmtS(cur)}</b> ≈ ${fmt(cur * S.sencoin_rate)}</div>
    <div class="seg"><label><input type="radio" name="d" value="1" checked><span>+ Artır</span></label><label><input type="radio" name="d" value="-1"><span>− Azalt</span></label></div>
    <div class="field"><label>Neçə Sencoin?</label><input name="v" id="av" type="number" step="0.01" min="0.01" required inputmode="decimal"></div>
    <div class="chips">${['Texniki səhv', 'Yoxlama', 'Hədiyyə', 'Geri qaytarma', 'Cərimə'].map(t => `<button type="button" class="chip order_only" data-a="anote" data-t="${t}">${t}</button>`).join('')}</div>
    <div class="field"><label>Səbəb</label><input name="n" id="an" required></div><div class="hint" id="apv"></div><div id="amsg"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Təsdiqlə</button></div></form>`);
  const upd = () => { const v = parseFloat($('#av').value), d = parseFloat($('#af [name=d]:checked').value);
    $('#apv').innerHTML = v > 0 ? `Yeni balans: <b>${fmtS(cur + d * v)}</b>` : ''; };
  $('#af').addEventListener('input', upd); $('#af').addEventListener('change', upd);
  window.ACUR = cur;
};
ACT.cseller = el => {
  const c = CR[el.dataset.id];
  modal(`<h2>Müştərinin satıcısı</h2><form class="form" id="csf" style="padding:0" data-id="${c.id}"><div class="hint">${esc([c.first_name, c.last_name].join(' '))} · ${showPhone(c.phone)}</div>
    <div class="field"><label>Satıcı</label><select name="s"><option value="">— bağlı deyil —</option>${(window.SELL || []).map(p => `<option value="${p.id}" ${c.seller_id === p.id ? 'selected' : ''}>${esc([p.first_name, p.last_name].join(' ').trim() || p.phone)}</option>`).join('')}</select></div>
    <div class="hint">Satıcı təyin edəndə müddət 1 ay başlayır, ilk sifarişdən sonra qaydalar işləyir.</div><div id="csmsg"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Yadda saxla</button></div></form>`);
};
document.addEventListener('submit', async e => {
  if (e.target.id !== 'csf') return; e.preventDefault();
  const { error } = await sb.rpc('sm_admin_set_customer_seller', { p_profile: e.target.dataset.id, p_seller: new FormData(e.target).get('s') || null });
  if (error) { $('#csmsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
  closeModal(); toast('Yadda saxlandı'); loadC();
});
ACT.anote = el => { $('#an').value = el.dataset.t; };
ACT.crole = el => {
  const c = CR[el.dataset.id];
  modal(`<h2>Rol təyin et</h2><form class="form" id="rf" style="padding:0" data-id="${c.id}"><div class="hint">${esc([c.first_name, c.last_name].join(' '))} · ${showPhone(c.phone)}</div>
    <div class="field"><label>Rol</label><select name="r">${[['user', 'Müştəri (adi)'], ['seller', 'Satıcı: satış, bonus, sifarişlərə baxış'], ['warehouse', 'Anbardar: yalnız anbar'], ['admin', 'Admin: hər şey']].map(([k, t]) => `<option value="${k}" ${c.role === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div id="rmsg"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Yadda saxla</button></div></form>`);
};
document.addEventListener('submit', async e => {
  if (e.target.id !== 'rf') return; e.preventDefault(); const f = new FormData(e.target);
  const { error } = await sb.rpc('sm_admin_set_role', { p_profile: e.target.dataset.id, p_role: f.get('r') });
  if (error) { $('#rmsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
  closeModal(); toast('Rol dəyişdi'); loadC();
});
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
  const d = parseFloat(f.get('d')), v = Math.abs(parseFloat(f.get('v')));
  if (d < 0 && v > window.ACUR) { $('#amsg').innerHTML = `<div class="err">Balansdan çox azalda bilməzsiniz (hazırkı: ${fmtS(window.ACUR)})</div>`; return; }
  const { error } = await sb.rpc('sm_adjust_balance', { p_profile: e.target.dataset.id, p_sencoin: d * v, p_note: f.get('n') });
  if (error) { $('#amsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
  closeModal(); toast('Balans yeniləndi'); loadC();
});

/* ---------- Anbar ---------- */
let SQ = '';
let SF = 'all', SDATA = [];
async function vStock() {
  $('#pane').innerHTML = `<div class="tb"><input class="inp" id="sq" placeholder="Axtar: ad / kod" value="${esc(SQ)}">${ROLE === 'admin' || ROLE === 'warehouse' ? `<button class="btn btn-g" data-a="pnew">${icon('plus', 18)} Yeni</button>` : ''}</div>
    <div id="ssum"></div><div class="chips lf" id="sflt"></div><div id="slist">${spin}</div>`;
  $('#sq').oninput = e => { SQ = e.target.value; clearTimeout(vStock.t); vStock.t = setTimeout(loadS, 350); };
  loadS();
}
async function loadS() {
  let q = sb.from('sm_products').select('id,code,name,stock,status,images,is_active').eq('kind', 'product').order('name').limit(500);
  const t = clean(SQ); if (t) q = q.or(`name.ilike.%${t}%,code.ilike.%${t}%`);
  const { data, error } = await q; const box = $('#slist'); if (!box) return;
  if (error) { box.innerHTML = `<div class="err" style="margin:12px">${esc(error.message)}</div>`; return; }
  SDATA = data || []; drawS();
}
const sLow = p => p.status !== 'order_only' && p.stock > 0 && p.stock <= 2, sOut = p => p.status !== 'order_only' && p.stock <= 0;
function drawS() {
  const box = $('#slist'); if (!box) return;
  const all = SDATA, low = all.filter(sLow).length, out = all.filter(sOut).length;
  $('#ssum').innerHTML = `<div class="cards" style="padding-bottom:0"><div class="stat"><small>Cəmi məhsul</small><b>${all.length}</b></div><div class="stat"><small>Ümumi qalıq (ədəd)</small><b>${all.reduce((a, p) => a + (p.stock || 0), 0)}</b></div><div class="stat"><small>Az qalıb</small><b style="color:#d98a00">${low}</b></div><div class="stat"><small>Qurtarıb</small><b style="color:#d0342c">${out}</b></div></div>`;
  $('#sflt').innerHTML = [['all', 'Hamısı'], ['low', 'Az qalıb'], ['out', 'Qurtarıb'], ['ok', 'Mövcud']].map(([k, t]) => `<button class="chip ${SF === k ? 'on' : ''}" data-a="sflt" data-k="${k}">${t}</button>`).join('');
  let list = all.filter(p => SF === 'all' || (SF === 'low' && sLow(p)) || (SF === 'out' && sOut(p)) || (SF === 'ok' && p.stock > 2));
  list = list.slice().sort((a, b) => (a.stock - b.stock) || a.name.localeCompare(b.name));
  box.innerHTML = list.map(p => `<div class="ac" id="sc_${p.id}"><div class="h"><div class="th">${p.images && p.images[0] ? `<img src="${esc(p.images[0])}">` : icon('image', 26)}</div>
    <div class="grow"><b>${esc(p.name)}</b><small>${esc(p.code)} · <span class="chip ${p.status}">${STATUS_LABEL[p.status]}</span>${p.is_active ? '' : ' <span class="chip sold_out">Gizli</span>'}</small>${sLow(p) ? '<small class="low">Az qalıb</small>' : sOut(p) ? '<small class="low">Qurtarıb</small>' : ''}</div>
    <div style="text-align:right"><small style="display:block">Qalıq</small><b style="font-size:26px">${p.stock}</b></div></div>
    <div class="stk"><button class="btn btn-grey" data-a="sminus" data-id="${p.id}">−</button><input class="inp" type="number" min="0" step="1" id="st_${p.id}" value="${p.stock}" data-orig="${p.stock}"><button class="btn btn-grey" data-a="splus" data-id="${p.id}">+</button><button class="btn btn-g" data-a="ssave" data-id="${p.id}">Yadda saxla</button></div>
    <div class="acts g3"><button class="btn btn-grey" data-a="sadd" data-id="${p.id}" data-n="5">+5</button><button class="btn btn-grey" data-a="sadd" data-id="${p.id}" data-n="10">+10</button><button class="btn btn-o" data-a="pedit" data-id="${p.id}">Redaktə</button></div></div>`).join('') || '<div class="empty">Məhsul tapılmadı</div>';
  window.PL = window.PL || {}; all.forEach(p => { PL[p.id] = Object.assign(PL[p.id] || {}, p); });
}
ACT.sflt = el => { SF = el.dataset.k; drawS(); };
ACT.sadd = el => { const i = $('#st_' + el.dataset.id); i.value = (parseInt(i.value) || 0) + parseInt(el.dataset.n); };
ACT.sminus = el => { const i = $('#st_' + el.dataset.id); i.value = Math.max((parseInt(i.value) || 0) - 1, 0); };
ACT.splus = el => { const i = $('#st_' + el.dataset.id); i.value = (parseInt(i.value) || 0) + 1; };
ACT.ssave = async el => {
  const { error } = await sb.rpc('sm_set_stock', { p_product: el.dataset.id, p_qty: parseInt($('#st_' + el.dataset.id).value) || 0 });
  toast(error ? error.message : 'Qalıq yadda saxlandı'); if (!error) loadS();
};

/* ---------- Mağazalar (təchizatçılar) ---------- */
async function vSuppliers() {
  await loadSup(); window.SP = {}; SUP.forEach(x => SP[x.id] = x);
  const { data: bal } = await sb.rpc('sm_partner_balances'); const B = {}; (bal || []).forEach(x => B[x.id] = x);
  const { data: cs } = await sb.from('sm_product_costs').select('supplier_id');
  const cnt = {}; (cs || []).forEach(c => { if (c.supplier_id) cnt[c.supplier_id] = (cnt[c.supplier_id] || 0) + 1; });
  const list = SUP.slice().sort((a, b) => ((B[b.id] || {}).owed || 0) - ((B[a.id] || {}).owed || 0) || a.name.localeCompare(b.name));
  const owedAll = (bal || []).reduce((a, x) => a + Number(x.owed), 0);
  $('#pane').innerHTML = `<div style="padding:12px 12px 0"><button class="btn btn-g btn-lg" data-a="snew" style="width:100%">${icon('plus', 20)} Yeni tərəfdaş əlavə et</button></div>
    <div class="cards" style="margin-top:10px"><div class="stat" style="grid-column:span 2"><small>Tərəfdaşlara ödəməli olduğum cəmi</small><b style="color:${owedAll > 0 ? '#d0342c' : 'var(--gd)'}">${fmt(owedAll)}</b></div></div>
    <div class="hint" style="margin:0 12px 10px">Tərəfdaş: mağaza, biznes, xidmət və ya əmlak sahibi. Razılaşdığınız endirimi bir dəfə yazın. Müştəridən pulu siz yığırsınız, sifariş tamamlananda tərəfdaşın payı borc kimi yazılır. Ödəyəndə «Ödədim» düyməsini basın.</div>`
    + list.map(x => { const b = B[x.id] || { bought: 0, paid: 0, owed: 0 }; return `<div class="ac"><div class="h"><div class="grow"><b style="font-size:16px">${esc(x.name)}</b> <span class="chip order_only">${esc(PKINDS[x.kind] || 'Mağaza')}</span>${x.is_active ? '' : ' <span class="chip sold_out">Passiv</span>'}${x.phone ? `<small><a href="tel:+${x.phone.replace(/\D/g, '')}" style="color:var(--g);font-weight:700">${esc(x.phone)}</a></small>` : ''}${x.note ? `<small>${esc(x.note)}</small>` : ''}</div>
      <div style="text-align:right"><small style="display:block">Endirim</small><b style="color:var(--gd);font-size:20px">${x.discount_pct}%</b></div></div>
      <div class="kv"><div><small>Elan / məhsul</small><b>${cnt[x.id] || 0}</b></div><div><small>Cəmi alış</small><b>${fmt(b.bought)}</b></div><div><small>Ödənilib</small><b>${fmt(b.paid)}</b></div><div><small>Borcum</small><b style="color:${b.owed > 0 ? '#d0342c' : 'var(--gd)'}">${fmt(b.owed)}</b></div></div>
      <div class="acts g3"><button class="btn btn-g" data-a="spay" data-id="${x.id}" data-owed="${b.owed}">Ödədim</button><button class="btn btn-o" data-a="phist" data-id="${x.id}">Tarixçə</button><button class="btn btn-o" data-a="sedit" data-id="${x.id}">${icon('edit', 16)}</button></div></div>`; }).join('')
    || '<div class="empty">Hələ tərəfdaş yoxdur. Yuxarıdakı düymə ilə birincini əlavə edin.</div>';
}
ACT.spay = el => {
  const x = SP[el.dataset.id], owed = Math.max(Number(el.dataset.owed) || 0, 0);
  modal(`<h2>${esc(x.name)} — ödəniş</h2><p class="note">Hazırkı borc: <b>${fmt(owed)}</b></p><form class="form" id="spf" style="padding:0"><div class="field"><label>Ödədiyim məbləğ (₼)</label><input name="a" type="number" step="0.01" min="0.01" required inputmode="decimal" value="${owed || ''}"></div><div class="field"><label>Qeyd</label><input name="n"></div><div id="spm"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Ödənişi qeyd et</button></div></form>`);
  $('#spf').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target);
    const { error } = await sb.rpc('sm_partner_pay', { p_supplier: x.id, p_amount: parseFloat(f.get('a')), p_note: f.get('n') || null });
    if (error) { $('#spm').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; } closeModal(); toast('Ödəniş qeyd edildi'); vSuppliers(); };
};
ACT.phist = async el => {
  const x = SP[el.dataset.id]; const { data, error } = await sb.rpc('sm_partner_history', { p_supplier: x.id });
  if (error) { toast(error.message); return; }
  const d = s2 => fmtDate(s2);
  modal(`<h2>${esc(x.name)}</h2><div class="sec-title" style="padding:0"><h2 style="font-size:15px">Borc yazılanlar</h2></div><div class="list">${(data.lines || []).map(l => `<div class="li"><span class="grow"><b>№${l.order_no}</b><small>${l.at ? d(l.at) : ''} · ${esc(KINDS[l.kind] || '')}</small></span><b>+${fmt(l.amount)}</b></div>`).join('') || '<div class="li">Yoxdur</div>'}</div>
    <div class="sec-title" style="padding:0"><h2 style="font-size:15px">Ödənişlər</h2></div><div class="list">${(data.pays || []).map(l => `<div class="li"><span class="grow"><b>${d(l.at)}</b><small>${esc(l.paid_by || '')}${l.note ? ' · ' + esc(l.note) : ''}</small></span><b>−${fmt(l.amount)}</b></div>`).join('') || '<div class="li">Yoxdur</div>'}</div><button class="btn btn-grey btn-lg" data-a="close" style="margin-top:10px">Bağla</button>`);
};
ACT.snew = () => sForm(null);
ACT.sedit = el => sForm(SP[el.dataset.id]);
ACT.sdel = async el => {
  if (!confirm('Mağaza silinsin? Məhsulların alış qiymətləri qalacaq, sadəcə mağaza bağlantısı itəcək.')) return;
  const { error } = await sb.from('sm_suppliers').delete().eq('id', el.dataset.id); toast(error ? error.message : 'Silindi'); vSuppliers();
};
function sForm(x) {
  const v = k => esc(x && x[k] != null ? x[k] : '');
  modal(`<h2>${x ? 'Tərəfdaşı redaktə et' : 'Yeni tərəfdaş'}</h2><form class="form" id="supf" style="padding:0"><div class="field"><label>Növ</label><select name="kind">${Object.entries(PKINDS).map(([k, t]) => `<option value="${k}" ${(x ? x.kind : 'shop') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="field"><label>Adı *</label><input name="name" required value="${v('name')}"></div>
    <div class="field"><label>Razılaşdırılmış endirim (%) *</label><input name="d" id="s_d" type="number" step="0.01" min="0" max="100" required value="${x ? x.discount_pct : ''}"></div>
    <div class="calc"><small>Faizi bilmirsinizsə nümunə yazın: mağaza 15 ₼-ə satır, sizə 10 ₼-ə verir.</small>
    <div class="two"><div class="field"><label>Sahibin qiyməti</label><input id="s_a" type="number" step="0.01" min="0" inputmode="decimal"></div><div class="field"><label>Mənə verdiyi qiymət</label><input id="s_b" type="number" step="0.01" min="0" inputmode="decimal"></div></div><div class="hint" id="s_r">Endirim: —</div></div>
    <div class="field"><label>Telefon</label><input name="phone" value="${v('phone')}"></div><div class="field"><label>Qeyd</label><input name="note" value="${v('note')}"></div>
    <label class="cb"><input type="checkbox" name="is_active" ${!x || x.is_active ? 'checked' : ''}> Aktiv</label><div id="smsg2"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Yadda saxla</button></div></form>`);
  const calc = () => { const a = parseFloat($('#s_a').value), b = parseFloat($('#s_b').value);
    if (a > 0 && b >= 0 && b <= a) { const d = Math.round((1 - b / a) * 10000) / 100; $('#s_d').value = d; $('#s_r').innerHTML = `Endirim: <b>${d}%</b>`; } };
  $('#s_a').oninput = calc; $('#s_b').oninput = calc;
  $('#supf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    const row = { kind: f.get('kind') || 'shop', name: f.get('name').trim(), discount_pct: parseFloat(f.get('d')) || 0, phone: f.get('phone').trim() || null, note: f.get('note').trim() || null, is_active: !!f.get('is_active') };
    const { error } = x ? await sb.from('sm_suppliers').update(row).eq('id', x.id) : await sb.from('sm_suppliers').insert(row);
    if (error) { $('#smsg2').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
    closeModal(); toast('Yadda saxlandı'); vSuppliers();
  };
}

/* ---------- Jurnal ---------- */
let LQ = '';
const LCAT = { sales: ['Satışlar', '#1a7a54', ['Mağaza satışı']], orders: ['Sifarişlər', '#1b6fb5', ['Sifariş statusu']],
  products: ['Məhsul / anbar', '#d98a00', ['Yeni məhsul', 'Məhsul silindi', 'Məhsul göstərildi', 'Məhsul gizlədildi', 'Qiymət dəyişdi', 'Anbar qalığı']],
  customers: ['Müştəri / balans', '#6a3fb5', ['Yeni müştəri kartı', 'Balans düzəlişi']],
  sellers: ['Satıcı / ödəniş', '#8a5a00', ['Satıcı faizi', 'Satıcıya ödəniş', 'Pul çıxarma sorğusu', 'Referal əlavə edildi', 'Ödəniş sorğusu rədd edildi']],
  access: ['Rol / parol', '#d0342c', ['Rol dəyişdi', 'Parol dəyişdi']] };
const LF = { cat: 'all', who: '', days: 0, n: 100 };
const lcatOf = a => Object.keys(LCAT).find(k => LCAT[k][2].includes(a)) || 'orders';
const LWORD = { new: 'Yeni', confirmed: 'Təsdiqləndi', completed: 'Tamamlandı', cancelled: 'Ləğv edildi', seller: 'Satıcı', warehouse: 'Anbardar', admin: 'Admin', user: 'Müştəri' };
const lTr = t => String(t || '').replace(/→ (new|confirmed|completed|cancelled|seller|warehouse|admin|user)$/, (m, w) => '→ ' + LWORD[w]);
async function vLog() {
  $('#pane').innerHTML = `<div class="tb"><input class="inp" id="lq" placeholder="Axtar: şəxs / əməliyyat / məbləğ" value="${esc(LQ)}"></div>
    <div class="chips lf"><button class="chip ${LF.cat === 'all' ? 'on' : ''}" data-a="lcat" data-k="all">Hamısı</button>${Object.entries(LCAT).map(([k, v]) => `<button class="chip ${LF.cat === k ? 'on' : ''}" data-a="lcat" data-k="${k}"><i style="background:${v[1]}"></i>${v[0]}</button>`).join('')}</div>
    <div class="tb" style="padding-top:0"><select class="inp" id="lwho"><option value="">Bütün şəxslər</option></select><select class="inp" id="ldays">${[[0, 'Bütün vaxt'], [1, 'Bu gün'], [7, 'Son 7 gün'], [30, 'Son 30 gün']].map(([d, t]) => `<option value="${d}" ${LF.days === d ? 'selected' : ''}>${t}</option>`).join('')}</select><button class="btn btn-grey" data-a="lcsv">CSV</button></div>
    <div id="llist">${spin}</div>`;
  $('#lq').oninput = e => { LQ = e.target.value; LF.n = 100; clearTimeout(vLog.t); vLog.t = setTimeout(loadL, 350); };
  $('#lwho').onchange = e => { LF.who = e.target.value; LF.n = 100; loadL(); };
  $('#ldays').onchange = e => { LF.days = +e.target.value; LF.n = 100; loadL(); };
  const { data: names } = await sb.from('sm_audit').select('actor_name').order('at', { ascending: false }).limit(500);
  const u = [...new Set((names || []).map(x => x.actor_name).filter(Boolean))];
  const w = $('#lwho'); if (w) w.innerHTML = '<option value="">Bütün şəxslər</option>' + u.map(n => `<option ${n === LF.who ? 'selected' : ''}>${esc(n)}</option>`).join('');
  loadL();
}
ACT.lcat = el => { LF.cat = el.dataset.k; LF.n = 100; vLog(); };
ACT.lmore = () => { LF.n += 100; loadL(); };
async function lQuery(limit) {
  let q = sb.from('sm_audit').select('*').order('at', { ascending: false }).limit(limit);
  if (LF.cat !== 'all') q = q.in('action', LCAT[LF.cat][2]);
  if (LF.who) q = q.eq('actor_name', LF.who);
  if (LF.days) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (LF.days - 1)); q = q.gte('at', d.toISOString()); }
  const t = clean(LQ); if (t) q = q.or(`actor_name.ilike.%${t}%,action.ilike.%${t}%,details.ilike.%${t}%`);
  return q;
}
async function loadL() {
  const { data, error } = await lQuery(LF.n); const box = $('#llist'); if (!box) return;
  if (error) { box.innerHTML = `<div class="err" style="margin:12px">${esc(error.message)}</div>`; return; }
  const day = x => new Date(x.at).toLocaleDateString('en-GB', { timeZone: 'Asia/Baku', day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.');
  const hm = x => new Date(x.at).toLocaleTimeString('en-GB', { timeZone: 'Asia/Baku', hour: '2-digit', minute: '2-digit', hour12: false });
  const today = new Date().toLocaleDateString('en-GB', { timeZone: 'Asia/Baku', day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.');
  let last = '', html = '';
  (data || []).forEach(x => { const d = day(x); if (d !== last) { last = d; html += `<div class="ldate">${d === today ? 'Bu gün · ' : ''}${d}</div>`; }
    const c = LCAT[lcatOf(x.action)];
    html += `<div class="li lrow" style="border-left:4px solid ${c[1]}"><span class="grow"><b>${esc(x.action)}</b><small>${esc(lTr(x.details))}</small><small><span class="who">${esc(x.actor_name || 'Sistem')}</span> · ${hm(x)}</small></span></div>`; });
  box.innerHTML = `<div class="hint" style="margin:0 12px 8px">${(data || []).length} əməliyyat göstərilir</div><div class="list">${html || '<div class="li">Qeyd tapılmadı</div>'}</div>`
    + ((data || []).length >= LF.n ? '<div style="padding:12px"><button class="btn btn-o btn-lg" style="width:100%" data-a="lmore">Daha çox göstər</button></div>' : '');
}
ACT.lcsv = async () => {
  const { data } = await lQuery(2000); const rows = [['Tarix', 'Şəxs', 'Əməliyyat', 'Təfərrüat']];
  (data || []).forEach(x => rows.push([fmtDate(x.at), x.actor_name || '', x.action, lTr(x.details)]));
  const csv = '\ufeff' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'jurnal.csv'; a.click();
};

/* ---------- Bannerlər ---------- */
const LINKS = [['#/list/premium', 'Premium məhsullar'], ['#/places', 'Sevimli məkanlar'], ['#/cat/xidmetler', 'Xidmətlər'], ['#/list/sale', 'Endirimlər'], ['#/cabinet', 'Bonuslar / kabinet'], ['#/list/new', 'Yeni məhsullar'], ['#/cats', 'Kateqoriyalar']];
const BN_ICONS = [['crown', 'Premium'], ['pin', 'Məkan'], ['tools', 'Xidmət'], ['percent', 'Endirim'], ['coin', 'Bonus'], ['gift', 'Hədiyyə'], ['star', 'Ulduz'], ['sparkle', 'Yenilik'], ['home', 'Ev']];
const BN_COLORS = ['#0a7d12', '#14573c', '#1a7a54', '#d98a00', '#1b6fb5', '#d0342c', '#8a5a00', '#6a3fb5', '#222222'];
const bnLinkName = l => (LINKS.find(x => x[0] === l) || [0, l || '—'])[1];
const bnPrev = b => `<div class="bprev"><a class="banner" style="background-color:${esc(b.color || '#0a9a14')};${b.image_url ? `background-image:linear-gradient(90deg,rgba(0,0,0,.45),rgba(0,0,0,.05)),url('${esc(b.image_url)}')` : `background-image:linear-gradient(135deg,${esc(b.color || '#0a9a14')},rgba(0,0,0,.28))`}"><h3>${esc(b.title || 'Başlıq')}</h3><p>${esc(b.subtitle || '')}</p><span class="b-ic">${icon(b.icon || 'star', 44)}</span></a></div>`;
async function vBanners() {
  const { data } = await sb.from('sm_banners').select('*').order('sort');
  window.BNL = data || []; window.BN = {}; BNL.forEach(b => BN[b.id] = b);
  $('#pane').innerHTML = `<div style="padding:12px 12px 0"><button class="btn btn-g btn-lg" data-a="bnew" style="width:100%">${icon('plus', 20)} Yeni banner əlavə et</button></div>
    <div class="hint" style="margin:10px 12px">Banner saytın ana səhifəsində yuxarıda sürüşən böyük kartdır. Sıranı ↑ ↓ düymələri ilə dəyişin. Gizlədilən banner saytda görünmür.</div>`
    + BNL.map((b, i) => `<div class="ac">${bnPrev(b)}
      <div style="display:flex;align-items:center;gap:8px;margin-top:8px"><span class="chip ${b.is_active ? 'available' : 'sold_out'}">${b.is_active ? 'Aktiv' : 'Gizli'}</span><small style="display:inline">Keçid: ${esc(bnLinkName(b.link))} · sıra ${i + 1}</small></div>
      <div class="acts g3"><button class="btn btn-grey" data-a="bup" data-id="${b.id}" ${i === 0 ? 'disabled' : ''}>↑ Yuxarı</button><button class="btn btn-grey" data-a="bdown" data-id="${b.id}" ${i === BNL.length - 1 ? 'disabled' : ''}>↓ Aşağı</button><button class="btn btn-grey" data-a="btog" data-id="${b.id}">${b.is_active ? 'Gizlət' : 'Göstər'}</button></div>
      <div class="acts g2"><button class="btn btn-o" data-a="bedit" data-id="${b.id}">${icon('edit', 16)} Redaktə</button><button class="btn btn-red" data-a="bdel" data-id="${b.id}">${icon('trash', 16)} Sil</button></div></div>`).join('')
    || '<div class="empty">Banner yoxdur. Yuxarıdakı düymə ilə əlavə edin.</div>';
}
ACT.bnew = () => bForm(null);
ACT.bedit = el => bForm(BN[el.dataset.id]);
ACT.bdel = async el => { if (!confirm('Banner silinsin?')) return; const { error } = await sb.from('sm_banners').delete().eq('id', el.dataset.id); toast(error ? error.message : 'Silindi'); vBanners(); };
ACT.btog = async el => { const b = BN[el.dataset.id]; const { error } = await sb.from('sm_banners').update({ is_active: !b.is_active }).eq('id', b.id); toast(error ? error.message : (b.is_active ? 'Gizlədildi' : 'Göstərildi')); vBanners(); };
async function bMove(id, d) {
  const arr = BNL.slice(), i = arr.findIndex(x => String(x.id) === String(id)), k = i + d; if (k < 0 || k >= arr.length) return;
  [arr[i], arr[k]] = [arr[k], arr[i]];
  const res = await Promise.all(arr.map((b, n) => (b.sort !== (n + 1) * 10 ? sb.from('sm_banners').update({ sort: (n + 1) * 10 }).eq('id', b.id) : null)).filter(Boolean));
  const er = res.find(r => r.error); if (er) toast(er.error.message); vBanners();
}
ACT.bup = el => bMove(el.dataset.id, -1);
ACT.bdown = el => bMove(el.dataset.id, 1);
function bForm(b) {
  let img = b ? b.image_url : null; const v = k => esc(b && b[k] != null ? b[k] : '');
  const known = b ? LINKS.some(x => x[0] === b.link) : true;
  const cur = { color: b ? b.color : '#0a7d12', icon: b ? (b.icon || 'star') : 'star' };
  modal(`<h2>${b ? 'Banneri redaktə et' : 'Yeni banner'}</h2><div id="bpv"></div>
    <form class="form" id="bf" style="padding:0"><div class="field"><label>Başlıq *</label><input name="title" required maxlength="40" value="${v('title')}" placeholder="məs. Yeni il endirimləri"></div>
    <div class="field"><label>Alt yazı</label><input name="subtitle" maxlength="60" value="${v('subtitle')}" placeholder="məs. 50%-ə qədər"></div>
    <div class="field"><label>Banner basanda hara getsin?</label><select name="linksel">${LINKS.map(([k, t]) => `<option value="${k}" ${b && b.link === k ? 'selected' : ''}>${t}</option>`).join('')}<option value="__c" ${known ? '' : 'selected'}>Başqa keçid yazmaq</option></select>
      <input name="linkc" id="linkc" placeholder="məs. #/product/SM1001" value="${known ? '' : v('link')}" style="margin-top:6px;${known ? 'display:none' : ''}"></div>
    <div class="field"><label>Rəng</label><div class="swatches">${BN_COLORS.map(c => `<button type="button" class="sw" data-a="bcol" data-c="${c}" style="background:${c}"></button>`).join('')}<input name="color" id="bcolor" type="color" value="${cur.color}"></div></div>
    <div class="field"><label>İkon</label><div class="icgrid">${BN_ICONS.map(([k, t]) => `<label><input type="radio" name="icon" value="${k}" ${cur.icon === k ? 'checked' : ''}><span>${icon(k, 24)}<small>${t}</small></span></label>`).join('')}</div></div>
    <div class="field"><label>Şəkil (istəyə bağlı)</label><div id="bimg" class="note">${img ? `<img src="${esc(img)}" style="width:100%;border-radius:12px">` : 'Yoxdur. Şəkil olmasa rəng və ikon göstərilir.'}</div><div class="hint">Tövsiyə olunan: enli şəkil, təxminən 1200×500, yazı şəklin ortasında olmasın.</div>
      <label class="btn btn-o" style="margin-top:6px">Şəkil seç<input type="file" accept="image/*" id="bfile" hidden></label><button type="button" class="btn btn-grey" id="bimgrm" style="margin-top:6px;${img ? '' : 'display:none'}">Şəkli sil</button></div>
    <label class="cb"><input type="checkbox" name="is_active" ${!b || b.is_active ? 'checked' : ''}> Saytda göstər</label><div id="bmsg"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Yadda saxla</button></div></form>`);
  const f0 = () => $('#bf'), draw = () => { const f = new FormData(f0()); $('#bpv').innerHTML = bnPrev({ title: f.get('title'), subtitle: f.get('subtitle'), color: f.get('color'), icon: f.get('icon'), image_url: img }); };
  const sync = () => { $$('.sw').forEach(x => x.classList.toggle('on', x.dataset.c.toLowerCase() === $('#bcolor').value.toLowerCase())); draw(); };
  ACT.bcol = el => { $('#bcolor').value = el.dataset.c; sync(); };
  f0().addEventListener('input', sync); f0().addEventListener('change', e => { if (e.target.name === 'linksel') $('#linkc').style.display = e.target.value === '__c' ? '' : 'none'; sync(); });
  sync();
  $('#bimgrm').onclick = () => { img = null; $('#bimg').textContent = 'Yoxdur. Şəkil olmasa rəng və ikon göstərilir.'; $('#bimgrm').style.display = 'none'; draw(); };
  $('#bfile').onchange = async e => { try { $('#bimg').textContent = 'Yüklənir…'; img = await upload(e.target.files[0]); $('#bimg').innerHTML = `<img src="${esc(img)}" style="width:100%;border-radius:12px">`; $('#bimgrm').style.display = ''; draw(); } catch (er) { $('#bmsg').innerHTML = `<div class="err">${esc(errMsg(er))}</div>`; } };
  $('#bf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    const link = f.get('linksel') === '__c' ? (f.get('linkc').trim() || '#/') : f.get('linksel');
    const maxSort = Math.max(0, ...(window.BNL || []).map(x => x.sort || 0));
    const row = { title: f.get('title').trim(), subtitle: f.get('subtitle').trim(), link, color: f.get('color'), icon: f.get('icon') || 'star', is_active: !!f.get('is_active'), image_url: img };
    if (!b) row.sort = maxSort + 10;
    const { error } = b ? await sb.from('sm_banners').update(row).eq('id', b.id) : await sb.from('sm_banners').insert(row);
    if (error) { $('#bmsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
    closeModal(); toast('Yadda saxlandı'); vBanners();
  };
}

/* ---------- Satıcı / Anbardar paneli ---------- */
ACT.go = el => { if (el.dataset.f) ORD_FILTER = el.dataset.f; ACT.tab({ dataset: { k: el.dataset.k } }); };
async function vMine() { return ROLE === 'warehouse' ? vMineWh() : vMineSeller(); }
async function vMineSeller() {
  const [{ data: m, error }, { data: pid }] = await Promise.all([sb.rpc('sm_seller_me'), sb.rpc('sm_my_profile')]);
  if (error) throw error;
  const [{ data: mine }, { data: nw }] = await Promise.all([sb.from('sm_orders').select('*').eq('seller_id', pid).order('created_at', { ascending: false }).limit(60), sb.from('sm_orders').select('id').eq('status', 'new').limit(100)]);
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const done = (mine || []).filter(o => o.status === 'completed'), today = done.filter(o => new Date(o.completed_at) >= d0);
  const tSum = today.reduce((a, o) => a + Number(o.total), 0), c = (t, v, x = '') => `<div class="stat"><small>${t}</small><b${x}>${v}</b></div>`;
  $('#pane').innerHTML = `<div class="cards">${c('Balansım', fmt(m.balance), ' style="color:var(--gd)"')}${c('Çıxarıla bilər', fmt(m.available))}${c('Bu gün satışım (' + today.length + ')', fmt(tSum))}${c('Bu ay satışım', fmt(m.month_sales))}</div>
    ${(nw || []).length ? `<div class="hint" style="margin:0 12px 10px;background:#fff7dc">Təsdiq gözləyən <b>${nw.length}</b> yeni sifariş var. <a href="#" data-a="go" data-k="orders" data-f="new" style="color:var(--g);font-weight:800">Bax →</a></div>` : ''}
    ${linkCard(m)}
    <div class="acts g3" style="padding:0 12px"><button class="btn btn-g" data-a="go" data-k="sale">Yeni satış</button><button class="btn btn-o" data-a="go" data-k="wallet">Pul çıxar</button><button class="btn btn-o" data-a="go" data-k="mycust">Müştərilərim</button></div>
    <div class="hint" style="margin:12px">Faiziniz: <b>${m.pct}%</b> · komanda faizi: <b>${m.ref_pct}%</b>${m.referrer ? ' · sizi əlavə edən: <b>' + esc(m.referrer) + '</b>' : ''}</div>
    <div class="sec-title"><h2>Son satışlarım</h2></div>${(mine || []).slice(0, 6).map(orderCard).join('') || '<div class="empty">Hələ satışınız yoxdur. «Yeni satış» düyməsi ilə başlayın.</div>'}`;
}
async function vMineWh() {
  const [{ data: ps }, { data: os }] = await Promise.all([sb.from('sm_products').select('id,code,name,stock,status,images').limit(1000), sb.from('sm_orders').select('*').in('status', ['new', 'confirmed']).order('created_at', { ascending: true }).limit(50)]);
  const all = ps || [], low = all.filter(sLow), out = all.filter(sOut), c = (t, v, x = '') => `<div class="stat"><small>${t}</small><b${x}>${v}</b></div>`;
  const worst = all.filter(p => p.status !== 'order_only').sort((a, b) => a.stock - b.stock).slice(0, 6).filter(p => p.stock <= 2);
  $('#pane').innerHTML = `<div class="cards">${c('Cəmi məhsul', all.length)}${c('Hazırlanacaq sifariş', (os || []).length, ' style="color:var(--gd)"')}${c('Az qalıb', low.length, ' style="color:#d98a00"')}${c('Qurtarıb', out.length, ' style="color:#d0342c"')}</div>
    <div class="acts g3" style="padding:0 12px"><button class="btn btn-g" data-a="go" data-k="stock">Anbar</button><button class="btn btn-o" data-a="pnew">Yeni məhsul</button><button class="btn btn-o" data-a="go" data-k="orders" data-f="all">Sifarişlər</button></div>
    <div class="sec-title"><h2>Hazırlanacaq sifarişlər</h2></div>${(os || []).map(o => `<div class="ac"><div class="h"><div class="grow"><b>${esc(o.customer_name || 'Qonaq')}</b> <span class="statp st-${o.status}">${ORDER_LABEL[o.status]}</span><small>${fmtDate(o.created_at)}</small></div></div>
      <div style="margin-top:8px;font-size:15px">${(o.items || []).map(i => `<b>${i.qty} ədəd</b> · ${esc(i.name)} <small style="display:inline">(${esc(i.code)})</small>`).join('<br>') || '<small>Məhsul siyahısı yoxdur</small>'}</div></div>`).join('') || '<div class="empty">Hazırlanacaq sifariş yoxdur</div>'}
    <div class="sec-title"><h2>Bitməkdə olanlar</h2></div><div class="list">${worst.map(p => `<div class="li"><span class="grow"><b>${esc(p.name)}</b><small>${esc(p.code)}</small></span><b style="color:${p.stock <= 0 ? '#d0342c' : '#d98a00'}">${p.stock <= 0 ? 'Qurtarıb' : p.stock + ' ədəd'}</b></div>`).join('') || '<div class="li">Hamısı kifayət qədərdir</div>'}</div>`;
}

/* ---------- Parametrlər ---------- */
async function vSettings() {
  const { data } = await sb.from('sm_settings').select('*'); const m = Object.assign({}, S); (data || []).forEach(r => m[r.key] = r.value);
  const inp = (k, t, ty = 'text', ph = '', hint = '') => `<div class="field"><label>${t}</label><input name="${k}" id="s_${k}" ${ty === 'number' ? 'type="number" step="0.01" min="0" inputmode="decimal"' : ty === 'tel' ? 'type="tel" inputmode="numeric"' : ''} placeholder="${ph}" value="${esc(m[k] || '')}">${hint ? `<small class="note">${hint}</small>` : ''}</div>`;
  $('#pane').innerHTML = `<form class="form" id="setf" style="padding-bottom:90px">
    <div class="sec-title" style="padding:0"><h2>Bonus sistemi</h2></div>
    <div class="two">${inp('bonus_percent', 'Bonus faizi (%)', 'number')}${inp('sencoin_rate', '1 Sencoin neçə ₼', 'number')}</div>
    <div class="hint" id="s_ex"></div><div class="hint">Bonus faizi və Sencoin dəyəri yalnız bundan sonrakı sifarişlərə təsir edir. Köhnə balanslar dəyişmir.</div>
    <div class="sec-title" style="padding:12px 0 0"><h2>Əlaqə</h2></div>
    ${inp('whatsapp', 'WhatsApp nömrəsi (sifarişlər bura gəlir)', 'tel', '994000000000', 'Formatı: 994 ilə başlayıb boşluqsuz, məs. 994777171237')}
    ${inp('email', 'E-poçt', 'text', 'ad@gmail.com')}
    <div class="sec-title" style="padding:12px 0 0"><h2>Sosial şəbəkələr</h2></div>
    ${inp('instagram', 'Instagram linki', 'text', 'https://www.instagram.com/senmark.az', 'İzləmə hissəsi (? işarəsindən sonrakı) avtomatik silinir')}
    ${inp('tiktok', 'TikTok linki', 'text', 'https://www.tiktok.com/@senmark.az')}
    <div class="sec-title" style="padding:12px 0 0"><h2>Satıcı ödənişləri</h2></div>
    ${inp('payout_whatsapp', 'Pul çıxarma sorğuları hansı WhatsApp nömrəsinə getsin', 'tel', '994509916655', 'Satıcı «Sorğu göndər» basanda hazır mesaj bu nömrəyə açılır')}
    <div class="sec-title" style="padding:12px 0 0"><h2>Haqqımızda</h2></div>
    <div class="field"><label>Haqqımızda mətni</label><textarea name="about" rows="7">${esc(m.about || '')}</textarea></div>
    <div id="setmsg"></div>
    <div style="position:sticky;bottom:0;background:linear-gradient(transparent,#f4f7f5 30%);padding:16px 0 8px"><button class="btn btn-g btn-lg" style="width:100%">Hamısını yadda saxla</button></div></form>`;
  const ex = () => { const p = parseFloat($('#s_bonus_percent').value) || 0, r = parseFloat($('#s_sencoin_rate').value) || 0;
    $('#s_ex').innerHTML = r > 0 ? `Nümunə: müştəri <b>100 ₼</b> alış edəndə <b>${(100 * p / 100 / r).toFixed(2)} Sencoin</b> qazanır (≈ ${(100 * p / 100).toFixed(2)} ₼ dəyərində).` : ''; };
  $('#s_bonus_percent').oninput = ex; $('#s_sencoin_rate').oninput = ex; ex();
  $('#setf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), v = k => String(f.get(k) || '').trim(), errs = [];
    const wa = k => { const d = v(k).replace(/\D/g, ''); if (d && !/^994\d{9}$/.test(d)) errs.push(k === 'whatsapp' ? 'WhatsApp nömrəsi 994 ilə başlamalı və 12 rəqəm olmalıdır' : 'Ödəniş WhatsApp nömrəsi 994 ilə başlamalı və 12 rəqəm olmalıdır'); return d; };
    const link = k => { let u = v(k); if (!u) return ''; if (!/^https?:\/\//i.test(u)) u = 'https://' + u.replace(/^\/+/, ''); return u.split('?')[0].replace(/\/+$/, ''); };
    if (v('email') && !/^\S+@\S+\.\S+$/.test(v('email'))) errs.push('E-poçt düzgün deyil');
    if (!(parseFloat(v('sencoin_rate')) > 0)) errs.push('1 Sencoin dəyəri 0-dan böyük olmalıdır');
    if (errs.length) { $('#setmsg').innerHTML = errs.map(x => `<div class="err">${esc(x)}</div>`).join(''); return; }
    const vals = { bonus_percent: v('bonus_percent'), sencoin_rate: v('sencoin_rate'), whatsapp: wa('whatsapp'), email: v('email'), instagram: link('instagram'), tiktok: link('tiktok'), payout_whatsapp: wa('payout_whatsapp'), about: v('about') };
    if (errs.length) { $('#setmsg').innerHTML = errs.map(x => `<div class="err">${esc(x)}</div>`).join(''); return; }
    const { error } = await sb.from('sm_settings').upsert(Object.entries(vals).map(([key, value]) => ({ key, value })));
    $('#setmsg').innerHTML = error ? `<div class="err">${esc(error.message)}</div>` : '<div class="okmsg">Yadda saxlandı</div>';
    if (!error) { await loadSettings(); $('#s_instagram').value = vals.instagram; $('#s_tiktok').value = vals.tiktok; }
  };
}

/* ---------- Satıcı: balans, pul çıxarma ---------- */
const payWA = () => String(S.payout_whatsapp || '994509916655').replace(/\D/g, '');
const TXK = { sale: 'Satış faizi', referral: 'Komanda faizi', reverse: 'Geri qaytarma', payout: 'Ödəniş', adjust: 'Düzəliş' };
const POST = { pending: 'Gözləyir', paid: 'Köçürüldü', rejected: 'Rədd edildi' };
async function vWallet() {
  const { data: m, error } = await sb.rpc('sm_seller_me'); if (error) throw error;
  const [{ data: tx }, { data: po }] = await Promise.all([sb.from('sm_seller_tx').select('*').order('created_at', { ascending: false }).limit(30), sb.from('sm_payouts').select('*').order('created_at', { ascending: false }).limit(10)]);
  const c = (t, v) => `<div class="stat"><small>${t}</small><b>${v}</b></div>`;
  window.WM = m;
  $('#pane').innerHTML = `<div class="cards">${c('Balansım', fmt(m.balance))}${c('Çıxarıla bilər', fmt(m.available))}${c('Bu ay satışım', fmt(m.month_sales))}${c('Faizim', m.pct + '%')}</div>
    <form class="form" id="pof"><h3 style="margin:0">Pul çıxar</h3>
    <div class="field"><label>Kart nömrəsi və ya hesab</label><input name="card" required value="${esc(m.card || '')}" placeholder="0000 0000 0000 0000"></div>
    <div class="field"><label>Məbləğ (₼)</label><input name="amt" type="number" step="0.01" min="0.01" max="${m.available}" required inputmode="decimal"></div><div id="pomsg"></div>
    <button class="btn btn-g btn-lg">Sorğu göndər</button><small class="note">Sorğu göndərəndən sonra hazır mesaj WhatsApp-da açılacaq. Admin köçürəndən sonra məbləğ balansınızdan silinir.</small></form>
    <div class="sec-title"><h2>Çıxarma sorğularım</h2></div><div class="list">${(po || []).map(x => `<div class="li"><span class="grow"><b>${fmt(x.amount)}</b><small>${fmtDate(x.created_at)}</small></span><span class="chip ${x.status === 'paid' ? 'available' : x.status === 'rejected' ? 'sold_out' : 'order_only'}">${POST[x.status]}</span></div>`).join('') || '<div class="li">Sorğu yoxdur</div>'}</div>
    <div class="sec-title"><h2>Əməliyyatlar</h2></div><div class="list">${(tx || []).map(x => `<div class="li"><span class="grow"><b>${TXK[x.kind] || x.kind}</b><small>${esc(x.note || '')} · ${fmtDate(x.created_at)}</small></span><b class="${x.amount >= 0 ? 'plus' : 'minus'}">${x.amount >= 0 ? '+' : ''}${fmt(x.amount)}</b></div>`).join('') || '<div class="li">Hələ əməliyyat yoxdur</div>'}</div>`;
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'pof') return; e.preventDefault(); const f = new FormData(e.target);
  const amt = parseFloat(f.get('amt')), card = String(f.get('card')).trim();
  const { data, error } = await sb.rpc('sm_request_payout', { p_amount: amt, p_card: card });
  if (error) { $('#pomsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
  const { data: { session } } = await sb.auth.getSession();
  const { data: me } = await sb.from('sm_profiles').select('first_name,last_name,phone').eq('user_id', session.user.id).maybeSingle();
  const nm = me ? ([me.first_name, me.last_name].join(' ').trim() || me.phone) : '';
  const text = `Salam! Mən satıcı ${nm}${me ? ' (' + showPhone(me.phone) + ')' : ''}. Balansımdan ${amt.toFixed(2)} ₼ çıxarmaq istəyirəm.\nKart/hesab: ${card}`;
  modal(`<h2>Sorğu göndərildi</h2><p class="note">Sorğunuz qeydə alındı. İndi mesajı adminə göndərin:</p><pre style="white-space:pre-wrap;font:inherit;background:#f3f6f4;padding:10px;border-radius:10px">${esc(text)}</pre>
    <a class="btn btn-g btn-lg" target="_blank" href="https://wa.me/${payWA()}?text=${encodeURIComponent(text)}">WhatsApp-da göndər</a><button class="btn btn-grey btn-lg" data-a="close" style="margin-top:8px">Bağla</button>`);
  vWallet();
});

/* ---------- Satıcı: mənim linkim, müştərilərim, komanda ---------- */
const siteBase = () => (/^https?:/.test(location.origin) ? location.origin : 'https://senmark.vercel.app') + '/';
function linkCard(m) {
  if (!m || !m.code) return '';
  const link = siteBase() + '?s=' + m.code, msg = `Salam! Senmark-da seçilmiş məhsullar və xidmətlər var. Bax: ${link}`;
  return `<div class="panel linkc"><h3 style="margin:0 0 10px">Mənim linkim</h3><div class="lk"><div class="lq">${qrSvg(link) || ''}</div><div class="grow"><small>Satıcı kodum</small><b class="code">${esc(m.code)}</b><small class="lnk">${esc(link)}</small></div></div>
    <div class="acts g2"><a class="btn btn-g" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">WhatsApp-da göndər</a><button class="btn btn-grey" data-a="copy" data-t="${esc(link)}">Linki kopyala</button></div>
    <small class="note">Müştəri bu link və ya kodla qeydiyyatdan keçəndə sizə bağlanır.</small></div>`;
}
ACT.copy = async el => { try { await navigator.clipboard.writeText(el.dataset.t); toast('Kopyalandı'); } catch (e) { toast('Kopyalamaq alınmadı'); } };
async function vMyCust() {
  const { data, error } = await sb.rpc('sm_my_customers'); if (error) throw error;
  const L = { active: ['Aktiv', 'available'], waiting: ['İlk sifariş gözlənilir', 'order_only'], expired: ['Müddət bitib', 'sold_out'] };
  const list = data || [], act = list.filter(x => x.status === 'active').length;
  $('#pane').innerHTML = `<div class="cards"><div class="stat"><small>Müştərilərim</small><b>${list.length}</b></div><div class="stat"><small>Aktiv (faiz gəlir)</small><b style="color:var(--gd)">${act}</b></div></div>
    <div class="hint" style="margin:0 12px 10px">Müştəri ilk sifarişdən sonra 1 ay ərzində yenə sifariş verərsə, faiz müddəti 4 aya uzanır. Müddət bitməmiş müştəri ilə əlaqə saxlayın.</div>
    ${list.map(x => { const warn = x.status === 'active' && x.days_left <= 14;
      const msg = `Salam, ${x.name}! Senmark-dan yazıram. Sizə yeni məhsullar tapa bilərəm, nəyə ehtiyacınız var?`;
      return `<div class="ac"><div class="h"><div class="grow"><b>${esc(x.name)}</b> <span class="chip ${L[x.status][1]}">${L[x.status][0]}</span><small>${showPhone(x.phone)}</small>
        <small>${x.status === 'expired' ? 'Müddət bitib' : x.days_left + ' gün qalıb'} · ${x.orders} sifariş · ${fmt(x.sales)}${x.last_order ? ' · son: ' + fmtDate(x.last_order) : ''}</small>${warn ? '<small class="low">Müddət bitməyə yaxındır, əlaqə saxlayın</small>' : ''}</div></div>
        <div class="acts"><a class="btn ${warn ? 'btn-g' : 'btn-o'}" target="_blank" rel="noopener" href="https://wa.me/${x.phone}?text=${encodeURIComponent(msg)}">WhatsApp-da yaz</a></div></div>`; }).join('') || '<div class="empty">Hələ müştəriniz yoxdur. Linkinizi göndərin və ya «Satış» bölməsində kart açın.</div>'}`;
}
async function vTeam() {
  const [{ data: m }, { data: t, error }] = await Promise.all([sb.rpc('sm_seller_me'), sb.rpc('sm_team_info')]);
  if (error) throw error;
  const msg = `Salam! Senmark satıcı komandasına qoşul. Saytda qeydiyyatdan keç, Kabinetdə «Satıcı və ya komanda kodu» xanasına bu kodu yaz: ${t.team_code}\n${siteBase()}`;
  $('#pane').innerHTML = `<div class="panel linkc"><h3 style="margin:0 0 6px">Komanda dəvət kodum</h3>
    <p class="note" style="margin:0 0 8px">Komandaya almaq istədiyiniz şəxs saytda qeydiyyatdan keçib Kabinetdə bu kodu yazır. Admin təsdiqləyəndən sonra onun hər satışından siz <b>${t.ref_pct}%</b> alırsınız.</p>
    <div class="lk"><div class="grow"><small>Komanda kodum</small><b class="code">${esc(t.team_code)}</b></div></div>
    <div class="acts g2"><a class="btn btn-g" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">WhatsApp-da göndər</a><button class="btn btn-grey" data-a="copy" data-t="${esc(t.team_code)}">Kodu kopyala</button></div></div>
    ${m && m.referrer ? `<div class="hint" style="margin:0 12px">Sizi komandasına qoşan: <b>${esc(m.referrer)}</b></div>` : ''}
    ${(t.pending || []).length ? `<div class="sec-title"><h2>Təsdiq gözləyənlər</h2></div><div class="list">${t.pending.map(x => `<div class="li"><span class="grow"><b>${esc(x.name)}</b><small>${fmtDate(x.created_at)} · admin təsdiqi gözlənilir</small></span></div>`).join('')}</div>` : ''}
    <div class="sec-title"><h2>Komandam</h2></div><div class="list">${(t.members || []).map(x => `<div class="li"><span class="grow"><b>${esc(x.name)}</b><small>${showPhone(x.phone)}</small></span><span>${fmt(x.sales)}</span></div>`).join('') || '<div class="li">Hələ kimsə yoxdur</div>'}</div>`;
}

/* ---------- Admin: satıcılar ---------- */
async function vSellers() {
  const [{ data: profs }, { data: srows }, { data: pays }, { data: ords }] = await Promise.all([
    sb.from('sm_profiles').select('id,first_name,last_name,phone,role').order('first_name'),
    sb.from('sm_seller').select('*'), sb.from('sm_payouts').select('*').order('created_at', { ascending: false }).limit(300),
    sb.from('sm_orders').select('seller_id,total,completed_at').eq('status', 'completed').not('seller_id', 'is', null).limit(2000)]);
  const { data: treq } = await sb.from('sm_team_requests').select('*').eq('status', 'pending').order('created_at');
  const P = {}; (profs || []).forEach(p => P[p.id] = p); const S = {}; (srows || []).forEach(x => S[x.profile_id] = x);
  const nm = p => p ? ([p.first_name, p.last_name].join(' ').trim() || p.phone) : '—';
  window.SLP = P; window.SLS = S; window.SLPAY = pays || [];
  const pend = (pays || []).filter(x => x.status === 'pending');
  const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const tot = {}, mon = {}, paid = {}, team = {};
  (ords || []).forEach(o => { tot[o.seller_id] = (tot[o.seller_id] || 0) + Number(o.total); if (new Date(o.completed_at) >= m0) mon[o.seller_id] = (mon[o.seller_id] || 0) + Number(o.total); });
  (pays || []).filter(x => x.status === 'paid').forEach(x => paid[x.profile_id] = (paid[x.profile_id] || 0) + Number(x.amount));
  (srows || []).forEach(x => { if (x.referrer_id) team[x.referrer_id] = (team[x.referrer_id] || 0) + 1; });
  const sellers = (profs || []).filter(p => p.role === 'seller');
  const pendHtml = pend.slice().reverse().map(x => `<div class="ac"><div class="h"><div class="grow"><b>${esc(nm(P[x.profile_id]))}</b><small>${fmtDate(x.created_at)} · sorğu №${x.id}</small><small>Kart/hesab: <b>${esc(x.card)}</b></small></div><b style="color:var(--gd)">${fmt(x.amount)}</b></div>
    <div class="acts g2"><button class="btn btn-g" data-a="payok" data-id="${x.id}" data-amt="${x.amount}">Köçürdüm</button><button class="btn btn-red" data-a="payno" data-id="${x.id}">Rədd</button></div></div>`).join('');
  const reqHtml = (treq || []).map(x => `<div class="ac"><div class="h"><div class="grow"><b>${esc(nm(P[x.profile_id]))}</b><small>${showPhone((P[x.profile_id] || {}).phone || '')} · ${fmtDate(x.created_at)}</small><small>Komandasına qoşulmaq istəyir: <b>${esc(nm(P[x.referrer_id]))}</b></small></div></div>
    <div class="acts g2"><button class="btn btn-g" data-a="tdec" data-id="${x.id}" data-ok="1">Təsdiqlə (satıcı et)</button><button class="btn btn-red" data-a="tdec" data-id="${x.id}" data-ok="0">Rədd</button></div></div>`).join('');
  $('#pane').innerHTML = (reqHtml ? `<div class="sec-title"><h2>Komanda sorğuları</h2></div>${reqHtml}` : '') + `<div class="sec-title"><h2>Ödəniş sorğuları</h2></div>${pendHtml || '<div class="empty" style="padding:18px">Gözləyən sorğu yoxdur</div>'}
    <div class="sec-title"><h2>Satıcılar</h2></div>`
    + (sellers.map(p => { const x = S[p.id] || { pct: 0, ref_pct: 1, balance: 0 };
      return `<div class="ac"><div class="h"><div class="grow"><b>${esc(nm(p))}</b><small>${showPhone(p.phone)}</small></div><div style="text-align:right"><small style="display:block">Balans</small><b style="color:var(--gd);font-size:18px">${fmt(x.balance)}</b></div></div>
      <div class="kv"><div><small>Bu ay satış</small><b>${fmt(mon[p.id] || 0)}</b></div><div><small>Ümumi satış</small><b>${fmt(tot[p.id] || 0)}</b></div><div><small>Ödənilib</small><b>${fmt(paid[p.id] || 0)}</b></div><div><small>Komanda</small><b>${team[p.id] || 0} nəfər</b></div></div>
      <small>Öz faizi: <b>${x.pct}%</b> · komanda faizi: <b>${x.ref_pct}%</b>${x.referrer_id ? ' · komandasında olduğu satıcı: <b>' + esc(nm(P[x.referrer_id])) + '</b>' : ''}</small>
      <div class="acts g2"><button class="btn btn-o" data-a="selr" data-id="${p.id}">Faizi dəyiş</button><button class="btn btn-grey" data-a="shist" data-id="${p.id}">Tarixçə</button></div></div>`; }).join('')
      || '<div class="hint" style="margin:0 12px">Hələ satıcı yoxdur. Müştərilər bölməsində şəxsə "Rol" düyməsi ilə Satıcı rolu verin, sonra burada faizini təyin edin.</div>');
}
ACT.tdec = async el => {
  const ok = el.dataset.ok === '1';
  if (!ok && !confirm('Sorğu rədd edilsin?')) return;
  const { error } = await sb.rpc('sm_team_decide', { p_id: parseInt(el.dataset.id), p_ok: ok });
  toast(error ? error.message : (ok ? 'Təsdiqləndi' : 'Rədd edildi')); vSellers();
};
ACT.shist = async el => {
  const id = el.dataset.id;
  const { data: tx } = await sb.from('sm_seller_tx').select('*').eq('profile_id', id).order('created_at', { ascending: false }).limit(50);
  const po = SLPAY.filter(x => x.profile_id === id);
  modal(`<h2>${esc([SLP[id].first_name, SLP[id].last_name].join(' '))}</h2><div class="list" style="margin:0 0 10px">${(tx || []).map(x => `<div class="li"><span class="grow"><b>${TXK[x.kind] || x.kind}</b><small>${esc(x.note || '')} · ${fmtDate(x.created_at)}</small></span><b class="${x.amount >= 0 ? 'plus' : 'minus'}">${x.amount >= 0 ? '+' : ''}${fmt(x.amount)}</b></div>`).join('') || '<div class="li">Əməliyyat yoxdur</div>'}</div>
    ${po.length ? `<h3 style="margin:8px 0">Çıxarma sorğuları</h3><div class="list" style="margin:0 0 10px">${po.map(x => `<div class="li"><span class="grow"><b>№${x.id} · ${fmt(x.amount)}</b><small>${fmtDate(x.created_at)}</small></span><span class="chip ${x.status === 'paid' ? 'available' : x.status === 'rejected' ? 'sold_out' : 'order_only'}">${POST[x.status]}</span></div>`).join('')}</div>` : ''}
    <button class="btn btn-grey btn-lg" data-a="close">Bağla</button>`);
};
ACT.selr = el => {
  const id = el.dataset.id, x = SLS[id] || { pct: 0, ref_pct: 1, referrer_id: null };
  const others = Object.values(SLP).filter(p => p.role === 'seller' && p.id !== id);
  modal(`<h2>${esc([SLP[id].first_name, SLP[id].last_name].join(' '))}</h2><form class="form" id="slf" data-id="${id}" style="padding:0">
    <div class="field"><label>Öz satışından faiz (%)</label><input name="pct" type="number" step="0.01" min="0" max="100" required value="${x.pct}"></div>
    <div class="field"><label>Komandasındakı satıcıların satışından faiz (%)</label><input name="rp" type="number" step="0.01" min="0" max="100" required value="${x.ref_pct}"></div>
    <div class="field"><label>Yuxarı satıcı (onu qoşan)</label><select name="up"><option value="">Yoxdur</option>${others.map(p => `<option value="${p.id}" ${x.referrer_id === p.id ? 'selected' : ''}>${esc([p.first_name, p.last_name].join(' '))}</option>`).join('')}</select></div><div id="slmsg"></div>
    <div class="two"><button type="button" class="btn btn-grey btn-lg" data-a="close">Ləğv et</button><button class="btn btn-g btn-lg">Yadda saxla</button></div></form>`);
};
document.addEventListener('submit', async e => {
  if (e.target.id !== 'slf') return; e.preventDefault(); const f = new FormData(e.target);
  const { error } = await sb.rpc('sm_admin_set_seller', { p_profile: e.target.dataset.id, p_pct: parseFloat(f.get('pct')) || 0, p_ref_pct: parseFloat(f.get('rp')) || 0, p_referrer: f.get('up') || null });
  if (error) { $('#slmsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
  closeModal(); toast('Yadda saxlandı'); vSellers();
});
ACT.payok = el => modal(`<h2>Ödənişi təsdiqlə</h2><p class="note"><b>${fmt(el.dataset.amt)}</b> məbləğini satıcının kartına köçürmüsünüz? Təsdiq edəndə məbləğ onun balansından silinəcək.</p>
  <div class="two"><button class="btn btn-grey btn-lg" data-a="close">Xeyr</button><button class="btn btn-g btn-lg" data-a="payok2" data-id="${el.dataset.id}">Bəli, köçürdüm</button></div>`);
ACT.payok2 = async el => { const { error } = await sb.rpc('sm_pay_payout', { p_id: +el.dataset.id }); closeModal(); toast(error ? error.message : 'Ödəniş qeydə alındı'); vSellers(); };
ACT.payno = async el => { const { error } = await sb.rpc('sm_reject_payout', { p_id: +el.dataset.id }); toast(error ? error.message : 'Rədd edildi'); vSellers(); };

init();

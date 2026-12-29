/* Senmark — istifadəçi tətbiqi */
const $top = $('#top'), $home = $('#view-home'), $view = $('#view'), $nav = $('#nav'), $q = $('#q');
const PROD = {};            // id -> məhsul keşi
let CATS = null;            // kateqoriyalar keşi
/* Satıcı linki: ?s=sen12345 */
try { const q = new URLSearchParams(location.search).get('s'); if (q && /^sen\d{3,8}$/i.test(q.trim())) localStorage.setItem('sm_scode', q.trim().toLowerCase()); } catch (e) { /* yaddaş yoxdur */ }
const getSCode = () => { try { return localStorage.getItem('sm_scode') || ''; } catch (e) { return ''; } };
const clearSCode = () => { try { localStorage.removeItem('sm_scode'); } catch (e) { /* */ } };
let ME = null;              // daxil olmuş istifadəçinin profili
let curName = '', routeToken = 0, homeBuilt = false, homeScroll = 0, cartUseS = false;

const SEL = '*, category:sm_categories(slug,name)';
const getVid = () => { try { let v = localStorage.getItem('sm_vid'); if (!v) { v = 'v' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('sm_vid', v); } return v; } catch (e) { return 'v' + Math.random().toString(36).slice(2, 14); } };
const KIND_LBL = { custom: 'Sifarişlə hazırlanır', property_sale: 'Satılır', property_month: 'Aylıq icarə', property_day: 'Günlük kirayə', service: 'Xidmət', business: 'Biznes' };
const ATTR_LBL = { lead: 'Hazırlanma müddəti', rooms: 'Otaq sayı', area: 'Sahə (m²)', floor: 'Mərtəbə', address: 'Ünvan', deposit: 'Depozit (₼)', beds: 'Çarpayı sayı', guests: 'Maks. qonaq', checkin: 'Giriş saatı', checkout: 'Çıxış saatı', hours: 'İş saatları', phone: 'Telefon' };
const isP = p => !p.kind || p.kind === 'product';
const priceTxt = p => { const k = p.kind, a = p.attrs || {}; const base = fmt(p.price);
  if (k === 'property_month') return base + ' / ay'; if (k === 'property_day') return base + ' / gecə';
  if ((k === 'custom' || k === 'service') && a.price_from) return base + '-dən'; return base; };
const typeOf = p => (p.category && p.category.slug === 'xidmetler') ? 'service' : 'product';

/* ---------- Naviqasiya ---------- */
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/');
  let arg = parts.slice(1).join('/');
  try { arg = decodeURIComponent(arg); } catch (e) { /* olduğu kimi */ }
  return { name: parts[0] || 'home', arg };
}
function go(hash) {
  history.pushState({ d: (history.state && history.state.d || 0) + 1 }, '', hash);
  route();
}
function goBack() {
  if ((history.state && history.state.d || 0) > 0) history.back();
  else go('#/');
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/"]');
  if (!a) return;
  e.preventDefault();
  const h = a.getAttribute('href');
  if (h === (location.hash || '#/')) return;
  go(h);
});
window.addEventListener('popstate', route);
window.addEventListener('hashchange', () => { if (!history.state) route(); });

const ACTIONS = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});

/* ---------- Səbət ---------- */
const cartGet = () => { try { return JSON.parse(localStorage.getItem('sm_cart') || '[]'); } catch (e) { return []; } };
const cartSave = c => { localStorage.setItem('sm_cart', JSON.stringify(c)); renderNav(); };
function cartAdd(id) {
  const c = cartGet(), it = c.find(x => x.id === id);
  if (it) it.qty = Math.min(it.qty + 1, 99); else c.push({ id, qty: 1 });
  cartSave(c);
}
const cartCount = () => cartGet().reduce((s, x) => s + x.qty, 0);

function renderNav() {
  const n = cartCount();
  const items = [['#/', 'Əsas', 'home', 'home'], ['#/cats', 'Kateqoriyalar', 'grid', 'cats'], ['#/cart', 'Səbət', 'cart', 'cart'], ['#/contact', 'Əlaqə', 'phone', 'contact'], ['#/cabinet', 'Kabinet', 'user', 'cabinet']];
  const act = navKey(curName);
  $nav.innerHTML = items.map(([h, t, ic, k]) =>
    `<a href="${h}" class="${act === k ? 'on' : ''}">${icon(ic, 24)}<span>${t}</span>${k === 'cart' && n ? `<span class="badge">${n}</span>` : ''}</a>`).join('');
}
function navKey(n) {
  return ({ home: 'home', search: 'home', list: 'home', place: 'home', places: 'home', p: 'home', cats: 'cats', cat: 'cats', cart: 'cart', contact: 'contact', cabinet: 'cabinet', legal: 'cabinet' })[n] || 'home';
}

/* ---------- Məhsul kartı və siyahı ---------- */
function imgBox(src, cls = '') {
  return src ? `<img src="${esc(src)}" alt="" loading="lazy">` : `<div class="noimg">${icon('image', 40)}</div>`;
}
function card(p) {
  PROD[p.id] = p;
  const dis = p.status === 'sold_out' ? 'disabled' : '';
  const disc = p.old_price && Number(p.old_price) > Number(p.price) ? Math.round((1 - p.price / p.old_price) * 100) : 0;
  return `<article class="pc">
    <a href="#/p/${p.id}" class="pimg">${imgBox(p.images && p.images[0])}
      ${disc ? `<span class="tag">-${disc}%</span>` : ''}${p.is_premium ? '<span class="tag pr">Premium</span>' : ''}${p.status === 'sold_out' ? '<span class="tag so">Bitib</span>' : ''}</a>
    <div class="pb">
      <a href="#/p/${p.id}" class="pn">${esc(p.name)}</a>
      ${isP(p) ? '' : `<div><span class="chip order_only">${esc(KIND_LBL[p.kind] || '')}</span></div>`}
      <div class="pp"><b>${priceTxt(p)}</b>${disc ? `<s>${fmt(p.old_price)}</s>` : ''}</div>
      ${isP(p) ? `<button class="btn btn-o" data-act="order" data-id="${p.id}" ${dis}>Sifariş et</button>
      <button class="btn btn-g" data-act="add" data-id="${p.id}" ${dis}>Səbətə əlavə et</button>` : `<a class="btn btn-g" href="#/p/${p.id}">Ətraflı</a>`}
    </div></article>`;
}
const emptyBox = (t = 'Heç nə tapılmadı') => `<div class="empty">${icon('search', 44)}<div>${t}</div></div>`;

function mountList(el, fetchPage, emptyText) {
  const PAGE = 20; let from = 0, done = false, loading = false;
  el.innerHTML = '<div class="grid"></div><div class="sentinel"></div>';
  const grid = el.firstChild, sent = el.lastChild;
  async function more() {
    if (loading || done) return;
    loading = true; sent.innerHTML = '<div class="spin"></div>';
    try {
      const rows = await fetchPage(from, from + PAGE - 1);
      grid.insertAdjacentHTML('beforeend', rows.map(card).join(''));
      from += rows.length;
      if (rows.length < PAGE) done = true;
      sent.innerHTML = (done && !from) ? emptyBox(emptyText) : '';
    } catch (e) {
      sent.innerHTML = `<div class="empty">Yüklənmə xətası<br><small style="display:block;margin-top:6px;word-break:break-word">${esc(e && e.message || '')}</small><button class="btn btn-o" style="margin-top:10px" data-act="retry">Yenidən cəhd et</button></div>`;
      sent.querySelector('[data-act=retry]').onclick = () => { loading = false; more(); };
      return;
    }
    loading = false;
    if (!done && sent.getBoundingClientRect().top < window.innerHeight + 300 && !el.closest('[hidden]')) more();
  }
  new IntersectionObserver(es => { if (es[0].isIntersecting) more(); }, { rootMargin: '400px' }).observe(sent);
}
const baseQ = () => sb.from('sm_products').select(SEL).eq('is_active', true);
const newest = (q, a, b) => q.order('created_at', { ascending: false }).range(a, b).then(r => { if (r.error) throw r.error; return r.data || []; });

/* ---------- Ümumi görünüş hissələri ---------- */
const topbar = (title, right = '<span class="sp"></span>') =>
  `<div class="topbar"><button class="icon-btn" data-act="back" aria-label="Geri">${icon('back', 24)}</button><h1>${esc(title)}</h1>${right}</div>`;
ACTIONS.back = () => goBack();

/* ---------- Əsas səhifə ---------- */
let bannerTimer = null;
async function buildHome() {
  homeBuilt = true;
  $home.innerHTML = `<div class="banners" id="banners"></div><div class="dots" id="bdots"></div>
    <div class="sec-title"><h2>Yeni məhsullar</h2></div><div id="homeList"></div>`;
  mountList($('#homeList'), (a, b) => newest(baseQ(), a, b), 'Hələ məhsul əlavə edilməyib');
  let list = [];
  try {
    const { data } = await sb.from('sm_banners').select('*').eq('is_active', true).order('sort');
    list = data || [];
  } catch (e) { /* ehtiyat bannerlər */ }
  renderBanners(list.length ? list : DEFAULT_BANNERS);
}
function renderBanners(list) {
  const box = $('#banners'); if (!box || !list.length) return;
  const n = list.length;
  const one = b => `<a class="banner" draggable="false" href="${esc(b.link || '#/')}" style="background-color:${esc(b.color || '#0a9a14')};${b.image_url ? `background-image:linear-gradient(90deg,rgba(0,0,0,.45),rgba(0,0,0,.05)),url('${esc(b.image_url)}')` : `background-image:linear-gradient(135deg,${esc(b.color || '#0a9a14')},rgba(0,0,0,.28))`}">
      <h3>${esc(b.title)}</h3><p>${esc(b.subtitle || '')}</p><span class="b-ic">${icon(b.icon || 'star', 54)}</span></a>`;
  const seq = n > 1 ? [list[n - 1], ...list, list[0]] : list;
  box.innerHTML = `<div class="b-track" id="bTrack">${seq.map(one).join('')}</div>`;
  const track = $('#bTrack'), dots = $('#bdots');
  dots.innerHTML = list.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('');
  if (n < 2) return;
  const GAP = 10;
  let idx = 0, dragging = false, sx = 0, dx = 0, moved = false;
  const slideW = () => track.children[0].offsetWidth;
  const base = i => (box.clientWidth - slideW()) / 2 - (i + 1) * (slideW() + GAP);
  const place = (i, anim) => { track.style.transition = anim ? 'transform .55s ease' : 'none'; track.style.transform = `translate3d(${base(i)}px,0,0)`; };
  const mark = () => { const k = ((idx % n) + n) % n; $$('i', dots).forEach((d, j) => d.classList.toggle('on', j === k)); };
  const go = i => { idx = i; place(idx, true); mark(); };
  track.addEventListener('transitionend', () => {
    if (idx >= n) { idx = 0; place(0, false); } else if (idx < 0) { idx = n - 1; place(idx, false); }
  });
  place(0, false);
  box.onpointerdown = e => { dragging = true; moved = false; sx = e.clientX; dx = 0; track.style.transition = 'none'; };
  box.onpointermove = e => {
    if (!dragging) return;
    dx = e.clientX - sx; if (Math.abs(dx) > 6) moved = true;
    track.style.transform = `translate3d(${base(idx) + dx}px,0,0)`;
  };
  const end = () => {
    if (!dragging) return; dragging = false;
    if (dx < -45) go(idx + 1); else if (dx > 45) go(idx - 1); else place(idx, true);
    lastTouch = Date.now();
  };
  box.onpointerup = end; box.onpointercancel = end; box.onpointerleave = end;
  box.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  let lastTouch = 0;
  addEventListener('resize', () => place(idx, false));
  clearInterval(bannerTimer);
  bannerTimer = setInterval(() => {
    if (dragging || $home.hidden || document.hidden || Date.now() - lastTouch < 2500) return;
    if (idx >= n) return;
    go(idx + 1);
  }, 3200);
}

/* ---------- Axtarış ---------- */
let searchTimer;
$('#searchForm').addEventListener('submit', e => {
  e.preventDefault(); clearTimeout(searchTimer);
  const v = $q.value.trim(); $q.blur();
  if (v) searchGo(v);
});
$q.addEventListener('input', () => {
  clearTimeout(searchTimer);
  const v = $q.value.trim();
  searchTimer = setTimeout(() => {
    if (v.length >= 2) searchGo(v, true);
    else if (!v && curName === 'search') history.state && history.state.d > 0 ? history.back() : go('#/');
  }, 450);
});
function searchGo(v, replace) {
  const h = '#/search/' + encodeURIComponent(v);
  if (replace && curName === 'search') { history.replaceState(history.state, '', h); route(); }
  else go(h);
}
function renderSearch(token, term) {
  $view.innerHTML = `<div class="sec-title"><h2>Nəticələr: ${esc(term)}</h2></div><div id="sl"></div>`;
  const t = term.replace(/[%,()*\\]/g, ' ').trim();
  mountList($('#sl'), (a, b) => newest(baseQ().or(`name.ilike.%${t}%,code.ilike.%${t}%,description.ilike.%${t}%`), a, b), 'Bu açar söz üzrə məhsul tapılmadı');
}

/* ---------- Kateqoriyalar ---------- */
async function getCats() {
  if (!CATS) {
    try { const { data } = await sb.from('sm_categories').select('*').order('sort'); CATS = (data && data.length) ? data : null; } catch (e) { CATS = null; }
  }
  return CATS || DEFAULT_CATS;
}
async function renderCats(token) {
  $view.innerHTML = topbar('Kateqoriyalar') + '<div class="sentinel"><div class="spin"></div></div>';
  const cats = await getCats(); if (token !== routeToken) return;
  if (!window.CATPIC) {
    await new Promise(res => { const s = document.createElement('script'); s.src = 'cat-photos.js'; s.onload = s.onerror = res; document.head.appendChild(s); setTimeout(res, 6000); });
    if (token !== routeToken) return;
  }
  const PIC = window.CATPIC || {};
  $view.innerHTML = topbar('Kateqoriyalar') + `<div class="cats catsp">${cats.map(c => PIC[c.slug]
    ? `<a class="cat catpic" href="#/cat/${c.slug}" aria-label="${esc(c.name)}"><img src="${PIC[c.slug]}" alt="${esc(c.name)}"></a>`
    : `<a class="cat" href="#/cat/${c.slug}"><span class="ci">${cicon(c.icon, 30)}</span><span class="cn">${esc(c.name)}</span></a>`).join('')}</div>`;
}
async function renderCat(token, slug) {
  const cats = await getCats(); if (token !== routeToken) return;
  const c = cats.find(x => x.slug === slug);
  if (!c) { $view.innerHTML = topbar('Kateqoriya') + emptyBox('Kateqoriya tapılmadı'); return; }
  $view.innerHTML = topbar(c.name) + '<div id="cl" style="padding-top:12px"></div>';
  let cid = c.id;
  if (!cid) { try { const r = await sb.from('sm_categories').select('id').eq('slug', slug).maybeSingle(); cid = r.data && r.data.id; } catch (e) { /* aşağıda */ } }
  if (!cid) { $('#cl').innerHTML = emptyBox('Kateqoriya yüklənmədi'); return; }
  mountList($('#cl'), (a, b) => newest(baseQ().eq('category_id', cid), a, b), 'Bu kateqoriyada hələ məhsul yoxdur');
}

/* ---------- Siyahılar: premium / endirim / məkan ---------- */
function renderList(token, kind) {
  const T = { premium: 'Premium məhsullar', sale: 'Endirimlər', new: 'Yeni məhsullar' }[kind] || 'Məhsullar';
  $view.innerHTML = topbar(T) + '<div id="ll" style="padding-top:12px"></div>';
  const f = q => kind === 'premium' ? q.eq('is_premium', true) : kind === 'sale' ? q.not('old_price', 'is', null) : q;
  mountList($('#ll'), (a, b) => newest(f(baseQ()), a, b), 'Hələ məhsul yoxdur');
}
async function renderPlaces(token) {
  $view.innerHTML = topbar('Sevimli məkanlar') + '<div class="sentinel"><div class="spin"></div></div>';
  const { data } = await sb.from('sm_products').select('location,images').eq('is_active', true).not('location', 'is', null);
  if (token !== routeToken) return;
  const m = {};
  (data || []).forEach(r => { const k = (r.location || '').trim(); if (!k) return; (m[k] = m[k] || { n: 0, img: '' }).n++; if (!m[k].img && r.images && r.images[0]) m[k].img = r.images[0]; });
  const keys = Object.keys(m).sort((a, b) => m[b].n - m[a].n);
  $view.innerHTML = topbar('Sevimli məkanlar') + (keys.length ? `<div class="list" style="margin-top:12px">${keys.map(k =>
    `<a class="li" href="#/place/${encodeURIComponent(k)}"><span class="ci-img" style="width:52px;height:52px;border-radius:12px;overflow:hidden;background:#e9efe9;display:flex;align-items:center;justify-content:center">${imgBox(m[k].img)}</span><span class="grow"><b>${esc(k)}</b><small>${m[k].n} məhsul</small></span>${icon('chevron', 20)}</a>`).join('')}</div>` : emptyBox('Hələ məkan əlavə edilməyib'));
}
function renderPlace(token, name) {
  $view.innerHTML = topbar(name) + '<div id="pl" style="padding-top:12px"></div>';
  mountList($('#pl'), (a, b) => newest(baseQ().eq('location', name), a, b), 'Bu məkanda məhsul yoxdur');
}

/* ---------- Məhsul səhifəsi ---------- */
async function renderProduct(token, id) {
  $view.innerHTML = '<div class="sentinel" style="min-height:60vh"><div class="spin"></div></div>';
  let p = null;
  try {
    const r = await sb.from('sm_products').select(SEL).eq('id', id).eq('is_active', true).maybeSingle();
    p = r.data;
  } catch (e) { /* aşağıda */ }
  if (token !== routeToken) return;
  if (!p) { $view.innerHTML = topbar('Məhsul') + emptyBox('Məhsul tapılmadı'); return; }
  PROD[p.id] = p;
  if (!sessionStorage.getItem('v_' + id)) { sessionStorage.setItem('v_' + id, '1'); sb.rpc('sm_track', { p_vid: getVid(), p_product: id }); }
  const imgs = (p.images || []).slice(0, 8);
  const dis = p.status === 'sold_out' ? 'disabled' : '';
  const disc = p.old_price && Number(p.old_price) > Number(p.price);
  const b = bonusS(p.price);
  $view.innerHTML = `
    ${topbar('', `<button class="icon-btn" data-act="share" data-id="${p.id}" aria-label="Paylaş">${icon('share', 22)}</button>`).replace('<h1></h1>', '<h1>Məhsul</h1>')}
    <div class="pwrap"><div class="pcol1">
    <div class="slider" id="slider">${(imgs.length ? imgs : ['']).map(s => `<div class="slide">${s ? `<img src="${esc(s)}" alt="">` : icon('image', 64)}</div>`).join('')}</div>
    ${imgs.length > 1 ? `<div class="sdots" id="sdots">${imgs.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}
    </div><div class="pcol2">
    <div class="pcard">
      <h1>${esc(p.name)}</h1>
      <div class="price"><b>${priceTxt(p)}</b>${disc ? `<s>${fmt(p.old_price)}</s>` : ''}</div>
      ${['business', 'property_sale'].includes(p.kind) ? '' : `<div class="bonus"><img src="coin.png" alt=""><div>Bu alışdan <b>${fmtS(b)}</b> qazanacaqsınız<br><small>≈ ${fmt(b * S.sencoin_rate)} bonus</small></div></div>`}
      <div class="rows">
        <div class="row"><span>Kod</span><span>${esc(p.code)}</span></div>
        <div class="row"><span>Kateqoriya</span><span>${esc(p.category ? p.category.name : '—')}</span></div>
        ${p.location ? `<div class="row"><span>Məkan</span><span>${esc(p.location)}</span></div>` : ''}
        ${isP(p) ? `<div class="row"><span>Status</span><span><span class="chip ${p.status}">${STATUS_LABEL[p.status]}</span></span></div>` : `<div class="row"><span>Növ</span><span>${esc(KIND_LBL[p.kind] || '')}</span></div>`}
        ${isP(p) ? '' : Object.entries(p.attrs || {}).filter(([k, v]) => ATTR_LBL[k] && v).map(([k, v]) => `<div class="row"><span>${ATTR_LBL[k]}</span><span>${esc(v)}</span></div>`).join('')}
        ${!isP(p) && p.attrs && p.attrs.map ? `<div class="row"><span>Xəritə</span><span><a href="${esc(/^https?:/.test(p.attrs.map) ? p.attrs.map : '#')}" target="_blank" rel="noopener" style="color:var(--g);font-weight:700">Aç</a></span></div>` : ''}
      </div>
    </div>
    ${p.description ? `<div class="pcard"><h3 style="margin:0 0 8px">Təsvir</h3><div class="desc">${esc(p.description)}</div></div>` : ''}
    ${isP(p) ? '' : `<div class="pcard" id="reqbox">${reqForm(p)}</div>`}
    <div style="height:70px"></div>
    <div class="actionbar">
      ${isP(p) ? `<button class="btn btn-o btn-lg" data-act="order" data-id="${p.id}" ${dis}>Sifariş et</button>
      <button class="btn btn-g btn-lg" data-act="add" data-id="${p.id}" ${dis}>Səbətə əlavə et</button>` : kindBar(p)}
    </div></div></div>`;
  if (!isP(p)) initReq(p);
  const sl = $('#slider'), dots = $('#sdots');
  if (dots) sl.addEventListener('scroll', () => { const i = Math.round(sl.scrollLeft / sl.clientWidth); $$('i', dots).forEach((d, k) => d.classList.toggle('on', k === i)); }, { passive: true });
}
const REQ_T = { custom: ['Sifariş ver', 'Nə istəyirsiniz?'], property_sale: ['Baxışa yazıl', 'Baxış üçün'], property_month: ['Sorğu göndər', 'İcarə sorğusu'], property_day: ['Yer ayır', 'Rezerv'], service: ['Yer ayır', 'Qeydiyyat'] };
function kindBar(p) {
  const ph = p.attrs && p.attrs.phone ? String(p.attrs.phone).replace(/\D/g, '') : '';
  const wa = `<a class="btn btn-o btn-lg" href="${waLink(`Salam, bu elan haqqında məlumat almaq istəyirəm:\n${p.name}\nKod: ${p.code}`)}" target="_blank" rel="noopener">WhatsApp</a>`;
  if (p.kind === 'business') return (ph ? `<a class="btn btn-o btn-lg" href="tel:+${ph}">Zəng et</a>` : '') + wa;
  return wa + `<button class="btn btn-g btn-lg" data-act="reqgo">${REQ_T[p.kind][0]}</button>`;
}
ACTIONS.reqgo = () => { const b = $('#reqbox'); if (b) { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); const f = b.querySelector('input,textarea'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 400); } };
function reqForm(p) {
  if (p.kind === 'business') return '';
  const me = (typeof ME !== 'undefined' && ME) ? ME : null, k = p.kind;
  const inp = (n, l, t = 'text', x = '') => `<div class="field"><label>${l}</label><input name="${n}" type="${t}" ${x}></div>`;
  const ta = (n, l) => `<div class="field"><label>${l}</label><textarea name="${n}" rows="3"></textarea></div>`;
  let f = '';
  if (!me) f += inp('name', 'Adınız *', 'text', 'required') + inp('phone', 'Telefon *', 'tel', 'required inputmode="tel" placeholder="000 000 00 00"');
  if (k === 'custom') f += ta('what', 'Nə istəyirsiniz? *').replace('<textarea', '<textarea required') + inp('size', 'Ölçü / say') + inp('budget', 'Büdcəniz (₼)') + inp('deadline', 'Nə vaxta lazımdır') + ta('note', 'Əlavə qeyd');
  if (k === 'property_sale') f += inp('slot', 'Baxış üçün sizə əlverişli gün və saat') + ta('note', 'Qeyd');
  if (k === 'property_month') f += inp('slot', 'Köçmək istədiyiniz tarix') + inp('guests', 'Neçə nəfər qalacaq') + ta('note', 'Qeyd');
  if (k === 'property_day') f += `<div class="two"><div class="field"><label>Giriş *</label><input name="date_from" type="date" required></div><div class="field"><label>Çıxış *</label><input name="date_to" type="date" required></div></div><div id="bookinfo" class="hint"></div>` + inp('guests', 'Qonaq sayı') + ta('note', 'Qeyd');
  if (k === 'service') f += inp('slot', 'Tarix və vaxt *', 'text', 'required placeholder="məs: sabah 15:00"') + ta('note', 'Qeyd');
  return `<h3 style="margin:0 0 10px">${REQ_T[k][1]}</h3><form class="form" id="reqf" style="padding:0">${f}<div id="reqmsg"></div><button class="btn btn-g btn-lg">${REQ_T[k][0]}</button><div class="hint" style="margin-top:8px">Sorğunu göndərdikdən sonra WhatsApp açılacaq. Təsdiq və ödəniş Senmark ilə razılaşdırılır.</div></form>`;
}
async function initReq(p) {
  const form = $('#reqf'); if (!form) return;
  let booked = [];
  if (p.kind === 'property_day') {
    try { const r = await sb.rpc('sm_booked_ranges', { p_product: p.id }); booked = r.data || []; } catch (e) { }
    const today = new Date().toISOString().slice(0, 10), a = form.date_from, b = form.date_to; a.min = today; b.min = today;
    const info = () => { const d1 = a.value, d2 = b.value; const bi = $('#bookinfo');
      const busy = booked.length ? 'Dolu tarixlər: ' + booked.map(x => `${x.from.split('-').reverse().join('.')} – ${x.to.split('-').reverse().join('.')}`).join(', ') + '<br>' : '';
      if (d1 && d2 && d2 > d1) { const n = Math.round((new Date(d2) - new Date(d1)) / 864e5), clash = booked.some(x => x.from < d2 && x.to > d1);
        bi.innerHTML = busy + (clash ? '<b style="color:#d0342c">Seçdiyiniz tarixlər doludur</b>' : `${n} gecə × ${fmt(p.price)} = <b>${fmt(n * p.price)}</b>`); } else bi.innerHTML = busy + 'Giriş və çıxış tarixini seçin';
    };
    a.onchange = () => { if (a.value && (!b.value || b.value <= a.value)) { const d = new Date(a.value); d.setDate(d.getDate() + 1); b.value = d.toISOString().slice(0, 10); } b.min = a.value || today; info(); }; b.onchange = info; info();
  }
  form.onsubmit = async e => {
    e.preventDefault(); const f = new FormData(form), det = {}; f.forEach((v, k) => { if (String(v).trim()) det[k] = String(v).trim(); });
    if (det.phone) { const n = normPhone(det.phone); if (!n) { $('#reqmsg').innerHTML = '<div class="err">Telefon düzgün deyil</div>'; return; } det.phone = n; }
    const btn = form.querySelector('button.btn-g'); btn.disabled = true;
    const { data, error } = await sb.rpc('sm_place_request', { p_product: p.id, p_details: det });
    if (error) { btn.disabled = false; $('#reqmsg').innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
    const L = [`Salam, ${REQ_T[p.kind][0].toLowerCase()} istəyirəm:`, `Elan: ${p.name}`, `Kod: ${p.code}`];
    if (det.date_from) L.push(`Tarix: ${det.date_from.split('-').reverse().join('.')} – ${det.date_to.split('-').reverse().join('.')} (${data.qty} gecə, ${fmt(data.total)})`);
    [['what', 'İstək'], ['size', 'Ölçü / say'], ['budget', 'Büdcə'], ['deadline', 'Nə vaxta'], ['slot', 'Vaxt'], ['guests', 'Qonaq / nəfər'], ['note', 'Qeyd']].forEach(([k, t]) => { if (det[k]) L.push(`${t}: ${det[k]}`); });
    if (det.name) L.push(`Ad: ${det.name}`); if (det.phone) L.push(`Telefon: ${det.phone}`);
    location.href = waLink(L.join('\n'));
  };
}
ACTIONS.share = async el => {
  const p = PROD[el.dataset.id]; if (!p) return;
  const url = location.origin + location.pathname + '#/p/' + p.id;
  const text = `${p.name} — ${fmt(p.price)}`;
  try {
    if (navigator.share) await navigator.share({ title: p.name, text, url });
    else { await navigator.clipboard.writeText(url); toast('Link kopyalandı'); }
  } catch (e) { if (e && e.name !== 'AbortError') { try { await navigator.clipboard.writeText(url); toast('Link kopyalandı'); } catch (_) { prompt('Linki kopyalayın:', url); } } }
};
ACTIONS.add = el => { const p = PROD[el.dataset.id]; if (!p) return; cartAdd(p.id); toast('Səbətə əlavə olundu'); };
ACTIONS.order = el => { const p = PROD[el.dataset.id]; if (p) sendOrder([{ p, qty: 1 }], false); };

/* ---------- WhatsApp sifarişi ---------- */
function buildMessage(entries, info) {
  const type = typeOf(entries[0].p), svc = type === 'service';
  const noun = svc ? 'xidmət' : 'məhsul';
  const L = [];
  const no = '';
  const used = info && Number(info.sencoin_used) > 0 ? Number(info.sencoin_used) : 0;
  const desc = p => (p.description || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (entries.length === 1) {
    const { p, qty } = entries[0];
    L.push(svc ? 'Salam, bu xidməti sifariş etmək istəyirəm:' : 'Salam, bu məhsulu sifariş etmək istəyirəm:');
    L.push(`${svc ? 'Xidmət adı' : 'Məhsul adı'}: ${p.name}`);
    L.push(`Qiymət: ${Number(p.price).toFixed(2)} AZN`);
    if (qty > 1) L.push(`Say: ${qty}\nCəmi: ${(p.price * qty).toFixed(2)} AZN`);
    L.push(`Kod: ${p.code}`);
    L.push(`Təsvir: ${desc(p) || '—'}`);
  } else {
    L.push(`Salam, aşağıdakı ${svc ? 'xidmətləri' : 'məhsulları'} sifariş etmək istəyirəm:`);
    entries.forEach(({ p, qty }, i) => {
      L.push(`\n━━━ ${i + 1}-ci ${noun} ━━━`);
      L.push(`${svc ? 'Xidmət adı' : 'Məhsul adı'}: ${p.name}`);
      L.push(`Qiymət: ${Number(p.price).toFixed(2)} AZN`);
      L.push(`Say: ${qty}`);
      L.push(`Kod: ${p.code}`);
      L.push(`Təsvir: ${desc(p) || '—'}`);
    });
    L.push('\n━━━━━━━━━━');
  }
  const total = entries.reduce((s, e) => s + e.p.price * e.qty, 0);
  if (entries.length > 1) L.push(`Ümumi: ${total.toFixed(2)} AZN`);
  if (used) { L.push(`Sencoin ilə ödəniş: ${used} Sencoin (${(used * S.sencoin_rate).toFixed(2)} AZN)`); L.push(`Qalıq ödəniş: ${Math.max(total - used * S.sencoin_rate, 0).toFixed(2)} AZN`); }
  return L.join('\n') + no;
}
async function sendOrder(entries, useSencoin) {
  if (!entries.length) return;
  let info = null;
  try {
    const { data, error } = await sb.rpc('sm_place_order', { p_items: entries.map(e => ({ id: e.p.id, qty: e.qty })), p_use_sencoin: !!useSencoin });
    if (!error) info = data;
  } catch (e) { /* sifariş WhatsApp ilə yenə də göndərilir */ }
  location.href = waLink(buildMessage(entries, info));
}

/* ---------- Səbət səhifəsi ---------- */
let cartProds = {};
async function renderCart(token) {
  $view.innerHTML = topbar('Səbət') + '<div class="sentinel"><div class="spin"></div></div>';
  let cart = cartGet();
  if (cart.length) {
    try {
      const { data } = await sb.from('sm_products').select(SEL).in('id', cart.map(c => c.id)).eq('is_active', true);
      cartProds = {}; (data || []).forEach(p => { cartProds[p.id] = p; PROD[p.id] = p; });
      cart = cart.filter(c => cartProds[c.id]); cartSave(cart);
    } catch (e) { /* keşdən */ }
  }
  if (token !== routeToken) return;
  if (ME === null) await loadMe();
  drawCart();
}
function drawCart() {
  const cart = cartGet().filter(c => cartProds[c.id]);
  if (!cart.length) {
    $view.innerHTML = topbar('Səbət') + `<div class="empty">${icon('cart', 52)}<div style="margin:6px 0 14px">Səbətiniz boşdur</div><a class="btn btn-g" href="#/" style="max-width:220px;margin:0 auto">Alış-verişə başla</a></div>`;
    return;
  }
  const groups = { product: [], service: [] };
  cart.forEach(c => groups[typeOf(cartProds[c.id])].push({ p: cartProds[c.id], qty: c.qty }));
  const item = ({ p, qty }) => {
    const bad = p.status === 'sold_out';
    return `<div class="citem"><a class="ci-img" href="#/p/${p.id}">${imgBox(p.images && p.images[0])}</a>
      <div class="ci-b"><div class="n">${esc(p.name)}</div><div class="pr">${fmt(p.price * qty)} <small style="color:var(--mut);font-weight:500">${qty > 1 ? `(${fmt(p.price)} × ${qty})` : ''}</small></div>
        <div class="ci-r"><div class="qty"><button data-act="qty" data-id="${p.id}" data-d="-1">${icon('minus', 18)}</button><span>${qty}</span><button data-act="qty" data-id="${p.id}" data-d="1">${icon('plus', 18)}</button></div>
        <button class="del" data-act="rm" data-id="${p.id}" aria-label="Sil">${icon('trash', 22)}</button></div>
        <button class="btn btn-o" data-act="order1" data-id="${p.id}" ${bad ? 'disabled' : ''}>${bad ? 'Bitib' : 'Sifariş et'}</button></div></div>`;
  };
  let html = topbar('Səbət');
  const both = groups.product.length && groups.service.length;
  [['product', 'Məhsullar'], ['service', 'Xidmətlər']].forEach(([k, t]) => { if (groups[k].length) html += (both ? `<div class="group-t">${t}</div>` : '') + groups[k].map(item).join(''); });
  const bal = ME ? ME.sencoin : 0;
  if (ME && bal > 0) html += `<div class="chk" style="margin:0 12px 10px"><input type="checkbox" id="useS" ${cartUseS ? 'checked' : ''}><label for="useS">Sencoin ilə ödə<br><small>Balans: ${fmtS(bal)} (≈ ${fmt(bal * S.sencoin_rate)})</small></label></div>`;
  const total = cart.reduce((s, c) => s + cartProds[c.id].price * c.qty, 0);
  const bonus = bonusS(total);
  html += `<div class="summary"><div class="sum-row"><span>Məhsul sayı</span><span>${cart.reduce((s, c) => s + c.qty, 0)}</span></div>
    <div class="sum-row tot"><span>Ümumi qiymət</span><span>${fmt(total)}</span></div>
    <div class="note">Sifarişiniz tamamlandıqda təxminən <b>${fmtS(bonus)}</b> bonus qazanacaqsınız.</div>`;
  const ks = ['product', 'service'].filter(k => groups[k].length);
  ks.forEach(k => {
    const lbl = ks.length > 1 ? (k === 'product' ? 'Məhsulları sifariş et' : 'Xidmətləri sifariş et') : 'Hamısını sifariş et';
    html += `<button class="btn btn-g btn-lg" data-act="orderAll" data-k="${k}">${icon('whatsapp', 20)} ${lbl}</button>`;
  });
  html += '</div>';
  $view.innerHTML = html;
  const chk = $('#useS'); if (chk) chk.onchange = () => { cartUseS = chk.checked; };
}
ACTIONS.qty = el => {
  const c = cartGet(), it = c.find(x => x.id === el.dataset.id); if (!it) return;
  it.qty += Number(el.dataset.d); if (it.qty < 1) it.qty = 1; if (it.qty > 99) it.qty = 99;
  cartSave(c); drawCart();
};
ACTIONS.rm = el => { cartSave(cartGet().filter(x => x.id !== el.dataset.id)); drawCart(); };
ACTIONS.order1 = el => {
  const it = cartGet().find(x => x.id === el.dataset.id), p = cartProds[el.dataset.id]; if (!it || !p) return;
  sendOrder([{ p, qty: it.qty }], cartUseS && ME && ME.sencoin > 0);
};
ACTIONS.orderAll = el => {
  const entries = cartGet().filter(c => cartProds[c.id] && typeOf(cartProds[c.id]) === el.dataset.k && cartProds[c.id].status !== 'sold_out').map(c => ({ p: cartProds[c.id], qty: c.qty }));
  sendOrder(entries, cartUseS && ME && ME.sencoin > 0);
};

/* ---------- Əlaqə ---------- */
async function renderContact() {
  const ig = S.instagram, tt = S.tiktok;
  $view.innerHTML = `${topbar('Əlaqə')}
    <div class="aboutc"><img src="logo-card.png" alt="Senmark"><div class="atag">Marketplace &amp; Services</div>
      <h3>Haqqımızda</h3><p>${esc(S.about)}</p></div>
    <div class="group-t" style="text-align:center">Bizimlə əlaqə</div>
    <div class="socs">
      <a href="${waLink('Salam, Senmark ilə əlaqə saxlamaq istəyirəm.')}" target="_blank" rel="noopener"><span class="si wa">${brand('whatsapp', 32)}</span><b>WhatsApp</b></a>
      <a href="${esc(ig)}" target="_blank" rel="noopener"><span class="si ig">${icon('instagram', 32)}</span><b>Instagram</b></a>
      <a href="${esc(tt)}" target="_blank" rel="noopener"><span class="si tt">${brand('tiktok', 30)}</span><b>TikTok</b></a>
    </div>
    <div class="note" style="text-align:center;padding:4px 20px 14px">senmark.az · © Senmark · Senz Group</div>`;
}

/* ---------- Kabinet ---------- */
let HAS_SESSION = false, PROFILE_ERR = '';
async function loadMe() {
  HAS_SESSION = false; PROFILE_ERR = '';
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { ME = false; return; }
    HAS_SESSION = true;
    let { data, error } = await sb.from('sm_profiles').select('*').eq('user_id', session.user.id).maybeSingle();
    if (!data && !error) {
      const r = await sb.rpc('sm_ensure_profile');
      if (r.error) PROFILE_ERR = r.error.message;
      else { const r2 = await sb.from('sm_profiles').select('*').eq('user_id', session.user.id).maybeSingle(); data = r2.data; error = r2.error; }
    }
    if (error) PROFILE_ERR = error.message;
    ME = data || false;
    if (ME && ME.role === 'user' && getSCode()) { const c = getSCode(); clearSCode(); sb.rpc('sm_use_code', { p_code: c }).then(() => {}, () => {}); }
  } catch (e) { ME = false; PROFILE_ERR = e && e.message || ''; }
}
async function renderCabinet(token) {
  $view.innerHTML = topbar('Kabinet') + '<div class="sentinel"><div class="spin"></div></div>';
  await loadMe(); if (token !== routeToken) return;
  if (!ME && HAS_SESSION) {
    $view.innerHTML = `${topbar('Kabinet')}<div class="form"><div class="err">Hesaba daxil olundu, lakin profil məlumatı yüklənmədi.<br><small style="word-break:break-word">${esc(PROFILE_ERR || 'Profil tapılmadı')}</small></div>
      <button class="btn btn-g btn-lg" onclick="location.reload()">Yenilə</button><button class="btn btn-o btn-lg" data-act="logout">Çıxış</button></div>`;
    return;
  }
  if (!ME) return drawAuth('login');
  drawCabinet(token);
}
function drawAuth(mode, msg = '') {
  const reg = mode === 'reg';
  $view.innerHTML = `${topbar('Kabinet')}
    <div class="about-logo" style="padding-top:14px"><img src="logo-card.png" style="width:62%" alt=""></div>
    <div class="note" style="text-align:center;padding:8px 24px 0">Daxil olun və Sencoin bonuslarınızı izləyin</div>
    <div class="tabs"><button class="${reg ? '' : 'on'}" data-act="tab" data-m="login">Giriş</button><button class="${reg ? 'on' : ''}" data-act="tab" data-m="reg">Qeydiyyat</button></div>
    <form class="form" id="authForm" style="padding-top:2px">
      ${msg ? `<div class="err">${esc(msg)}</div>` : ''}
      ${reg ? `<div class="field"><label>Ad</label><input name="fn" required autocomplete="given-name"></div>
      <div class="field"><label>Soyad</label><input name="ln" required autocomplete="family-name"></div>` : ''}
      <div class="field"><label>Telefon nömrəsi</label><input name="ph" type="tel" inputmode="tel" placeholder="000 000 00 00" required autocomplete="tel"></div>
      <div class="field"><label>Parol</label><div class="pw"><input name="pw" type="password" minlength="6" required autocomplete="${reg ? 'new-password' : 'current-password'}" placeholder="Ən azı 6 simvol"><button type="button" class="eye" data-act="eye" aria-label="Parolu göstər">${icon('eye', 22)}</button></div></div>
      ${reg ? '' : `<button type="button" class="linkb" data-act="forgot">Parolu unutmusunuz?</button>`}
      ${reg ? `<div class="hint-b">${icon('gift', 18)}<span>Qeydiyyatdan sonra bonus kartınız <b>avtomatik</b> yaradılır və Kabinetdə görünür.</span></div>
      <details class="has-card"><summary>Mağazadan bonus kartım var</summary><div class="field" style="margin-top:8px"><label>16 rəqəmli kart nömrəsi</label><input name="card" inputmode="numeric" placeholder="Kart nömrəsini yazın"><div class="note" style="margin-top:4px">Mağazada sizə kart verilibsə, nömrəsini yazın — toplanmış bonuslarınız hesabınıza bağlanacaq.</div></div></details>
      <label class="agree"><input type="checkbox" name="agree" required><span><a href="#/legal/privacy">Məxfilik siyasəti</a> və <a href="#/legal/terms">İstifadə şərtləri</a> ilə razıyam</span></label>` : ''}
      <button class="btn btn-g btn-lg" type="submit">${reg ? 'Qeydiyyatdan keç' : 'Daxil ol'}</button>
    </form>
    <div class="menu" style="margin-top:6px">${legalLinks()}</div>`;
  $('#authForm').onsubmit = e => { e.preventDefault(); submitAuth(reg, new FormData(e.target)); };
}
ACTIONS.tab = el => drawAuth(el.dataset.m);
ACTIONS.eye = el => {
  const inp = el.parentElement.querySelector('input'); const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  el.innerHTML = icon(show ? 'eyeoff' : 'eye', 22);
  el.setAttribute('aria-label', show ? 'Parolu gizlət' : 'Parolu göstər');
};
ACTIONS.forgot = () => {
  const ph = $('#authForm [name=ph]'); const p = ph && ph.value.trim();
  open(waLink('Salam, Senmark kabinetinin parolunu unutmuşam.' + (p ? ' Telefon nömrəm: ' + p + '.' : '') + ' Zəhmət olmasa yeni parol təyin edin.'), '_blank');
};
async function submitAuth(reg, f) {
  const btn = $('#authForm button[type=submit]'); btn.disabled = true;
  const phone = normPhone(f.get('ph'));
  if (!phone) { drawAuth(reg ? 'reg' : 'login', 'Telefon nömrəsi düzgün deyil (məs: 050 123 45 67)'); return; }
  const email = `${phone}@senmark.app`, password = f.get('pw');
  try {
    if (reg) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { first_name: f.get('fn').trim(), last_name: f.get('ln').trim(), phone, card: String(f.get('card') || '').replace(/\D/g, ''), seller_code: getSCode() } } });
      if (error) {
        const m = /already|registered/i.test(error.message) ? 'Bu nömrə ilə hesab artıq mövcuddur. Daxil olun.'
          : /database error/i.test(error.message) ? 'Bu nömrə ilə mağazada kart açılıb. Kart nömrənizi düzgün daxil edin və ya bizimlə əlaqə saxlayın.' : error.message;
        return drawAuth('reg', m);
      }
      if (!data.session) return drawAuth('login', 'Qeydiyyat tamamlandı. İndi daxil ola bilərsiniz.');
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) {
        const m = /confirm/i.test(error.message) ? 'Hesab hələ təsdiqlənməyib. Bizimlə əlaqə saxlayın.'
          : /invalid login/i.test(error.message) ? 'Telefon nömrəsi və ya parol yanlışdır'
          : 'Giriş alınmadı: ' + error.message;
        return drawAuth('login', m);
      }
    }
    clearSCode();
    toast('Xoş gəldiniz!');
    ME = null; route();
  } catch (e) { drawAuth(reg ? 'reg' : 'login', 'Bağlantı xətası. Yenidən cəhd edin.'); }
}
const legalLinks = () => `
  <a href="#/legal/privacy">${icon('shield', 22)}Məxfilik siyasəti${icon('chevron', 18)}</a>
  <a href="#/legal/terms">${icon('doc', 22)}İstifadə şərtləri${icon('chevron', 18)}</a>
  <a href="#/legal/bonus">${icon('coin', 22)}Bonus (Sencoin) qaydaları${icon('chevron', 18)}</a>
  <a href="#/legal/delivery">${icon('truck', 22)}Çatdırılma və qaytarma${icon('chevron', 18)}</a>`;

async function drawCabinet(token) {
  const p = ME;
  const qr = qrSvg(p.card_number);
  const name = [p.first_name, p.last_name].filter(Boolean).join(' ');
  $view.innerHTML = `${topbar('Kabinet', `<button class="icon-btn" data-act="logout" aria-label="Çıxış">${icon('logout', 22)}</button>`)}
    <div class="bcard">
      <img class="bc-logo" src="logo-card.png" alt="">
      <div class="bc-tag">${icon('gift', 16)} Bonus Card</div>
      <div class="bc-qr">${qr || '<span>QR</span>'}</div>
      <div class="bc-num">${showCard(p.card_number)}</div>
      <img class="bc-coin" src="coin.png" alt="">
      <div class="bc-slogan">Shop • Earn • Enjoy More</div>
    </div>
    <div class="note" style="text-align:center">${esc(name)} · ${showPhone(p.phone)}</div>
    <div class="balance"><img src="coin.png" alt=""><div><small>Sencoin balansınız</small><b>${fmtS(p.sencoin)}</b><small>≈ ${fmt(p.sencoin * S.sencoin_rate)} · 1 Sencoin = ${S.sencoin_rate.toFixed(2)} ₼</small></div></div>
    <div class="note" style="padding:0 18px 6px">Hər alışdan ${S.bonus_percent}% bonus Sencoin ilə hesabınıza yazılır. Kartı və ya QR-ı mağazada göstərin.</div>
    ${['admin', 'warehouse'].includes(p.role) ? '' : `<div class="codebox"><b>Satıcı və ya komanda kodu</b><div class="tb" style="padding:8px 0 0"><input class="inp" id="ucode" placeholder="sen00000" autocapitalize="none" autocomplete="off"><button class="btn btn-g" data-act="usecode">Təsdiqlə</button></div><div id="ucmsg"></div></div>`}
    <div class="tabs"><button class="on" data-act="ctab" data-t="tx">Bonuslar</button><button data-act="ctab" data-t="ord">Sifarişlər</button></div>
    <div id="ctab"><div class="sentinel"><div class="spin"></div></div></div>
    <div class="group-t" style="padding-top:14px">Məlumat</div>
    <div class="menu">${legalLinks()}
      <button data-act="chpw">${icon('shield', 22)}Parolu dəyiş${icon('chevron', 18)}</button>
      <button data-act="delreq">${icon('trash', 22)}Hesabın silinməsini tələb et${icon('chevron', 18)}</button>
      ${['admin', 'seller', 'warehouse'].includes(p.role) ? `<a href="admin.html">${icon('gear', 22)}Admin panel${icon('chevron', 18)}</a>` : ''}</div>`;
  cabData.token = token;
  try {
    const [tx, od] = await Promise.all([
      sb.from('sm_bonus_tx').select('*').eq('profile_id', p.id).order('created_at', { ascending: false }).limit(40),
      sb.from('sm_orders').select('*').eq('profile_id', p.id).order('created_at', { ascending: false }).limit(30)]);
    cabData.tx = tx.data || []; cabData.od = od.data || [];
  } catch (e) { cabData.tx = []; cabData.od = []; }
  if (token !== routeToken) return;
  drawCabTab('tx');
}
const cabData = { tx: [], od: [] };
function drawCabTab(t) {
  const box = $('#ctab'); if (!box) return;
  $$('.tabs [data-act=ctab]').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  if (t === 'tx') {
    box.innerHTML = cabData.tx.length ? `<div class="list">${cabData.tx.map(x => `<div class="li"><span class="grow">${esc(x.note || (x.kind === 'earn' ? 'Bonus qazanıldı' : 'Sencoin ödənişi'))}<small>${fmtDate(x.created_at)}</small></span><span class="${x.sencoin >= 0 ? 'plus' : 'minus'}">${x.sencoin >= 0 ? '+' : ''}${fmtS(x.sencoin)}</span></div>`).join('')}</div>`
      : emptyBox('Hələ bonus əməliyyatı yoxdur');
  } else {
    box.innerHTML = cabData.od.length ? `<div class="list">${cabData.od.map(o => `<div class="li"><span class="grow"><b>Sifariş</b> · ${fmt(o.total)}<small>${fmtDate(o.created_at)}${o.bonus_sencoin > 0 ? ' · +' + fmtS(o.bonus_sencoin) : ''}</small></span><span class="statp st-${o.status}">${ORDER_LABEL[o.status]}</span></div>`).join('')}</div>`
      : emptyBox('Hələ sifariş yoxdur');
  }
}
ACTIONS.ctab = el => drawCabTab(el.dataset.t);
ACTIONS.usecode = async () => {
  const v = ($('#ucode').value || '').trim(), box = $('#ucmsg'); if (!v) return;
  box.innerHTML = '<div class="note">Yoxlanılır…</div>';
  const { data, error } = await sb.rpc('sm_use_code', { p_code: v });
  if (error) { box.innerHTML = `<div class="err">${esc(error.message)}</div>`; return; }
  clearSCode(); $('#ucode').value = '';
  box.innerHTML = `<div class="okmsg">${data && data.kind === 'team' ? 'Sorğunuz göndərildi. Admin təsdiqlədikdən sonra komandaya qoşulursunuz.' : data && data.same ? 'Bu satıcıya artıq bağlısınız.' : 'Satıcı kodu qəbul edildi.'}</div>`;
};
ACTIONS.logout = async () => { await sb.auth.signOut(); ME = null; cartUseS = false; toast('Çıxış edildi'); route(); };
ACTIONS.chpw = () => drawChPw();
function drawChPw(msg = '', ok = false) {
  $view.innerHTML = `${topbar('Parolu dəyiş')}
    <form class="form" id="pwForm">
      <div class="note" style="padding:4px 2px 8px">Yeni parolu yalnız siz bilirsiniz. Başqası tərəfindən təyin edilmiş parolu dərhal dəyişməyiniz tövsiyə olunur.</div>
      ${msg ? `<div class="${ok ? 'okmsg' : 'err'}">${esc(msg)}</div>` : ''}
      <div class="field"><label>Yeni parol</label><div class="pw"><input name="p1" type="password" minlength="6" required autocomplete="new-password" placeholder="Ən azı 6 simvol"><button type="button" class="eye" data-act="eye" aria-label="Parolu göstər">${icon('eye', 22)}</button></div></div>
      <div class="field"><label>Yeni parol (təkrar)</label><div class="pw"><input name="p2" type="password" minlength="6" required autocomplete="new-password"><button type="button" class="eye" data-act="eye" aria-label="Parolu göstər">${icon('eye', 22)}</button></div></div>
      <button class="btn btn-g btn-lg" type="submit">Yadda saxla</button>
      <button class="btn btn-o btn-lg" type="button" onclick="route()">Ləğv et</button>
    </form>`;
  $('#pwForm').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    if (f.get('p1') !== f.get('p2')) return drawChPw('Parollar eyni deyil');
    const { error } = await sb.auth.updateUser({ password: f.get('p1') });
    if (error) return drawChPw(/different|same/i.test(error.message) ? 'Yeni parol köhnədən fərqli olmalıdır' : 'Parol dəyişmədi: ' + error.message);
    toast('Parol dəyişdi'); route();
  };
}
ACTIONS.delreq = () => {
  if (!ME) return;
  location.href = waLink(`Salam, hesabımın və şəxsi məlumatlarımın silinməsini istəyirəm.\nTelefon: ${showPhone(ME.phone)}\nKart: ${showCard(ME.card_number)}`);
};

/* ---------- Hüquqi mətnlər ---------- */
const LEGAL = {
  privacy: ['Məxfilik siyasəti', `<h3>1. Hansı məlumatları toplayırıq</h3><p>Qeydiyyat zamanı ad, soyad, telefon nömrəsi və bonus kartı nömrəsi; sifarişlər zamanı seçdiyiniz məhsul/xidmət, miqdar və sifariş tarixi saxlanılır.</p>
<h3>2. Məlumatlardan nə üçün istifadə edirik</h3><ul><li>Hesabınızı yaratmaq və sizi tanımaq;</li><li>Sifarişləri qəbul etmək və təsdiqləmək;</li><li>Sencoin bonuslarını hesablamaq və göstərmək;</li><li>Sizinlə sifariş barədə əlaqə saxlamaq.</li></ul>
<h3>3. Üçüncü tərəflər</h3><p>Məlumatlarınız satılmır və reklam məqsədilə üçüncü tərəflərə verilmir. Sifarişin icrası üçün lazım olan minimum məlumat (məsələn, çatdırılma) yalnız satıcı və ya çatdırılma tərəfi ilə bölüşülə bilər. Məlumatlar təhlükəsiz bulud infrastrukturunda (Supabase) saxlanılır.</p>
<h3>4. WhatsApp sifarişləri</h3><p>“Sifariş et” düyməsi sizi WhatsApp-a yönləndirir. Bu zaman WhatsApp-ın öz məxfilik şərtləri də tətbiq olunur.</p>
<h3>5. Saxlama müddəti</h3><p>Məlumatlar hesabınız aktiv olduğu müddətdə və qanunvericiliyin tələb etdiyi müddət ərzində saxlanılır.</p>
<h3>6. Sizin hüquqlarınız</h3><p>Məlumatlarınıza baxmaq, düzəliş etdirmək və ya silinməsini tələb etmək hüququnuz var. Kabinet bölməsində “Hesabın silinməsini tələb et” düyməsi ilə və ya Əlaqə bölməsindən bizə müraciət edə bilərsiniz.</p>
<h3>7. Əlaqə</h3><p>Suallarınız üçün: ${esc(S.email)} və ya WhatsApp.</p>
<p class="note">Son yenilənmə: 2026. Bu mətn ümumi məlumat xarakterlidir və hüquqşünas tərəfindən yoxlanılması tövsiyə olunur.</p>`],
  terms: ['İstifadə şərtləri', `<h3>1. Ümumi</h3><p>Senmark (Senz Group) məhsul və xidmətlərin təqdim olunduğu marketplace platformasıdır. Saytdan istifadə etməklə bu şərtləri qəbul etmiş olursunuz.</p>
<h3>2. Sifarişlər</h3><p>Sifariş WhatsApp vasitəsilə verilir və Senmark tərəfindən təsdiqləndikdən sonra qüvvəyə minir. Məhsulun mövcudluğu və qiymətlər dəyişə bilər; təsdiq zamanı yekun qiymət və çatdırılma şərtləri razılaşdırılır.</p>
<h3>3. Qiymətlər</h3><p>Saytda göstərilən qiymətlər Azərbaycan manatı (₼) ilə verilir. Açıq səhvlər (texniki xəta) halında sifariş düzəliş edilmiş qiymətlə təsdiqlənə və ya ləğv edilə bilər.</p>
<h3>4. Hesab</h3><p>Hesabın təhlükəsizliyinə və parolun gizli saxlanmasına istifadəçi cavabdehdir. Yanlış məlumat verilməsi və ya sui-istifadə halında hesab dayandırıla bilər.</p>
<h3>5. Məzmun</h3><p>Saytdakı loqo, dizayn və məzmun Senmark-a məxsusdur və icazəsiz istifadə edilə bilməz.</p>
<h3>6. Məsuliyyət</h3><p>Senmark məhsul və xidmətləri dəqiq təsvir etməyə çalışır, lakin şəkillər real görünüşdən cüzi fərqlənə bilər. Üçüncü tərəf satıcıların məhsulları üçün satıcı ilə birgə məsuliyyət daşıyırıq.</p>
<h3>7. Dəyişikliklər</h3><p>Şərtlər vaxtaşırı yenilənə bilər. Yenilənmiş versiya saytda dərc edildiyi andan qüvvəyə minir.</p>`],
  bonus: ['Bonus (Sencoin) qaydaları', `<h3>Sencoin nədir?</h3><p>Sencoin — Senmark-da hər alışdan qazandığınız bonus vahididir. <b>1 Sencoin = ${S.sencoin_rate.toFixed(2)} ₼</b>.</p>
<h3>Necə qazanılır?</h3><ul><li>Hər alış və xidmətdən <b>${S.bonus_percent}%</b> bonus hesablanır və Sencoin ilə hesabınıza yazılır.</li><li>Bonus sifariş <b>tamamlandıqdan</b> (məhsul təhvil verildikdən / xidmət göstərildikdən) sonra yazılır; ləğv edilən sifarişə bonus verilmir.</li><li>Mağazada bonus kart nömrəsini, QR-ı və ya ad, soyad və telefonunuzu göstərməklə qazanırsınız.</li></ul>
<h3>Necə istifadə olunur?</h3><p>Növbəti alışda Sencoin balansınızı ödənişin bir hissəsi və ya hamısı kimi istifadə edə bilərsiniz. Sencoin ilə ödənilən hissəyə yeni bonus hesablanmır — bonus yalnız nağd ödənilən məbləğə verilir.</p>
<h3>Şərtlər</h3><ul><li>Sencoin nağd pula çevrilmir və başqa hesaba köçürülmür;</li><li>Sifariş geri qaytarıldıqda həmin sifarişdən qazanılan bonus ləğv olunur;</li><li>Sui-istifadə halında Senmark bonusları ləğv etmək hüququnu özündə saxlayır;</li><li>Bonus faizi və Sencoin dəyəri kampaniyalara uyğun dəyişə bilər; dəyişiklik yalnız gələcək alışlara aiddir.</li></ul>`],
  delivery: ['Çatdırılma və qaytarma', `<h3>Çatdırılma</h3><p>Çatdırılma üsulu, müddəti və qiyməti sifariş təsdiqlənərkən WhatsApp-da razılaşdırılır. Sifariş göndərilməzdən əvvəl məhsulun şəkli ilə təsdiqlənir.</p>
<h3>Ödəniş</h3><p>Ödəniş qaydası sifariş təsdiqi zamanı bildirilir. Ödəniş hissəsini Sencoin ilə etmək mümkündür.</p>
<h3>Qaytarma və dəyişdirmə</h3><ul><li>Məhsulu təhvil alarkən yoxlayın; qüsurlu və ya sifarişə uyğun olmayan məhsul barədə dərhal bizə yazın;</li><li>İstifadə edilməmiş, qablaşdırması pozulmamış məhsul qanunvericiliyə uyğun qaydada qaytarıla bilər;</li><li>Fərdi sifarişlə hazırlanan, gigiyena və tez xarab olan məhsullar qanunla nəzərdə tutulan hallar istisna olmaqla qaytarılmır;</li><li>Xidmətlərdə şikayət xidmət göstərildikdən sonra mümkün qədər tez bildirilməlidir.</li></ul>
<h3>Əlaqə</h3><p>Hər hansı problem üçün Əlaqə bölməsindən WhatsApp vasitəsilə bizə yazın.</p>
<p class="note">Qeyd: yekun qaydalar tətbiq olunan qanunvericiliyə uyğun yoxlanılmalıdır.</p>`]
};
function renderLegal(key) {
  const L = LEGAL[key];
  $view.innerHTML = topbar(L ? L[0] : 'Məlumat') + (L ? `<div class="legal">${L[1]}</div>` : emptyBox('Səhifə tapılmadı'));
}

/* ---------- Router ---------- */
async function route() {
  const { name, arg } = parseHash();
  if (curName === 'home') homeScroll = window.scrollY;
  const token = ++routeToken;
  curName = name;
  $top.hidden = !(name === 'home' || name === 'search');
  renderNav();
  if (name !== 'search' && $q.value) $q.value = '';
  if (name === 'search') $q.value = arg;

  if (name === 'home') {
    $view.hidden = true; $home.hidden = false;
    if (!homeBuilt) buildHome();
    requestAnimationFrame(() => window.scrollTo(0, homeScroll));
    return;
  }
  $home.hidden = true; $view.hidden = false; $view.innerHTML = ''; $view.className = 'v-' + name;
  window.scrollTo(0, 0);
  try {
    switch (name) {
      case 'search': renderSearch(token, arg); break;
      case 'cats': await renderCats(token); break;
      case 'cat': await renderCat(token, arg); break;
      case 'list': renderList(token, arg); break;
      case 'places': await renderPlaces(token); break;
      case 'place': renderPlace(token, arg); break;
      case 'p': await renderProduct(token, arg); break;
      case 'cart': await renderCart(token); break;
      case 'contact': await renderContact(); break;
      case 'cabinet': await renderCabinet(token); break;
      case 'legal': renderLegal(arg); break;
      default: go('#/');
    }
  } catch (e) {
    if (token === routeToken) $view.innerHTML = topbar('Xəta') + `<div class="empty">Səhifəni yükləmək alınmadı.<br><button class="btn btn-o" style="max-width:200px;margin:12px auto 0" onclick="location.reload()">Yenilə</button></div>`;
  }
}

/* ---------- Başlanğıc ---------- */
(async function init() {
  setTimeout(() => { $('#splash').classList.add('hide'); }, 2000);
  if (!sb) {
    $('#app').innerHTML = `<div class="setup"><h2>Quraşdırma tələb olunur</h2><p>Supabase məlumatları hələ daxil edilməyib. <b>config.js</b> faylında <code>SUPABASE_URL</code> və <code>SUPABASE_ANON_KEY</code> dəyərlərini doldurun.</p></div>`;
    return;
  }
  history.replaceState({ d: 0 }, '');
  sb.auth.onAuthStateChange(() => { ME = null; });
  await loadSettings();
  if (!sessionStorage.getItem('v_site')) { sessionStorage.setItem('v_site', '1'); try { sb.rpc('sm_track', { p_vid: getVid() }); } catch (e) { } }
  route();
})();

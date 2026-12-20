/* Senmark — ortaq funksiyalar (istifadəçi tətbiqi + admin) */
const CFG = window.SM_CONFIG || {};
const CONFIGURED = !!(CFG.SUPABASE_URL && !String(CFG.SUPABASE_URL).startsWith('BURAYA'));
const sb = (CONFIGURED && window.supabase) ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ---------- İkonlar (24x24, xətt) ---------- */
const ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  tools: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7 6.3 21l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  shirt: '<path d="M8 3L3 6l2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  dumbbell: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
  teddy: '<circle cx="12" cy="13.5" r="6"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="6.5" r="2.5"/><circle cx="10" cy="12.5" r=".7" fill="currentColor"/><circle cx="14" cy="12.5" r=".7" fill="currentColor"/><path d="M10.5 16c.9.7 2.1.7 3 0"/>',
  cup: '<path d="M5 10h12v4a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M9 3.5c0 1.5 1.5 1.5 1.5 3M13 3.5c0 1.5 1.5 1.5 1.5 3"/>',
  book: '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8c-1-3-5-4-5-1.5S10 8 12 8zM12 8c1-3 5-4 5-1.5S14 8 12 8z"/>',
  car: '<path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><path d="M3 12h18"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M9.5 17h5"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
  sofa: '<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 13a2 2 0 0 1 4 0v1h10v-1a2 2 0 0 1 4 0v5H3z"/><path d="M5.5 18v2M18.5 18v2"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  tshirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="1.8"/><path d="M2 19.5h20"/><path d="M10.5 16v3.5M13.5 16v3.5"/>',
  cupcake: '<path d="M6.5 13l1.4 7.5h8.2l1.4-7.5"/><path d="M5 13a3.2 3.2 0 0 1 .9-6.1 4.5 4.5 0 0 1 12.2 0A3.2 3.2 0 0 1 19 13z"/><path d="M12 3.2v-1M10 16v2.5M14 16v2.5"/>',
  flower: '<path d="M12 22v-9"/><path d="M7 4c0 5.5 2 9 5 9s5-3.5 5-9l-2.6 2.2L12 3 9.6 6.2z"/><path d="M12 19c-3.2 0-5-1.4-5-4M12 18c3.2 0 5-1.4 5-4"/>',
  gem: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l-2 6 5 12 5-12-2-6"/>',
  dumbbell2: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  lamp: '<path d="M8.5 3h7l3 9h-13z"/><path d="M12 12v7.5M8 21h8"/>',
  frame: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7.5 18.5c.6-2.6 2.4-4 4.5-4s3.9 1.4 4.5 4"/>',
  building: '<rect x="4" y="3" width="10" height="18" rx="1"/><path d="M14 9h5a1 1 0 0 1 1 1v11h-6"/><path d="M7.5 7h3M7.5 11h3M7.5 15h3M17 13h.01M17 17h.01"/>',
  car2: '<path d="M4 16H3v-4l1.8-4.2A2 2 0 0 1 6.6 6.5h10.8a2 2 0 0 1 1.8 1.3L21 12v4h-1"/><path d="M3 12h18"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/><path d="M9.5 16.5h5"/>',
  eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 6.1A9.6 9.6 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.3 7.7C3.6 9.5 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1M9.9 10a3 3 0 0 0 4.1 4.1"/>',
  crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  percent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9.3c-.6-.9-1.6-1.3-2.9-1.3-1.5 0-2.6.8-2.6 1.9 0 2.7 5.1 1.3 5.1 4.1 0 1.2-1.2 2-2.7 2-1.2 0-2.2-.5-2.8-1.4"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  cart: '<path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.7 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  logout: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  doc: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
  truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  whatsapp: '<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".8" fill="currentColor"/>',
  tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.3 2.5 2 4.2 5 4.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'
};
function icon(name, size = 22, cls = '') {
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.star}</svg>`;
}

/* ---------- Köməkçilər ---------- */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const fmt = n => (Number(n) || 0).toFixed(2) + ' ₼';
const fmtS = n => {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return (Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0$/, '')) + ' Sencoin';
};
function normPhone(v) {
  const d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('994') && d.length === 12) return d;
  if (d.startsWith('0') && d.length === 10) return '994' + d.slice(1);
  if (d.length === 9) return '994' + d;
  return null;
}
function showPhone(p) {
  if (!p) return '';
  const d = String(p).replace(/\D/g, '');
  const l = d.startsWith('994') ? '0' + d.slice(3) : d;
  return l.length === 10 ? `${l.slice(0, 3)} ${l.slice(3, 6)} ${l.slice(6, 8)} ${l.slice(8)}` : l;
}
function showCard(c) { return String(c || '').replace(/(\d{4})(?=\d)/g, '$1 '); }
function fmtDate(d) {
  if (!d) return '';
  const x = new Date(d);
  const p = n => String(n).padStart(2, '0');
  return `${p(x.getDate())}.${p(x.getMonth() + 1)}.${x.getFullYear()} ${p(x.getHours())}:${p(x.getMinutes())}`;
}
const STATUS_LABEL = { available: 'Mövcuddur', order_only: 'Sifarişlə hazırlanır', sold_out: 'Bitib' };
const ORDER_LABEL = { new: 'Yeni', confirmed: 'Təsdiqləndi', completed: 'Tamamlandı', cancelled: 'Ləğv edildi' };

let S = {
  bonus_percent: 5, sencoin_rate: 0.6, whatsapp: '994777171237',
  instagram: 'https://www.instagram.com/senmark.az', tiktok: 'https://www.tiktok.com/@senmark.az',
  email: 'senzgroups@gmail.com',
  about: 'Senmark — sizin üçün seçilmiş məhsulları və etibarlı xidmətləri bir yerə topladığımız marketplace-dir.\n\nƏl işi məhsullardan hədiyyəliklərə, gözəllik və ev məhsullarından peşəkar xidmətlərə qədər hər şeyi sadə və rahat şəkildə tapa bilərsiniz.\n\nHər alışınızdan Sencoin qazanın, növbəti alışda isə ondan ödənişdə istifadə edin. Bizimlə olduğunuz üçün təşəkkür edirik!'
};
/* Rəngli kateqoriya ikonları (64x64) */
const CICONS = {
  sofa: '<rect x="12" y="18" width="40" height="20" rx="7" fill="#2f8f6a"/><rect x="5" y="28" width="12" height="22" rx="6" fill="#277d5b"/><rect x="47" y="28" width="12" height="22" rx="6" fill="#277d5b"/><rect x="10" y="34" width="44" height="16" rx="6" fill="#3fae82"/><rect x="17" y="22" width="13" height="12" rx="4" fill="#9adcb6"/><rect x="34" y="22" width="13" height="12" rx="4" fill="#9adcb6"/><rect x="12" y="50" width="5" height="7" rx="2" fill="#8a5a3b"/><rect x="47" y="50" width="5" height="7" rx="2" fill="#8a5a3b"/>',
  wrench: '<g transform="rotate(45 32 32)"><rect x="29" y="22" width="6" height="34" rx="3" fill="#9fb1bd"/><path d="M22 6h6v9h8V6h6v12a10 10 0 0 1-20 0z" fill="#6f8696"/></g><g transform="rotate(-45 32 32)"><rect x="29.5" y="30" width="5" height="26" rx="2.5" fill="#cfd6db"/><rect x="26.5" y="8" width="11" height="26" rx="5.5" fill="#f08a3c"/><rect x="26.5" y="14" width="11" height="4" fill="#e0742a"/></g>',
  tshirt: '<path d="M22 8 6 17l6 12 7-3v30h26V26l7 3 6-12-16-9c-1 5-5 8-10 8s-9-3-10-8z" fill="#4a90d9"/><path d="M45 26v30H32V26z" fill="#3b7cc4" opacity=".55"/><path d="M24 8c1 5 5 9 8 9s7-4 8-9" fill="none" stroke="#dcecfb" stroke-width="2.5" stroke-linecap="round"/>',
  laptop: '<rect x="11" y="12" width="42" height="29" rx="4" fill="#33414d"/><rect x="14.5" y="15.5" width="35" height="22" rx="2" fill="#5cc8f0"/><path d="M14.5 15.5h18l-10 22h-8z" fill="#fff" opacity=".28"/><path d="M5 43h54l-4 8c-.5 1-1.500 1.500-2.500 1.500h-41C10.500 52.500 9.500 52 9 51z" fill="#b4c0c9"/><rect x="26" y="44.500" width="12" height="2.500" rx="1.200" fill="#8c99a3"/>',
  cupcake: '<path d="M15 33h34l-4 22c-.2 1-1 1.500-2 1.500H21c-1 0-1.800-.5-2-1.500z" fill="#f08a3c"/><path d="M23 33l2 23M32 33v23M41 33l-2 23" stroke="#d9731f" stroke-width="2"/><path d="M12 33c-3-9 3-14 9-14 1-8 6-12 11-12s10 4 11 12c6 0 12 5 9 14z" fill="#f4a6c0"/><path d="M22 28c3 2 8 2 11 0" stroke="#fff" stroke-opacity=".6" stroke-width="2.500" fill="none" stroke-linecap="round"/><circle cx="32" cy="9" r="4.500" fill="#e5484d"/><path d="M33 5c1-2 3-3 5-3" stroke="#2f8f4a" stroke-width="2" fill="none" stroke-linecap="round"/>',
  teddy: '<circle cx="15" cy="16" r="9" fill="#b9834f"/><circle cx="49" cy="16" r="9" fill="#b9834f"/><circle cx="15" cy="16" r="4.500" fill="#eecaa0"/><circle cx="49" cy="16" r="4.500" fill="#eecaa0"/><circle cx="32" cy="34" r="22" fill="#cf9a64"/><ellipse cx="32" cy="42" rx="10.500" ry="8" fill="#f5dfc4"/><circle cx="24" cy="30" r="2.800" fill="#3b2a1a"/><circle cx="40" cy="30" r="2.800" fill="#3b2a1a"/><ellipse cx="32" cy="38.500" rx="3.500" ry="2.600" fill="#3b2a1a"/><path d="M32 41v3m-4 0c1.500 2 6.500 2 8 0" stroke="#3b2a1a" stroke-width="1.800" fill="none" stroke-linecap="round"/><path d="M24 56l8-4 8 4-3-7h-10z" fill="#e5484d"/><circle cx="32" cy="52" r="2.800" fill="#c93a3f"/>',
  flower: '<path d="M32 60V32" stroke="#2f8f4a" stroke-width="4" stroke-linecap="round"/><path d="M32 50c-10 0-15-5-15-13 9 0 15 5 15 13z" fill="#4cb36a"/><path d="M32 45c9 0 14-4 14-12-8 0-14 4-14 12z" fill="#6cc884"/><path d="M17 12c0 14 6 24 15 24s15-10 15-24l-7 5-8-10-8 10z" fill="#ef6f91"/><path d="M32 7l-8 10c2 10 5 17 8 19 3-2 6-9 8-19z" fill="#f79ab3"/>',
  gem: '<path d="M15 10h34l11 15H4z" fill="#8be0f7"/><path d="M4 25h56L32 57z" fill="#35a4d6"/><path d="M23 25l9 32 9-32M15 10l8 15 9-15 9 15 8-15" stroke="#fff" stroke-opacity=".75" stroke-width="1.600" fill="none" stroke-linejoin="round"/><path d="M4 25l28 32" stroke="#2288b8" stroke-opacity=".35" stroke-width="1.200"/>',
  dumbbell2: '<rect x="16" y="29" width="32" height="6" rx="3" fill="#aab6bf"/><rect x="9" y="17" width="10" height="30" rx="4" fill="#33414d"/><rect x="45" y="17" width="10" height="30" rx="4" fill="#33414d"/><rect x="18" y="22" width="7" height="20" rx="3" fill="#f08a3c"/><rect x="39" y="22" width="7" height="20" rx="3" fill="#f08a3c"/><rect x="3" y="25" width="6" height="14" rx="2.500" fill="#6f8696"/><rect x="55" y="25" width="6" height="14" rx="2.500" fill="#6f8696"/>',
  book: '<path d="M4 14c11-3 22-1 28 5 6-6 17-8 28-5v38c-11-3-22-1-28 5-6-6-17-8-28-5z" fill="#2f8f6a"/><path d="M8 16c9-2 18 0 24 5v33c-6-4-15-6-24-4z" fill="#fff6dd"/><path d="M56 16c-9-2-18 0-24 5v33c6-4 15-6 24-4z" fill="#fffbf0"/><path d="M13 24c5-1 10 0 14 2M13 31c5-1 10 0 14 2M13 38c5-1 10 0 14 2M51 24c-5-1-10 0-14 2M51 31c-5-1-10 0-14 2M51 38c-5-1-10 0-14 2" stroke="#d9c9a3" stroke-width="1.800" stroke-linecap="round" fill="none"/><path d="M42 6v16l-4-3-4 3V8z" fill="#e5484d"/>',
  gift: '<rect x="9" y="27" width="46" height="29" rx="4" fill="#e5484d"/><rect x="6" y="19" width="52" height="11" rx="4" fill="#f2575c"/><rect x="28" y="19" width="8" height="37" fill="#f2b705"/><path d="M32 19C23 5 11 10 16 17c3 4 11 3 16 2zM32 19c9-14 21-9 16-2-3 4-11 3-16 2z" fill="#f7c62a"/><circle cx="32" cy="19" r="3.500" fill="#e0a200"/>',
  car2: '<path d="M5 41l4-12c1.500-4 4-6 8-6h20c4 0 7 2 9 5l8 8c3 1 5 3 5 7v4H5z" fill="#e5484d"/><path d="M14 30c1-2 2-3 4-3h10v10H11zM33 27h6c2 0 3 1 4 2.500L48 37H33z" fill="#bfe6f7"/><path d="M5 45h54v3c0 1-1 2-2 2H7c-1 0-2-1-2-2z" fill="#c43a3f"/><circle cx="17" cy="49" r="7.500" fill="#2b3640"/><circle cx="17" cy="49" r="3.200" fill="#b4c0c9"/><circle cx="47" cy="49" r="7.500" fill="#2b3640"/><circle cx="47" cy="49" r="3.200" fill="#b4c0c9"/><rect x="54" y="36" width="5" height="4" rx="1.500" fill="#ffd95a"/>',
  lamp: '<path d="M17 8h30l9 22H8z" fill="#f2b705"/><path d="M17 8h12L21 30H8z" fill="#ffd95a" opacity=".7"/><rect x="30" y="30" width="4" height="22" rx="2" fill="#8a5a3b"/><ellipse cx="32" cy="55" rx="13" ry="4.500" fill="#8a5a3b"/><ellipse cx="32" cy="54" rx="13" ry="3.500" fill="#a8744d"/>',
  frame: '<rect x="6" y="6" width="52" height="52" rx="5" fill="#d99c00"/><rect x="10" y="10" width="44" height="44" rx="3" fill="#b57f00"/><rect x="13" y="13" width="38" height="38" rx="2" fill="#dff1fb"/><circle cx="32" cy="28" r="8" fill="#f3c9a0"/><path d="M23 27c0-7 4-11 9-11s9 4 9 11c-2-4-5-5-9-5s-7 1-9 5z" fill="#5a3a22"/><path d="M16 51c0-10 7-15 16-15s16 5 16 15z" fill="#2f8f6a"/><path d="M26 38l6 7 6-7" fill="#fff" opacity=".9"/>',
  building: '<rect x="9" y="8" width="29" height="49" rx="3" fill="#5f87a3"/><rect x="38" y="24" width="17" height="33" rx="3" fill="#85abc3"/><g fill="#ffe28a"><rect x="14" y="14" width="6" height="6" rx="1"/><rect x="25" y="14" width="6" height="6" rx="1"/><rect x="14" y="25" width="6" height="6" rx="1"/><rect x="25" y="25" width="6" height="6" rx="1"/><rect x="14" y="36" width="6" height="6" rx="1"/><rect x="25" y="36" width="6" height="6" rx="1"/><rect x="43" y="30" width="6" height="6" rx="1"/><rect x="43" y="41" width="6" height="6" rx="1"/></g><rect x="19" y="47" width="10" height="10" rx="2" fill="#33414d"/><rect x="4" y="56" width="56" height="3" rx="1.500" fill="#4a6275"/>',
  grid: '<rect x="8" y="8" width="22" height="22" rx="6" fill="#4cb36a"/><rect x="34" y="8" width="22" height="22" rx="6" fill="#f2b705"/><rect x="8" y="34" width="22" height="22" rx="6" fill="#4a90d9"/><rect x="34" y="34" width="22" height="22" rx="6" fill="#ef6f91"/>'
};
const cicon = (n, s = 44) => CICONS[n]
  ? `<svg class="cic" width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true">${CICONS[n]}</svg>`
  : icon(n, s);

const DEFAULT_CATS = [
  { slug: 'ev-ve-yasam', name: 'Ev və yaşam', icon: 'sofa' }, { slug: 'xidmetler', name: 'Xidmətlər', icon: 'wrench' },
  { slug: 'moda', name: 'Geyim', icon: 'tshirt' }, { slug: 'elektronika', name: 'Elektronika', icon: 'laptop' },
  { slug: 'zerif-dadlar', name: 'Zərif dadlar', icon: 'cupcake' }, { slug: 'usaq-dunyasi', name: 'Uşaq dünyası', icon: 'teddy' },
  { slug: 'gul-dunyasi', name: 'Gül dünyası', icon: 'flower' }, { slug: 'aksessuar', name: 'Aksessuar', icon: 'gem' },
  { slug: 'idman-hobbi', name: 'İdman və hobbi', icon: 'dumbbell2' }, { slug: 'kitab-ofis', name: 'Kitab və ofis', icon: 'book' },
  { slug: 'hediyyelik', name: 'Hədiyyəlik', icon: 'gift' }, { slug: 'avto', name: 'Avtomobil', icon: 'car2' },
  { slug: 'dekor', name: 'Dekor', icon: 'lamp' }, { slug: 'portret-keramika', name: 'Portret və keramika', icon: 'frame' },
  { slug: 'dasinmaz-emlak', name: 'Daşınmaz əmlak', icon: 'building' },
  { slug: 'diger', name: 'Digər', icon: 'grid' }
];
const DEFAULT_BANNERS = [
  { title: 'Premium məhsullar', subtitle: 'Seçilmiş keyfiyyət', icon: 'crown', color: '#0B3224', link: '#/list/premium' },
  { title: 'Sevimli məkanlar', subtitle: 'Ən yaxşı satıcılar', icon: 'pin', color: '#d98a00', link: '#/places' },
  { title: 'Peşəkar xidmətlər', subtitle: 'Etibarlı ustalar', icon: 'tools', color: '#1b6fb5', link: '#/cat/xidmetler' },
  { title: 'Endirimlər', subtitle: 'Sərfəli qiymətlər', icon: 'percent', color: '#d0342c', link: '#/list/sale' },
  { title: 'Bonuslar', subtitle: 'Hər alışdan Sencoin qazan', icon: 'coin', color: '#8a5a00', link: '#/cabinet' }
];
/* Dolu (brend) ikonlar */
const BRAND = {
  whatsapp: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z',
  tiktok: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z'
};
function brand(name, size = 28) {
  if (!BRAND[name]) return icon(name, size);
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${BRAND[name]}"/></svg>`;
}
async function loadSettings() {
  if (!sb) return;
  try {
    const { data } = await sb.from('sm_settings').select('key,value');
    (data || []).forEach(r => { S[r.key] = r.key === 'bonus_percent' || r.key === 'sencoin_rate' ? parseFloat(r.value) : r.value; });
  } catch (e) { /* standart dəyərlər qalır */ }
}
const bonusS = price => Math.round((Number(price) || 0) * S.bonus_percent / 100 / S.sencoin_rate * 100) / 100;
const waLink = text => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(text)}`;

function toast(msg, ms = 2200) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

function qrSvg(text) {
  try {
    if (!window.qrcode) return '';
    const q = window.qrcode(0, 'M'); q.addData(String(text)); q.make();
    return q.createSvgTag(4, 0).replace(/\s(width|height)="[^"]*"/g, '');
  } catch (e) { return ''; }
}

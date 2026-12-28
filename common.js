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
/* Kateqoriya ikonları: "ti-..." = Tabler (CDN), qalanları öz çəkdiyimiz SVG */
const CICONS = {
  dress: '<path d="M9 3.5 5 6l1.5 3.5L9 8.5"/><path d="M15 3.5 19 6l-1.5 3.5L15 8.5"/><path d="M9 3.5q3 2.5 6 0"/><path d="M9 8.5 8.5 12 5 21h14l-3.5-9L15 8.5"/><path d="M8.5 12h7"/>',
  phone2: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 5.5h3M11 18.5h2"/>',
  ring: '<circle cx="12" cy="15" r="5.5"/><path d="M9.5 6.5h5l1.5 2.2-4 4-4-4z"/><path d="M8 8.7h8"/>',
  racket: '<ellipse cx="9" cy="9" rx="5" ry="6.5" transform="rotate(-45 9 9)"/><path d="M13.5 13.5 20 20M6 6l6 6M10 5l5 5"/><circle cx="19" cy="6" r="1.6"/>'
};
const cicon = (n, s = 30) => (window.CATIMG && window.CATIMG[n])
  ? `<img class="cim" src="${window.CATIMG[n]}" alt="" loading="lazy">`
  : /^ti-/.test(n || '')
  ? `<i class="ti ${esc(n)}" aria-hidden="true"></i>`
  : CICONS[n]
    ? `<svg class="cic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CICONS[n]}</svg>`
    : icon(n, s);
const DEFAULT_CATS = [
  { slug: 'ev-ve-yasam', name: 'Ev və yaşam', icon: 'ci_ev' },
  { slug: 'xidmetler', name: 'Xidmətlər və Biznes', icon: 'ci_xidmet' },
  { slug: 'moda', name: 'Geyim', icon: 'ci_geyim' },
  { slug: 'elektronika', name: 'Elektronika', icon: 'ci_elektronika' },
  { slug: 'zerif-dadlar', name: 'Zərif dadlar', icon: 'ci_dad' },
  { slug: 'usaq-dunyasi', name: 'Uşaq dünyası', icon: 'ci_usaq' },
  { slug: 'gul-dunyasi', name: 'Gül dünyası', icon: 'ci_gul' },
  { slug: 'aksessuar', name: 'Aksessuar və bəzək əşyaları', icon: 'ci_aks' },
  { slug: 'idman-hobbi', name: 'İdman və hobbi', icon: 'ci_idman' },
  { slug: 'kitab-ofis', name: 'Kitab və ofis', icon: 'ci_kitab' },
  { slug: 'hediyyelik', name: 'Hədiyyəlik', icon: 'ci_hed' },
  { slug: 'avto', name: 'Avtomobil', icon: 'ci_avto' },
  { slug: 'portret-keramika', name: 'Əl işi və sənət', icon: 'ci_sen' },
  { slug: 'dasinmaz-emlak', name: 'Daşınmaz əmlak', icon: 'ci_emlak' },
  { slug: 'etirler', name: 'Ətirlər', icon: 'ci_etir' },
  { slug: 'diger', name: 'Digər', icon: 'ci_diger' }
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

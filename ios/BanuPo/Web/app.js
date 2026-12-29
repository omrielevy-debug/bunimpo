window.addEventListener('error', e => { const s = document.getElementById('status'); if (s && !s.dataset.webgl) s.textContent = 'שגיאה: ' + (e.message || e.error); });
{
// ───────── basics
const $ = s => document.querySelector(s);
const phone = $('#phone');
// ── keyboard: lock the screen height so the keyboard only covers the bottom (no jump), then glide things above it
const H0 = { v: innerHeight };
const typing = () => !!document.activeElement?.matches?.('input,textarea');
function lockH() {
  if (matchMedia('(min-width:600px)').matches) { phone.style.height = ''; return; }
  if (!typing()) H0.v = innerHeight;
  phone.style.height = H0.v + 'px';
}
function kbCheck() {
  const vv = window.visualViewport; if (!vv) return;
  const kb = Math.max(0, H0.v - vv.height - vv.offsetTop), open = kb > 120 && typing() && !matchMedia('(min-width:600px)').matches;
  phone.classList.toggle('kb', open);
  phone.classList.toggle('kbdeck', open && !!document.activeElement.closest('#deck'));
  phone.style.setProperty('--kb', (open ? kb : 0) + 'px');
  phone.style.setProperty('--sugMax', Math.max(120, H0.v - kb - 238 - 70 - 12) + 'px');
  phone.style.setProperty('--sugUp', Math.max(120, H0.v - kb - 10 - 70 - 110) + 'px');
  if (open && (scrollY || document.scrollingElement?.scrollTop)) scrollTo(0, 0);   // the browser may scroll to the field; we place it ourselves
}
lockH();
addEventListener('resize', () => { lockH(); kbCheck(); });
addEventListener('orientationchange', () => setTimeout(() => { lockH(); kbCheck(); }, 400));
window.visualViewport?.addEventListener('resize', kbCheck);
window.visualViewport?.addEventListener('scroll', kbCheck);
document.addEventListener('focusin', () => { kbCheck(); setTimeout(kbCheck, 120); setTimeout(kbCheck, 400); });
document.addEventListener('focusout', () => setTimeout(kbCheck, 60));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const R = 6371000, rad = d => d * Math.PI / 180;
const dist = (a, b) => { const dLat = rad(b[1] - a[1]), dLng = rad(b[0] - a[0]); const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const fmtM = m => m < 1000 ? `${Math.round(m / 10) * 10} מ׳` : `${(m / 1000).toFixed(1)} ק״מ`;
const nearWord = m => m <= 50 ? 'צמוד' : m <= 150 ? 'קרוב' : 'בסביבה';
const thisYear = new Date().getFullYear();
const rng = (a, b) => a === b ? `${a}` : `\u2066${a}–${b}\u2069`;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
let toastT; const toast = (t, ms = 2600) => { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, ms); };

const IC = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  house: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',
  crane: '<path d="M6 21V4h2v17M6 4h14M16 4v5M4 21h6"/><path d="M14 9h4v3h-4z"/>',
  pin: '<path d="M12 21c-4-5-7-8.5-7-12a7 7 0 0 1 14 0c0 3.5-3 7-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
  door: '<path d="M5 21V3h14v18M3 21h18"/><path d="M9 7h6v5H9z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  bar: '<path d="M5 5h14l-7 8z"/><path d="M12 13v6M8 19h8"/>',
  food: '<path d="M7 3v18M4 3v5c0 2 6 2 6 0V3"/><path d="M17 3c-3 3-3 7 0 9v9"/>',
  market: '<path d="M3 4h3l2 11h10l2-7H7"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down2: '<path d="M7 7l5 5 5-5M7 13l5 5 5-5"/>',
  rail: '<rect x="6" y="3" width="12" height="13" rx="3"/><path d="M6 10h12M8 21l2-5M16 21l-2-5"/>',
  kg: '<circle cx="12" cy="7" r="3"/><path d="M6 21c0-4 3-7 6-7s6 3 6 7"/><path d="M4 11l3 2M20 11l-3 2"/>',
  school: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/><path d="M21 9v6"/>',
  gym: '<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'
};
const ic = (n, c = 'currentColor', s = 18, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const homeSvg = (c, s = 1) => `<svg width="${44 * s}" height="${56 * s}" viewBox="0 0 44 56" aria-hidden="true"><path d="M22 52l-6-9h12z" fill="${c}"/><circle cx="22" cy="24" r="19" fill="${c}" stroke="#fff" stroke-width="3"/><path d="M14 25l8-7 8 7v8H14z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 33v-4h4v4" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`;

// ───────── palettes (map + UI)
const PAL = {
  t: { land: '#E3E6E2', road: '#F4F6F3', major: '#F9FAF8', casing: '#C9CFC9', bld: '#D0D5CF', park: '#C2D4BE', water: '#93C1C4', label: '#77827E', ink: '#16211F', build: '#0E6E73', zone: '#0A4D51', ren: '#7FB8BB', neu: '#A2A8A3', tama: '#E0A800', tamaD: '#B88700', pinui: '#C2410C' }
};
// turquoise is the system's own colour; a project is coloured by its kind (TAMA 38 yellow, pinui binui orange-red, new building grey)
let pal = 't';
phone.dataset.pal = pal;
const C = () => PAL[pal];
const CAT = { build: 'בבנייה', ren: 'תמ״א 38', zone: 'פינוי בינוי', new: 'בנייה חדשה' };
const catColor = k => C()[k === 'new' ? 'neu' : k];
const tyOf = f => f.rtype === 'pinui' || f.kind === 'plan' ? 'pinui' : f.rtype === 'new' ? 'neu' : 'tama';
// how far along: 0 = request submitted (empty ring), 1 = permit (light), 2 = being built (full)
const lvOf = f => f.kind === 'site' ? (f.o.stage === 'פתיחת תיק' ? 1 : 2) : f.kind === 'permit' ? Math.min(2, stageIdx(f.o)) : 0;
const fCol = f => C()[f.ty || tyOf(f)];
const fLine = f => (f.ty || tyOf(f)) === 'tama' ? C().tamaD : fCol(f);
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
const dotCss = f => { const lv = f.lv ?? lvOf(f); return lv === 0 ? `background:#fff;box-shadow:inset 0 0 0 2px ${fLine(f)}` : lv === 1 ? `background:${rgba(fCol(f), .5)};box-shadow:inset 0 0 0 1.5px ${fLine(f)}` : `background:${fCol(f)}`; };
const badgeCss = f => `background:${fCol(f)};color:${(f.ty || tyOf(f)) === 'tama' ? '#3D2E00' : '#fff'}`;
// a tint of a colour toward white (for steps from weak to strong)
const tint = (h, a) => '#' + [1, 3, 5].map(i => Math.round(255 - (255 - parseInt(h.slice(i, i + 2), 16)) * a).toString(16).padStart(2, '0')).join('');

// ───────── map
fetch('vendor/mapbox-gl-rtl-text.js').then(r => r.text()).then(t => maplibregl.setRTLTextPlugin(URL.createObjectURL(new Blob([t], { type: 'text/javascript' })), true)).catch(() => {});
const name = ['coalesce', ['get', 'name:he'], ['get', 'name']];
const MAJOR = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
function style() {
  const p = C();
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': p.land } },
      { id: 'green', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood']]], paint: { 'fill-color': p.park } },
      { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': p.park } },
      { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': p.water } },
      { id: 'casing', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', MAJOR]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': p.casing, 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 10, 1.5, 16, 13, 19, 34] } },
      { id: 'minor', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'street', 'living_street']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': p.road, 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 12, .6, 16, 7, 19, 22] } },
      { id: 'major', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', MAJOR]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': p.major, 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 10, 1, 16, 11, 19, 30] } },
      { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['rail', 'transit']]], paint: { 'line-color': p.neu, 'line-width': 1.4, 'line-dasharray': [3, 2] } },
      { id: 'bld', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 13, paint: { 'fill-extrusion-color': p.bld, 'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 16, ['coalesce', ['get', 'render_height'], 10]], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': .92 } },
      { id: 'street-names', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14, layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': 11 }, paint: { 'text-color': p.label, 'text-halo-color': p.land, 'text-halo-width': 1.4 } },
      { id: 'hoods', type: 'symbol', source: 'omt', 'source-layer': 'place', filter: ['in', ['get', 'class'], ['literal', ['suburb', 'neighbourhood', 'quarter']]], minzoom: 12, maxzoom: 15.5, layout: { 'text-field': name, 'text-font': ['Noto Sans Bold'], 'text-size': 11 }, paint: { 'text-color': p.label, 'text-halo-color': p.land, 'text-halo-width': 1.6 } }
    ]
  };
}

let mapOk = true;
try { const c = document.createElement('canvas'); mapOk = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { mapOk = false; }
if (!mapOk) { const st = document.getElementById('status'); st.dataset.webgl = 1; st.textContent = 'הדפדפן הזה לא מציג מפות תלת מימד (WebGL כבוי).'; }
const map = new maplibregl.Map({
  container: 'map', style: style(), center: [34.80, 32.075], zoom: 10.7, pitch: 30, bearing: -10,
  attributionControl: false, maxPitch: 85, dragRotate: true, touchPitch: true
});
map.touchZoomRotate.enableRotation();

function paintPal() {
  const p = C();
  const set = (l, k, v) => map.getLayer(l) && map.setPaintProperty(l, k, v);
  set('bg', 'background-color', p.land); set('green', 'fill-color', p.park); set('park', 'fill-color', p.park); set('water', 'fill-color', p.water);
  set('casing', 'line-color', p.casing); set('minor', 'line-color', p.road); set('major', 'line-color', p.major); set('rail', 'line-color', p.neu);
  set('bld', 'fill-extrusion-color', p.bld);
  for (const l of ['street-names', 'hoods']) { set(l, 'text-color', p.label); set(l, 'text-halo-color', p.land); }
  set('cl-halo', 'circle-color', p.build); set('cl', 'circle-color', p.build);
  set('plans-fill', 'fill-color', p.pinui); set('plans-line', 'line-color', p.pinui);
  set('sel', 'circle-stroke-color', p.ink); set('homebld', 'fill-extrusion-color', p.build);
  set('lots-fill', 'fill-color', p.land); set('lots-line', 'line-color', p.label); set('lots-txt', 'text-color', p.label); set('lots-txt', 'text-halo-color', p.land);
  document.querySelector('meta[name=theme-color]').content = p.land;
  renderTags(true); if (home) { setHomeMarker(); renderDeck({ anim: false, cam: false }); }
}

// ───────── data
const D = { projects: [], sites: [], plans: { type: 'FeatureCollection', features: [] }, parking: null, stats: null, updated: null, feats: [], xplan: [], compounds: [], maya: [] };
async function getJ(u) { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); return r.json(); }
const status = t => $('#status').textContent = t;
async function loadData() {
  status('טוען נתוני עירייה…');
  try {
    const [pj, sj, pl, pk, st] = await Promise.all([getJ('data/projects.json'), getJ('data/sites.json'), getJ('data/plans.geojson'), getJ('data/parking.geojson'), getJ('data/stats.json')]);
    D.projects = pj.items; D.sites = sj.items; D.plans = pl; D.parking = pk; D.stats = st; D.updated = pj.updated;
    const d = new Date(pj.updated);
    status(`נתוני עיריית תל אביב-יפו · עודכנו ${d.toLocaleDateString('he-IL')}`);
  } catch (e) {
    status('נתוני העירייה עוד לא נמשכו. הם יגיעו אחרי ההרצה הראשונה של האוטומציה.');
  }
  // signature-stage signals from open government sources (optional: the app works without them)
  try { D.xplan = (await getJ('data/xplan.geojson')).features || []; } catch {}
  try { D.compounds = (await getJ('data/compounds.json')).items || []; } catch {}
  try { D.maya = (await getJ('data/maya.json')).items || []; } catch {}
  try { D.transit = await getJ('data/transit.geojson'); map.getSource('transit')?.setData(D.transit); } catch {}
  try { D.protocols = (await getJ('data/protocols.json')).reqs || []; } catch { D.protocols = []; }
  buildFeats();
  const q = new URLSearchParams(location.search), a = q.get('a');   // opened from a shared link
  if (a && !home) { const [lng, lat] = a.split(',').map(Number); if (isFinite(lng) && isFinite(lat)) { const go = () => goHome([lng, lat], q.get('l') || 'הכתובת'); ready ? setTimeout(go, 600) : map.once('style.load', () => setTimeout(go, 600)); } }
}

const STAGES = ['הוגשה בקשה', 'התקבל היתר', 'בבנייה', 'גמר בנייה', 'אכלוס'];
const stageIdx = p => p.d.occ ? 4 : p.d.done ? 3 : p.d.start ? 2 : p.d.permit ? 1 : 0;
// ── plain words for what a project is and where it stands (approved wording)
const SITE_STAGE = { 'פתיחת תיק': 'נפתח תיק לבנייה, העבודות עוד לא התחילו', 'תחילת עבודות': 'העבודות התחילו: הריסה וגידור', 'עבודות עפר וביסוס': 'חופרים ויוצקים יסודות', 'גמר יסודות': 'היסודות מוכנים, בונים את השלד', 'גמר שלד': 'השלד עומד, עבודות גמר בפנים', 'גמר בניה': 'הבנייה הסתיימה', 'פיצול תיק לבניה בשלבים': 'הבנייה מתבצעת בשלבים' };
const permitOf = f => f.kind === 'permit' ? f.o : f.permit;
function kindLabel(f) {
  const p = permitOf(f), tx = `${p?.type || ''} ${p?.what || ''} ${f.o?.type || ''}`;
  if (f.kind === 'proto') return { tamaNew: 'תמ״א 38 · הריסה ובנייה מחדש', tamaAdd: 'תמ״א 38 · תוספת קומות וחיזוק', new: f.rtype === 'pinui' ? 'פינוי בינוי' : 'בנייה חדשה (לא התחדשות עירונית)' }[f.o.kind] || 'בקשה להיתר';
  if (f.kind === 'plan') return 'פינוי בינוי';
  if (f.rtype === 'tama') return p?.tamaNew || /בני[י]?ה חדשה/.test(tx) ? 'תמ״א 38 · הריסה ובנייה מחדש' : p?.tamaAdd || /תוספ/.test(tx) ? 'תמ״א 38 · תוספת קומות וחיזוק' : 'תמ״א 38';
  if (f.rtype === 'rova') return 'תוספת קומות וחיזוק';
  if (f.rtype === 'pinui') return 'פינוי בינוי';
  return 'בנייה חדשה (לא התחדשות עירונית)';
}
function requestWhat(f) {
  const k = kindLabel(f);
  if (/הריסה ובנייה/.test(k)) return 'להרוס את הבניין ולבנות במקומו בניין חדש (תמ״א 38)';
  if (/תמ״א 38 · תוספת/.test(k)) return 'להוסיף קומות ולחזק את הבניין (תמ״א 38)';
  if (f.rtype === 'rova') return 'להוסיף קומות ולחזק את הבניין (לפי תכנית העירייה שמחליפה את תמ״א 38)';
  if (f.rtype === 'pinui') return 'להרוס ולבנות מחדש במסגרת פינוי בינוי';
  return 'לבנות בניין חדש';
}
// short (for lists) and full (for the card) stage text
function stageTexts(f) {
  if (f.kind === 'site') { const s = f.o.stage, done = s === 'גמר בניה';
    return { short: done ? 'הבנייה הסתיימה' : s === 'פתיחת תיק' ? 'נפתח תיק לבנייה' : 'בבנייה', long: SITE_STAGE[s] ? (done ? SITE_STAGE[s] : `בבנייה: ${SITE_STAGE[s]}`) : 'יש כאן אתר בנייה פעיל' }; }
  if (f.kind === 'proto') return { short: 'נדון בוועדה', long: `הבקשה להיתר נדונה בוועדת התכנון${f.o.decision ? `: ${f.o.decision}` : ''}` };
  if (f.kind === 'permit') { const i = stageIdx(f.o);
    return [{ short: 'הוגשה בקשה להיתר', long: `הוגשה בקשה להיתר: ${requestWhat(f)}` }, { short: 'התקבל היתר', long: 'התקבל היתר, הבנייה עוד לא התחילה' }, { short: 'בבנייה', long: 'בבנייה' }, { short: 'הבנייה הסתיימה', long: 'הבנייה הסתיימה' }, { short: 'אוכלס', long: 'הבניין אוכלס' }][i] || { short: f.stage, long: f.stage }; }
  return { short: f.stage, long: f.stage };
}
// addresses: one building with entrances from several streets, or one request for several buildings
const cleanAddr = a => String(a).replace(/^רחוב\s+/, '').replace(/\s*מס['׳]\s*/, ' ').trim();
function addrHtml(f) {
  const parts = String(f.addr || '').split(/\s*,\s*/).map(cleanAddr).filter(Boolean), nb = permitOf(f)?.nb || f.o?.nb || 1;
  if (parts.length < 2) return `<span class="sub">${esc(parts[0] || '')}</span>`;
  return `<span class="sub">${nb > 1 ? 'בקשה אחת לכמה בניינים יחד:' : 'לבניין יש כניסה מכמה רחובות, וזו אותה בנייה.'}</span><ul class="addrs">${parts.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`;
}
// "פירוט המבוקש" (what the request asks for) as a tidy list in plain words; the city's own wording if it cannot be read
function detailsHtml(w) {
  if (!w) return '';
  const all = String(w).replace(/\s+/g, ' '), L = [];
  // the tail of the city's form (gas tank, kindergarten, who the work is for) says nothing to a neighbour
  const t0 = all.split(/\s*(?:העבודות המבוקשות בהיתר|צובר גז|הגורם עבורו|גן ילדים\s*:?\s*קיים|קיים ממ"ד)/)[0];
  const extra = (t0.match(/פירוט נוסף:\s*(.+)$/) || [])[1];
  const t = t0.replace(/\s*פירוט נוסף:.*$/, '');
  const one = (n, a, b) => +n === 1 ? a : `${n} ${b}`;
  let m;
  // demolition and new building: how many floors come down, then what is planned on each level
  if ((m = t.match(/מספר קומות להריסה[^:]*:\s*(\d+)/))) L.push(one(m[1], 'תיהרס קומה קיימת אחת', 'קומות קיימות ייהרסו'));
  if ((m = t.match(/כמות קומות מגורים:\s*(\d+)/))) L.push(`בבניין החדש: ${m[1]} קומות מגורים`);
  if ((m = t.match(/כמות יח"ד מבוקשות:\s*(\d+)/))) L.push(one(m[1], 'דירה אחת בבניין החדש', 'דירות בבניין החדש'));
  if ((m = t.match(/כמות חנויות:\s*(\d+)/))) L.push(one(m[1], 'חנות אחת', 'חנויות'));
  if ((m = t.match(/כמות מקומות חניה:\s*(\d+)/))) L.push(one(m[1], 'מקום חניה אחד', 'מקומות חניה'));
  if ((m = t.match(/כמות קומות לתוספת:\s*([\d.]+)/))) { const n = +m[1]; L.push(`יתווספו ${String(n).replace(/\.0+$/, '')} קומות${n % 1 ? `<small>${n % 1 === .5 ? 'חצי קומה' : 'קומה לא שלמה'} היא קומת גג קטנה יותר</small>` : ''}`); }
  if ((m = t.match(/כמות יח"ד לתוספת:\s*(\d+)/))) L.push(`${m[1]} דירות חדשות`);
  if ((m = t.match(/מספר יח"ד מורחבות:\s*(\d+)/))) L.push(`${m[1]} דירות קיימות יורחבו`);
  if ((m = t.match(/קומה בה מתבצעת התוספת:\s*((?:קרקע|גג|מרתף|\d+)(?:\s*,\s*(?:קרקע|גג|מרתף|\d+))*)/))) L.push(`באילו קומות: ${m[1].split(/\s*,\s*/).map(x => x === '0' ? 'קרקע' : x).join(', ')}`);
  // a field's value runs until the next field label of the city's form
  const LBL = /\s*,?\s*(?=(?:קומה בה מתבצעת|שטח התוספת|שטח דירה|כיוון התוספת|מבוקשים שינויים|שימוש המקום כיום|שימוש חורג|שימוש נוכחי|שימוש מבוקש|תקופת שימוש|שטח השימוש|למקום יש|בריכה|פירוט המבוקש|הרחבת דיור|תוספת קומות|כמות|מספר|אחר)[^:]{0,60}:)/;
  const grab = re => { const x = t.match(re); if (!x) return null; const v = t.slice(x.index + x[0].length).split(LBL)[0].replace(/[;,.\s]+$/, '').trim(); return v || null; };
  const sq = v => String(+v).replace(/\.0+$/, '');
  if ((m = t.match(/שטח התוספת \(מ"ר\):\s*([\d.]+)/)) && +m[1]) L.push(`תוספת של ${sq(m[1])} מ״ר`);
  if ((m = t.match(/שטח דירה\/משרד לאחר תוספת \(מ"ר\):\s*([\d.]+)/)) && +m[1]) L.push(`שטח הדירה אחרי התוספת: ${sq(m[1])} מ״ר`);
  const dirs = [...t.matchAll(/כיוון התוספת:\s*((?:ל?(?:חזית|אחור|צד)\s*)+)/g)].flatMap(x => x[1].trim().split(/\s+/)).map(x => x.replace(/^ל?/, 'ל'));
  if (dirs.length) L.push(`לאיזה צד מוסיפים: ${[...new Set(dirs)].join(', ')}`);
  if ((m = t.match(/בריכה:.*?מיקום:\s*([^,]+)/)) && !/^(לא|אין)(\s|$)/.test(m[1].trim())) L.push(`בריכה (${esc(m[1].trim())})`);
  let v;
  if ((v = grab(/שימוש מבוקש:\s*/)?.split(/\s*,\s*/)[0])) L.push(`המקום ישמש מעכשיו ל: ${esc(v)}<small>שימוש אחר ממה שאושר בהיתר המקורי (נקרא "שימוש חורג")</small>`);
  if ((v = grab(/מבוקשים שינויים פנימיים(?: הכוללים)?:\s*/)) && !/^אין/.test(v)) L.push(`שינויים בתוך הבניין: ${esc(v.length > 160 ? v.slice(0, 157) + '…' : v)}`);
  const head = t.split(/(?:פירוט המבוקש )?(?:במרתפים|בקומת הקרקע|בקומות|על הגג|בחצר):/)[0];
  if (!/להריסה/.test(t) && (m = head.match(/אחר:\s*(.+?)(?=\s+הרחבת דיור|\s+קומה בה|$)/))) { const o = m[1].split(LBL)[0].replace(/[.,\s]+$/, ''); L.push(`עוד: ${esc(o.length > 160 ? o.slice(0, 157) + '…' : o)}`); }
  const cut = t.length >= 1495, SEC = { 'במרתפים': 'במרתף', 'בקומת הקרקע': 'בקומת הקרקע', 'בקומות': 'בקומות', 'על הגג': 'על הגג', 'בחצר': 'בחצר' };
  const secs = [...t.matchAll(/(?:פירוט המבוקש )?(במרתפים|בקומת הקרקע|בקומות|על הגג|בחצר):\s*/g)];
  secs.forEach((s, k) => {
    let body = t.slice(s.index + s[0].length, k + 1 < secs.length ? secs[k + 1].index : t.length);
    let items = body.split(/\s*[,;]\s*/).map(x => x.replace(/^אחר:\s*/, '').replace(/[.,;\s]+$/, '').trim())
      .filter(x => x && !/:/.test(x) && !/כמות|מספר|גדר בגבולות|\(מטר\)/.test(x));
    if (cut && k === secs.length - 1) items = items.slice(0, -1);   // the city's text is cut here: drop the half-word
    if (items.length) L.push(`${SEC[s[1]]}: ${esc(items.join(', '))}`);
  });
  if (extra && L.length) L.push(`עוד: ${esc(extra.replace(/[.,\s]+$/, ''))}`);
  if (!L.length) return `<div class="det"><b>מה ביקשו</b><span class="muted">${esc(all)}</span></div>`;
  return `<div class="det"><b>מה ביקשו</b><ul>${L.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
}
// ── the noise card of a project near home (approved wording). Levels: FHWA measurements at 15 m, about −6 dB per doubling of distance
const NOISE = {
  demo: { what: ['פטיש הריסה על מחפר', 'מחפר', 'משאיות'], peak: 90 },
  found: { what: ['מקדחה לכלונסאות (עמודי בטון שיוצקים עמוק באדמה כדי שהבניין יעמוד יציב)', 'מחפר', 'משאיות עפר', 'משאבת בטון'], peak: 84 },
  frame: { what: ['עגורן', 'משאבת בטון', 'מערבל בטון', 'מסור בטון, לפעמים'], peak: 90 },
  finish: { what: ['כלי עבודה ומסורים', 'גנרטור'], peak: 85, note: 'העבודות בפנים, אז מבחוץ שומעים פחות.' },
  any: { what: ['מחפר', 'משאיות', 'עגורן', 'משאבת בטון'], peak: 81, note: 'השלב המדויק של העבודות לא ידוע.' }
};
const SITE_NOISE = { 'תחילת עבודות': 'demo', 'עבודות עפר וביסוס': 'found', 'גמר יסודות': 'frame', 'גמר שלד': 'finish' };
function noiseKey(f) {
  if (f.kind === 'site') return f.o.stage === 'גמר בניה' ? 'done' : f.o.stage === 'פתיחת תיק' ? 'none' : SITE_NOISE[f.o.stage] || 'any';
  if (f.kind === 'permit') { const i = stageIdx(f.o); return i >= 3 ? 'done' : i === 2 ? 'any' : 'none'; }
  return 'none';
}
function noiseHtml(f, d) {
  const k = noiseKey(f);
  if (k === 'done') return '';
  if (k === 'none') return `<span class="sub">עוד אין עבודות, אז עוד אין רעש.</span>`;
  const n = NOISE[k];
  let h = `<div class="noise"><b class="nh">רעש מהבנייה הזאת</b>`;
  if (f.kind === 'site' && SITE_STAGE[f.o.stage]) h += `<span>עכשיו: ${esc(SITE_STAGE[f.o.stage].replace(/^העבודות התחילו: /, ''))}</span>`;
  h += `<b>מה שומעים בשלב הזה</b><ul>${n.what.map(w => `<li>${esc(w)}</li>`).join('')}</ul>${n.note ? `<span class="muted">${n.note}</span>` : ''}`;
  if (d != null) {
    const db = Math.round((n.peak - 20 * Math.log10(Math.max(d, 15) / 15)) / 5) * 5;
    const like = db < 57 ? 'שקט יותר משיחה רגילה' : db > 93 ? 'חזק יותר מאופנוע שעובר לידך' : { 60: 'כמו שיחה רגילה', 70: 'כמו שואב אבק בחדר', 80: 'כמו כביש סואן', 90: 'כמו אופנוע שעובר לידך' }[Math.round(db / 10) * 10];
    h += `<b>כמה חזק זה אצלכם (${fmtM(d)} מהבית)</b><span>בערך ${db} דציבל ברגעים הרועשים, ${like}.</span><span class="muted">החישוב מבוסס על מדידות של ציוד בנייה ממרחק 15 מ׳, בלי בניינים באמצע. בניינים שחוסמים את הדרך מורידים את הרעש.</span>`;
  }
  h += `<b>מה החוק מתיר</b><ul><li>ראשון עד חמישי: 07:00–19:00</li><li>ערב שבת וערב חג: עד 17:00</li><li>שבת וחג: אסור להפעיל ציוד בנייה</li></ul><span class="muted">עבודה בלילה מותרת רק בעבודה דחופה או באישור מיוחד, וגם אז צריך להקטין את הרעש.</span>`;
  if (f.kind === 'site' && f.o.night && !/לא/.test(f.o.night)) h += `<span class="sub">באתר הזה אושרו עבודות לילה.</span>`;
  h += `<b>איך מתלוננים</b><ul><li>ביום: מוקד העירייה <a href="tel:106">106</a></li><li>בלילה, בשבת ובחג: משטרה <a href="tel:100">100</a></li><li>אם זה לא נפתר: פנייה למשרד להגנת הסביבה, עם פירוט התלונות הקודמות</li></ul></div>`;
  return h;
}
// what kind of project: TAMA 38, the city's plan that replaces it in the centre ("rova"), pinui binui, or a regular new building.
// A new building inside a pinui binui plan is pinui binui even though its permit is a regular one.
let pinuiAreas = null;
function inPinui(c) {
  pinuiAreas ||= [...D.plans.features.filter(f => f.properties.pinui), ...D.xplan.filter(f => f.properties?.pinui)].map(f => {
    const xs = f.geometry.coordinates.flat(Infinity), lo = xs.filter((_, i) => !(i % 2)), la = xs.filter((_, i) => i % 2);
    return { g: f.geometry, b: [Math.min(...lo), Math.min(...la), Math.max(...lo), Math.max(...la)] };
  });
  return pinuiAreas.some(a => c[0] >= a.b[0] && c[0] <= a.b[2] && c[1] >= a.b[1] && c[1] <= a.b[3] && inGeom(c, a.g));
}
function rtypeOf(p, c) {
  if (p?.tama) return 'tama';
  if (p?.rova) return 'rova';
  if (inPinui(c) && !p?.tamaAdd) return 'pinui';
  return 'new';
}
function buildFeats() {
  const f = [], siteFiles = new Set(); pinuiAreas = null;
  for (const s of D.sites) {
    if (s.file) siteFiles.add(String(s.file));
    const tx = `${s.type || ''} ${s.what || ''}`;
    f.push({ id: 's' + s.id, cat: 'build', c: s.c, kind: 'site', o: s, stage: s.stage || 'אתר בנייה פעיל', addr: s.addr, rtype: /תמ"?א|תמא 38/.test(tx) ? 'tama' : rtypeOf(null, s.c) });
  }
  for (const p of D.projects) {
    const i = stageIdx(p);
    const building = i === 2, rtype = rtypeOf(p, p.c);
    if (building && p.file && siteFiles.has(String(p.file))) { const s = f.find(x => x.kind === 'site' && String(x.o.file) === String(p.file)); if (s) { s.permit = p; s.rtype = rtype; } continue; }
    f.push({ id: 'p' + p.id, cat: building ? 'build' : rtype === 'pinui' ? 'zone' : rtype === 'new' ? 'new' : 'ren', c: p.c, kind: 'permit', o: p, stage: STAGES[i], addr: p.addr, rtype });
  }
  // requests found only in a planning committee protocol (not yet on the city's permit map): added, marked as such
  const onMap = new Set(D.projects.map(p => { const s = String(p.req ?? ''); return s.length === 8 ? `${s.slice(2, 4)}-${s.slice(4)}` : null; }));
  for (const r of D.protocols || []) {
    if (!r.c || onMap.has(r.req) || !['tamaNew', 'tamaAdd', 'new'].includes(r.kind) || r.decision === 'נדחתה') continue;
    const rtype = r.kind === 'new' ? (inPinui(r.c) ? 'pinui' : 'new') : 'tama';
    f.push({ id: 'q' + r.req, cat: rtype === 'tama' ? 'ren' : rtype === 'pinui' ? 'zone' : 'new', c: r.c, kind: 'proto', o: r, stage: r.decision ? `בוועדה: ${r.decision}` : 'נדון בוועדה', addr: r.addr, rtype, proto: true });
  }
  for (const pl of D.plans.features) {
    const a = pl.properties; if (!a.pinui || !a.c) continue;
    f.push({ id: 't' + a.id, cat: 'zone', c: a.c, kind: 'plan', o: a, stage: a.status || 'תכנית', addr: a.name });
  }
  for (const x of f) { const s = stageTexts(x); x.ty = tyOf(x); x.lv = lvOf(x); x.kindTxt = kindLabel(x); x.stage = s.short; x.stageLong = s.long; }
  D.feats = f;
  const fc = { type: 'FeatureCollection', features: f.map((x, i) => ({ type: 'Feature', id: i, geometry: { type: 'Point', coordinates: x.c }, properties: { i, cat: x.cat, ty: x.ty, lv: x.lv } })) };
  const go = () => { map.getSource('proj').setData(fc); map.getSource('plans').setData(D.plans); renderTags(true); };
  ready ? go() : map.once('style.load', go);
}

// how long similar projects took, and an estimate for one project
function estimate(x) {
  const S = D.stats?.tama?.open_occ?.n > 15 ? D.stats.tama : D.stats?.all;
  if (!S) return null;
  let p = x.kind === 'permit' ? x.o : x.permit;
  if (x.kind === 'plan') return { note: 'לפינוי בינוי עדיין אין מספיק נתונים כדי להעריך' };
  let base, span;
  if (p) {
    const i = stageIdx(p);
    if (i >= 4) return { done: true, txt: `אוכלס ב-${new Date(p.d.occ).getFullYear()}` };
    if (i === 3) return { done: true, txt: 'הבנייה הסתיימה' };
    [base, span] = i === 2 ? [p.d.start, S.start_occ] : i === 1 ? [p.d.permit, S.permit_occ] : [p.d.open, S.open_occ];
  } else if (x.kind === 'site' && x.o.start) [base, span] = [x.o.start, S.start_occ];
  if (!base || !span?.p25) return null;
  const y0 = new Date(base).getFullYear() + new Date(base).getMonth() / 12;
  let lo = Math.round(y0 + span.p25), hi = Math.round(y0 + span.p75);
  const late = hi < thisYear;
  lo = Math.max(lo, thisYear); hi = Math.max(hi, lo);
  const hist = S.open_occ?.p25 ? `בפרויקטים דומים בעיר עברו ${rng(S.open_occ.p25, S.open_occ.p75)} שנים מהגשת הבקשה ועד אכלוס` : '';
  return { lo, hi, late, hist, n: span.n };
}
const estTxt = e => !e ? 'אין מספיק נתונים להערכה' : e.note ? e.note : e.done ? e.txt : rng(e.lo, e.hi);

// ───────── layers for our data
let ready = false;
map.once('style.load', () => {
  ready = true;
  const p = C();
  map.addSource('plans', { type: 'geojson', data: D.plans });
  map.addLayer({ id: 'plans-fill', type: 'fill', source: 'plans', minzoom: 13, filter: ['==', ['get', 'pinui'], true], paint: { 'fill-color': p.pinui, 'fill-opacity': .07 } }, 'bld');
  map.addLayer({ id: 'plans-line', type: 'line', source: 'plans', minzoom: 13, filter: ['==', ['get', 'pinui'], true], paint: { 'line-color': p.pinui, 'line-width': 1.5, 'line-dasharray': [2, 2], 'line-opacity': .6 } }, 'bld');
  // light rail (routes, stations, staging areas) and street works, from the city's map
  const LC = ['match', ['get', 'line'], ['red', 'אדום'], '#C8102E', ['green', 'ירוק'], '#1E8C4E', ['purple', 'סגול'], '#6B3FA0', '#5E6A66'], WK = '#3F4A5A';
  map.addSource('transit', { type: 'geojson', data: D.transit || { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'tr-route', type: 'fill', source: 'transit', minzoom: 12, filter: ['==', ['get', 'L'], 'route'], paint: { 'fill-color': LC, 'fill-opacity': .28 } }, 'bld');
  map.addLayer({ id: 'tr-stage', type: 'fill', source: 'transit', minzoom: 13, filter: ['==', ['get', 'L'], 'staging'], paint: { 'fill-color': WK, 'fill-opacity': .16 } }, 'bld');
  map.addLayer({ id: 'tr-stage-l', type: 'line', source: 'transit', minzoom: 13, filter: ['==', ['get', 'L'], 'staging'], paint: { 'line-color': WK, 'line-width': 1.4, 'line-dasharray': [2, 1.5] } }, 'bld');
  map.addLayer({ id: 'tr-night', type: 'fill', source: 'transit', minzoom: 13, filter: ['==', ['get', 'L'], 'nightworks'], paint: { 'fill-color': '#2C3E8C', 'fill-opacity': .16 } }, 'bld');
  map.addLayer({ id: 'tr-night-l', type: 'line', source: 'transit', minzoom: 13, filter: ['==', ['get', 'L'], 'nightworks'], paint: { 'line-color': '#2C3E8C', 'line-width': 1.2, 'line-dasharray': [1, 1.5] } }, 'bld');
  map.addLayer({ id: 'tr-st', type: 'circle', source: 'transit', minzoom: 13, filter: ['==', ['get', 'L'], 'station'], paint: { 'circle-color': '#fff', 'circle-radius': 4.5, 'circle-stroke-width': 2.5, 'circle-stroke-color': LC } });
  map.addLayer({ id: 'tr-road', type: 'circle', source: 'transit', minzoom: 13, filter: ['==', ['get', 'L'], 'roadworks'], paint: { 'circle-color': WK, 'circle-radius': 4.5, 'circle-stroke-width': 1.5, 'circle-stroke-color': '#fff' } });
  map.addSource('rings', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'rings', type: 'line', source: 'rings', paint: { 'line-color': ['get', 'col'], 'line-width': ['match', ['get', 'r'], 50, 3, 150, 2.5, 2], 'line-dasharray': [3, 2] } });
  map.addSource('proj', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, cluster: true, clusterMaxZoom: 13, clusterRadius: 48 });
  map.addLayer({ id: 'cl-halo', type: 'circle', source: 'proj', filter: ['has', 'point_count'], paint: { 'circle-color': p.build, 'circle-opacity': .18, 'circle-radius': ['step', ['get', 'point_count'], 24, 20, 29, 60, 34] } });
  map.addLayer({ id: 'cl', type: 'circle', source: 'proj', filter: ['has', 'point_count'], paint: { 'circle-color': p.build, 'circle-radius': ['step', ['get', 'point_count'], 16, 20, 20, 60, 24], 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' } });
  map.addLayer({ id: 'cl-n', type: 'symbol', source: 'proj', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } });
  const ptCol = ['match', ['get', 'ty'], 'pinui', p.pinui, 'neu', p.neu, p.tama], ptLine = ['match', ['get', 'ty'], 'pinui', p.pinui, 'neu', p.neu, p.tamaD];
  map.addLayer({ id: 'pt', type: 'circle', source: 'proj', maxzoom: 16, filter: ['!', ['has', 'point_count']], paint: {
    'circle-color': ['case', ['==', ['get', 'lv'], 0], '#ffffff', ptCol], 'circle-opacity': ['case', ['==', ['get', 'lv'], 1], .55, 1],
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 13, 4, 16, 7],
    'circle-stroke-width': ['case', ['==', ['get', 'lv'], 0], 2.2, 1.8], 'circle-stroke-color': ['case', ['==', ['get', 'lv'], 0], ptLine, '#ffffff'] } });
  // empty lots: buildings that were demolished and not yet rebuilt (the base map may still draw the old building)
  map.addSource('lots', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'lots-fill', type: 'fill', source: 'lots', paint: { 'fill-color': p.land, 'fill-opacity': .95 } });
  map.addLayer({ id: 'lots-line', type: 'line', source: 'lots', paint: { 'line-color': p.label, 'line-width': 1.4, 'line-dasharray': [2, 2] } });
  map.addLayer({ id: 'lots-txt', type: 'symbol', source: 'lots', minzoom: 15.5, layout: { 'text-field': ['get', 'lbl'], 'text-size': 11, 'text-font': ['Noto Sans Regular'], 'text-max-width': 7 }, paint: { 'text-color': p.label, 'text-halo-color': p.land, 'text-halo-width': 1.2 } });
  map.addSource('homebld', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'homebld', type: 'fill-extrusion', source: 'homebld', paint: { 'fill-extrusion-color': p.build, 'fill-extrusion-height': ['+', ['get', 'h'], .6], 'fill-extrusion-base': ['get', 'b'], 'fill-extrusion-opacity': 1 } });
  for (const l of ['cl-halo', 'cl', 'cl-n', 'pt', 'plans-fill', 'plans-line']) map.setLayoutProperty(l, 'visibility', 'none');
  map.addSource('anim', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addSource('anim2', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'anim', type: 'fill-extrusion', source: 'anim', paint: { 'fill-extrusion-color': ['get', 'col'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-base': ['get', 'b'], 'fill-extrusion-opacity': 1 } });
  map.addLayer({ id: 'anim2', type: 'fill-extrusion', source: 'anim2', paint: { 'fill-extrusion-color': ['get', 'col'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-base': ['get', 'b'], 'fill-extrusion-opacity': .55 } });
  map.addSource('sel', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'sel', type: 'circle', source: 'sel', paint: { 'circle-radius': 13, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-width': 3, 'circle-stroke-color': p.ink } });
  loadData();
});

map.on('click', 'cl', e => { const f = e.features[0]; map.getSource('proj').getClusterExpansionZoom(f.properties.cluster_id).then(z => map.easeTo({ center: f.geometry.coordinates, zoom: z + .3 })); });
map.on('click', 'pt', e => { e.preventDefault(); openProject(D.feats[e.features[0].properties.i]); });
for (const l of ['cl', 'pt']) { map.on('mouseenter', l, () => map.getCanvas().style.cursor = 'pointer'); map.on('mouseleave', l, () => map.getCanvas().style.cursor = ''); }

// ───────── tags at close zoom (labels like "פינוי בינוי · 140 מ׳")
const tagMarkers = new Map(); let selId = null;
function renderTags(force) {
  const show = map.getZoom() >= 16 && !phone.classList.contains('street');
  const want = new Set();
  if (show) {
    const b = map.getBounds(), ctr = map.getCenter().toArray();
    D.feats.filter(f => b.contains(f.c) && !(home && dist([home.lng, home.lat], f.c) < 15)).map(f => [f, dist(ctr, f.c)]).sort((a, b) => a[1] - b[1]).slice(0, 30).forEach(([f]) => want.add(f.id));
  }
  for (const [id, m] of tagMarkers) if (!want.has(id) || force) { m.remove(); tagMarkers.delete(id); }
  for (const id of want) {
    if (tagMarkers.has(id)) continue;
    const f = D.feats.find(x => x.id === id);
    const el = document.createElement('div');
    const dH = home ? dist([home.lng, home.lat], f.c) : null, far = dH == null || dH > 2500;   // farther than 2.5 km: a coloured dot, no distance
    el.className = 'tag' + (id === selId ? ' sel' : '') + (far ? ' dot' : '') + (f.proto ? ' proto' : '');
    el.setAttribute('aria-label', CAT[f.cat]);
    el.innerHTML = `<i style="${dotCss(f)}"></i>${far ? '' : esc(fmtM(dH))}`;
    el.addEventListener('click', ev => { ev.stopPropagation(); openProject(f); });
    const sn = snapOf(f);
    const m = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(sn.c).addTo(map); m._h = sn.h; m._c = sn.c;
    tagMarkers.set(id, m); liftTag(m);
  }
}
// ── a project's building: the base map's polygon the point is in, or the one whose wall is nearest (up to 20 m)
function bldAt(c, box = 70) {
  if (!map.getLayer('bld') || map.getZoom() < 15.5) return null;
  const pt = map.project(c);
  const cand = map.queryRenderedFeatures([[pt.x - box, pt.y - box], [pt.x + box, pt.y + box]], { layers: ['bld'] }).flatMap(f => partsOf(f).map(poly => ({ f, poly })));
  if (!cand.length) return null;
  const hit = cand.find(x => pip(c, x.poly)) || cand.map(x => [x, edgeDist(c, x.poly)]).filter(x => x[1] <= 20).sort((a, b) => a[1] - b[1])[0]?.[0];
  if (!hit) return null;
  const r0 = hit.poly[0], n = r0.length - 1 || 1, cx = r0.slice(0, n).reduce((a, q) => a + q[0], 0) / n, cy = r0.slice(0, n).reduce((a, q) => a + q[1], 0) / n;
  const gone = hit.f.id != null && lotHidden.has(hit.f.id);
  return { id: hit.f.id, poly: hit.poly, c: pip([cx, cy], hit.poly) ? [cx, cy] : c, h: gone ? 0 : hit.f.properties.render_height || 10, b: hit.f.properties.render_min_height || 0, gone };
}
const snaps = new Map();
function snapOf(f) {
  if (snaps.has(f.id)) return snaps.get(f.id);
  const b = bldAt(f.c), s = b ? { c: b.c, h: b.h } : { c: f.c, h: 0 };
  if (b) snaps.set(f.id, s);
  return s;
}
function liftTag(m) {
  let dy = 0;
  try { const tr = map.transform, mc = maplibregl.MercatorCoordinate.fromLngLat(m._c); dy = tr.coordinatePoint(mc, m._h + .5).y - tr.coordinatePoint(mc, 0).y; } catch {}
  m.setOffset([0, isFinite(dy) ? dy : 0]);
}
map.on('move', () => { for (const m of tagMarkers.values()) liftTag(m); });
map.on('moveend', () => renderTags());
map.on('zoomend', () => renderTags());

// ───────── home, search
let home = null, homeMarker = null, homeMatch = null, homePlan = null, homeSig = null;
function setHomeMarker() {
  homeMarker?.remove();
  const el = document.createElement('div'); el.className = 'home';
  el.innerHTML = `<span>${esc(home.label)}</span>${homeSvg(C().ink)}`;
  homeMarker = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, 4] }).setLngLat([home.lng, home.lat]).addTo(map);
  liftHome();
}
// the home icon stands on the roof: lift it by the building's height as seen from the current camera
function liftHome() {
  if (!homeMarker || !home) return;
  let dy = 0;
  try { const tr = map.transform, mc = maplibregl.MercatorCoordinate.fromLngLat([home.lng, home.lat]); dy = tr.coordinatePoint(mc, homeH + .4).y - tr.coordinatePoint(mc, 0).y; } catch {}
  homeMarker.setOffset([0, 4 + (isFinite(dy) ? dy : 0)]);
}
map.on('move', liftHome);
function circle(c, r, n = 72) { const pts = []; for (let i = 0; i <= n; i++) { const a = 2 * Math.PI * i / n; pts.push([c[0] + r / (R * Math.cos(rad(c[1]))) * 180 / Math.PI * Math.sin(a), c[1] + r / R * 180 / Math.PI * Math.cos(a)]); } return pts; }
function pip(pt, poly) { let ins = false; for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) ins = !ins; } return ins; }
const inGeom = (pt, g) => g && (g.type === 'Polygon' ? pip(pt, g.coordinates) : g.type === 'MultiPolygon' ? g.coordinates.some(p => pip(pt, p)) : false);

const NOM = 'https://nominatim.openstreetmap.org';
async function geocode(q) {
  const u = `${NOM}/search?format=jsonv2&addressdetails=1&limit=1&accept-language=he&countrycodes=il&viewbox=34.739,32.147,34.852,32.029&bounded=1&q=${encodeURIComponent(q + ', תל אביב-יפו')}`;
  const r = await fetch(u); const j = await r.json(); return j[0];
}
async function reverse(ll) {
  try { const r = await fetch(`${NOM}/reverse?format=jsonv2&zoom=18&accept-language=he&lat=${ll.lat}&lon=${ll.lng}`); return await r.json(); } catch { return null; }
}
const label = (g, fallback) => { const a = g?.address || {}; const s = [a.road || a.pedestrian || a.footway, a.house_number].filter(Boolean).join(' '); return s || fallback; };

// ── suggestions while typing (Photon, built on OpenStreetMap for search-as-you-type; Nominatim does not allow it)
let sugT = null, sugAbort = null;
const sugBox = $('#sugg');
function hideSugg() { sugBox.hidden = true; sugBox.innerHTML = ''; hideGhost(); }
// inline completion: the rest of the first matching address, in grey, after what was typed
let ghostItem = null;
function hideGhost() { ghostItem = null; $('#ghost').hidden = true; }
function showGhost(items) {
  const typed = $('#q').value, x = items.find(y => y.lbl.startsWith(typed.trimStart()) && y.lbl.length > typed.trim().length);
  if (!x) { hideGhost(); return; }
  ghostItem = x;
  $('#ghost').innerHTML = `<i>${esc(typed)}</i><b>${esc(x.lbl.slice(typed.trimStart().length))}</b>`;
  $('#ghost').hidden = false;
}
function takeGhost() {
  const x = ghostItem; if (!x) return false; hideSugg();
  if (x.num) { $('#q').value = x.lbl; $('#q').blur(); goHome(x.c, x.lbl); }
  else { $('#q').value = x.lbl + ' '; $('#q').focus(); }
  return true;
}
$('#ghost').addEventListener('pointerdown', e => { e.preventDefault(); takeGhost(); });
$('#q').addEventListener('input', () => {
  clearTimeout(sugT); const v = $('#q').value.trim();
  hideGhost();
  if (v.length < 2) { hideSugg(); if (!v) showRecent(); return; }
  sugT = setTimeout(async () => {
    try {
      await loadAddr();
      let items = localSuggest(v);
      if (items && items.length) { if ($('#q').value.trim() !== v) return; showSugg(items); return; }
      sugAbort?.abort(); sugAbort = new AbortController();
      const fs = await photon(v, 8, sugAbort.signal);
      const seen = new Set(); items = [];
      for (const f of fs) {
        const a = f.properties || {}, num = a.housenumber, street = a.street || (a.osm_key === 'highway' ? a.name : null);
        if (!street) continue;
        const lbl = num ? `${street} ${num}` : street; if (seen.has(lbl)) continue; seen.add(lbl);
        items.push({ lbl, num: !!num, c: f.geometry.coordinates });
        if (items.length >= 5) break;
      }
      if (!items.length || $('#q').value.trim() !== v) { hideSugg(); return; }
      showSugg(items);
    } catch {}
  }, ADDR ? 60 : 280);
});
const recent = () => { try { return JSON.parse(store.get('recent') || '[]'); } catch { return []; } };
function addRecent(c, lbl) { store.set('recent', JSON.stringify([{ c, lbl }, ...recent().filter(r => r.lbl !== lbl)].slice(0, 3))); }
function showRecent() { const r = recent(), v = $('#q').value.trim(); if (r.length && (!v || v === home?.label)) showSugg(r.map(x => ({ ...x, num: true, recent: true }))); }
function showSugg(items) {
  sugBox.innerHTML = items.map((x, i) => `<button type="button" data-i="${i}" role="option">${ic(x.recent ? 'clock' : x.num ? 'house' : 'pin', 'currentColor', 15)}<span>${esc(x.lbl)}</span>${x.num ? '' : '<small>הוסיפו מספר בית</small>'}</button>`).join('');
  sugBox._items = items; sugBox.hidden = false;
}
sugBox.addEventListener('pointerdown', e => e.preventDefault());   // keep the keyboard while choosing
sugBox.addEventListener('click', e => {
  const b = e.target.closest('[data-i]'); if (!b) return; const x = sugBox._items[+b.dataset.i]; hideSugg();
  if (x.num) { $('#q').value = x.lbl; goHome(x.c, x.lbl); }
  else { $('#q').value = x.lbl + ' '; $('#q').focus(); }
});
$('#sform').addEventListener('submit', async e => {
  e.preventDefault();
  const s = $('#search');
  if (!s.classList.contains('open')) {   // keyboard only when the box itself is tapped
    loadAddr();                                                       // the address list loads while the box opens
    if (s.classList.contains('mid') && !s.classList.contains('left')) { s.classList.add('left'); setTimeout(() => { s.classList.add('open'); showRecent(); }, 380); }   // in the middle: slide left, then the box opens
    else { s.classList.add('open'); showRecent(); }   // in the corner: opens to the right over the tray
    return;
  }
  if (ghostItem && takeGhost()) return;
  const q = $('#q').value.trim(); if (!q) { $('#q').focus(); return; }
  clearTimeout(sugT); sugAbort?.abort(); hideSugg(); toast('מחפש…');
  let r; try { r = await resolveAddress(q); } catch { toast('החיפוש לא זמין כרגע'); return; }
  if (r.c) { $('#q').blur(); goHome(r.c, r.lbl); return; }
  // nothing that really matches: say so and offer close options instead of flying somewhere else
  $('#toast').hidden = true;
  sugBox.innerHTML = `<div class="nf">לא מצאתי את ״${esc(q)}״${r.alts.length ? '. אולי:' : ' בתל אביב-יפו'}</div>` + r.alts.map((x, i) => `<button type="button" data-i="${i}" role="option">${ic(x.num ? 'house' : 'pin', 'currentColor', 15)}<span>${esc(x.lbl)}</span>${x.num ? '' : '<small>הוסיפו מספר בית</small>'}</button>`).join('');
  sugBox._items = r.alts; sugBox.hidden = false;
});

// street names compared loosely: no quotes, geresh, "רחוב", spaces or dashes
const normSt = t => String(t || '').replace(/^(רחוב|רח['׳]?|שדרות|שד['׳]?)\s+/, '').replace(/["'׳״\-\s.]/g, '');
const parseQ = q => { const m = q.match(/\d+[א-ת]?/); return { st: q.replace(/\d+[א-ת]?/, '').replace(/[,]/g, ' ').trim(), num: m ? m[0] : null }; };
async function photon(q, limit = 10, signal) {
  const u = `https://photon.komoot.io/api/?q=${encodeURIComponent(q + ' תל אביב')}&limit=${limit}&bbox=34.739,32.029,34.852,32.147`;
  let r = await fetch(u + '&lang=default', { signal });     // local (Hebrew) street names, not the browser's language
  if (!r.ok) r = await fetch(u, { signal, headers: { 'Accept-Language': 'he' } });
  return (await r.json()).features || [];
}
// ── the city's own address list (loaded once): instant suggestions in Hebrew and exact matches, no outside service
let ADDR = null, addrP = null;
function loadAddr() {
  return addrP ||= getJ('data/addresses.json').then(j => {
    const S = j.streets.map(n => ({ n, k: normSt(n), rows: [] }));
    for (const r of j.a) S[r[0]]?.rows.push(r);
    for (const s of S) s.rows.sort((a, b) => a[1] - b[1] || String(a[2]).localeCompare(String(b[2])));
    return (ADDR = S);
  }).catch(() => null);
}
const addrItem = (s, r) => ({ lbl: `${s.n} ${r[1]}${r[2] || ''}`, num: true, c: [r[3], r[4]], street: s.n, parcel: r[5] ? `${r[5]}/${r[6]}` : null });
function streetsFor(st) {
  const want = normSt(st); if (!want || !ADDR) return [];
  return ADDR.filter(s => s.k.startsWith(want)).concat(ADDR.filter(s => !s.k.startsWith(want) && s.k.includes(want)));
}
function localSuggest(q, max = 5) {
  if (!ADDR) return null;
  const { st, num } = parseQ(q), sts = streetsFor(st);
  if (!sts.length) return [];
  if (!num) return sts.slice(0, max).map(s => ({ lbl: s.n, num: false, c: [s.rows[0][3], s.rows[0][4]], street: s.n }));
  const n = String(parseInt(num)), letter = num.replace(/^\d+/, ''), out = [];
  for (const s of sts) for (const r of s.rows) if (String(r[1]).startsWith(n) && (!letter || r[2] === letter)) out.push([s, r, String(r[1]) === n ? 0 : 1]);
  return out.sort((a, b) => a[2] - b[2] || a[1][1] - b[1][1]).slice(0, max).map(([s, r]) => addrItem(s, r));
}
function localResolve(q) {
  if (!ADDR) return null;
  const { st, num } = parseQ(q), sts = streetsFor(st);
  if (!sts.length) return null;                                         // not a street the city knows: try the outside service
  const s = sts.find(x => x.k === normSt(st)) || sts[0];
  if (!num) return { c: [s.rows[0][3], s.rows[0][4]], lbl: s.n, streetOnly: true };
  const n = parseInt(num), letter = num.replace(/^\d+/, '');
  const hit = s.rows.find(r => r[1] === n && (r[2] || '') === letter) || (!letter && s.rows.find(r => r[1] === n));
  if (hit) return addrItem(s, hit);
  // that number is not on the street: offer the nearest numbers that are
  return { alts: [...s.rows].sort((a, b) => Math.abs(a[1] - n) - Math.abs(b[1] - n)).slice(0, 5).map(r => addrItem(s, r)) };
}
async function resolveAddress(q) {
  await loadAddr();
  const loc = localResolve(q);
  if (loc && !loc.streetOnly) return loc.alts ? { alts: loc.alts } : { c: loc.c, lbl: loc.lbl };
  if (loc?.streetOnly) return { c: loc.c, lbl: loc.lbl };
  const { st, num } = parseQ(q), want = normSt(st);
  const same = name => { const n = normSt(name); return n && want && (n === want || n.startsWith(want) || want.startsWith(n)); };
  let feats = []; try { feats = await photon(q); } catch {}
  const alts = [], seen = new Set();
  for (const f of feats) { const a = f.properties || {}, street = a.street || (a.osm_key === 'highway' ? a.name : null); if (!street) continue; const lbl = a.housenumber ? `${street} ${a.housenumber}` : street; if (seen.has(lbl)) continue; seen.add(lbl); alts.push({ lbl, num: !!a.housenumber, c: f.geometry.coordinates, street, hn: a.housenumber }); }
  // 1) exact street and number
  const exact = alts.find(x => same(x.street) && num && String(x.hn) === num);
  if (exact) return { c: exact.c, lbl: exact.lbl };
  // 2) the city's address search, accepted only if the street it returns is the one typed
  try {
    const g = await geocode(q);
    if (g && same(g.address?.road || g.address?.pedestrian || g.address?.footway)) return { c: [+g.lon, +g.lat], lbl: label(g, q) };
  } catch {}
  // 3) the right street without that number: use the street itself only if no number was asked
  const st1 = alts.find(x => same(x.street) && !x.num);
  if (st1 && !num) return { c: st1.c, lbl: st1.lbl };
  return { alts: alts.slice(0, 5) };
}

const moveDone = fn => new Promise(r => { map.once('moveend', r); fn(); });
const idleOr = ms => new Promise(r => { const t = setTimeout(r, ms); map.once('idle', () => { clearTimeout(t); r(); }); });
let cine = 0;
const wait = ms => new Promise(r => setTimeout(r, ms));
async function closeSearch() {
  const sb = $('#search'), wasOpen = sb.classList.contains('open');
  sb.classList.remove('open'); $('#q').blur(); hideSugg(); $('#toast').hidden = true;
  if (wasOpen) await wait(520);                                     // the box shrinks into the circle
  if (sb.classList.contains('mid')) { sb.classList.remove('mid', 'left'); phone.classList.add('searched'); await wait(650); }   // then the circle drops to its corner
}
// ── moving to another building from a project card, and back to the address that was searched
let origin = null, originMarker = null;
const jumpLabel = f => String(f.addr || '').split(',')[0].trim() || CAT[f.cat] || 'הבניין';
function jumpTo(f) { if (f?.c) goHome(f.c, jumpLabel(f), { fast: true }); }
function backToOrigin() { if (origin) goHome(origin.c, origin.lbl, { fast: true }); }
function showOrigin() {
  originMarker?.remove(); originMarker = null;
  const away = origin && home && (origin.c[0] !== home.lng || origin.c[1] !== home.lat);
  $('#backHome').hidden = !away;
  if (!away) return;
  $('#backHome').textContent = `› חזרה ל${origin.lbl}`;
  const el = document.createElement('button'); el.className = 'home ghost'; el.setAttribute('aria-label', `חזרה ל${origin.lbl}`);
  el.innerHTML = homeSvg(C().ink);
  el.addEventListener('click', e => { e.stopPropagation(); backToOrigin(); });
  originMarker = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(origin.c).addTo(map);
}
$('#backHome').onclick = backToOrigin;
async function goHome(c, lbl, o = {}) {
  const run = ++cine;
  if (!o.fast) { await closeSearch(); origin = { c, lbl }; addRecent(c, lbl); }       // a searched address is the one to come back to
  if (run !== cine) return;
  home = { lng: c[0], lat: c[1], label: lbl }; homeH = 0; homePoly = null;
  phone.classList.add('searched');
  tabs = []; act = -1; selId = null; $('#deck').hidden = true; $('#tip').hidden = true; $('#tray').hidden = true; $('#tray').innerHTML = ''; phone.classList.remove('carded');
  map.getSource('sel')?.setData({ type: 'FeatureCollection', features: [] });
  map.getSource('homebld')?.setData({ type: 'FeatureCollection', features: [] });
  for (const l of ['cl-halo', 'cl', 'cl-n', 'pt', 'plans-fill', 'plans-line']) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', 'visible');
  setHomeMarker();
  homeMatch = D.feats.filter(f => f.kind !== 'plan').map(f => [f, dist(c, f.c)]).filter(x => x[1] < 30).sort((a, b) => a[1] - b[1])[0]?.[0] || null;
  homePlan = D.plans.features.find(f => f.properties.pinui && inGeom(c, f.geometry))?.properties || null;
  homeSig = sigStage(c, lbl);
  const nearF = D.feats.filter(f => f.kind !== 'plan').map(f => [f, dist(c, f.c)]).filter(x => x[1] >= 15 && x[1] <= 300).sort((a, b) => a[1] - b[1])[0]?.[0];
  const ringCol = nearF ? fLine(nearF) : C().neu;
  map.getSource('rings').setData({ type: 'FeatureCollection', features: [300, 150, 50].map(r => ({ type: 'Feature', properties: { r, col: ringCol }, geometry: { type: 'LineString', coordinates: circle(c, r) } })) });
  placesCache = null; clearPois(); showOrigin();
  if (o.fast) {                                  // a short move straight to the building, then its card
    await moveDone(() => map.easeTo({ center: c, zoom: 17.9, pitch: 63, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 1300 }));
    if (run !== cine) return;
    await idleOr(700); highlightHome(); findPlaces();
    tabs.push({ id: ++tabSeq, kind: 'card', k: 'bld' }); act = 0; showTray(); renderDeck({ grow: $('#tray [data-k="bld"]') });
    return;
  }
  showForCard(true);
  // 1) fly in, 2) slow move around the building, 3) settle on a low angled view
  const b0 = map.getBearing();
  await moveDone(() => map.flyTo({ center: c, zoom: 17.2, pitch: 52, bearing: b0 - 35, padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 2600, essential: true }));
  if (run !== cine) return;
  await idleOr(1500); highlightHome();
  let delta = ((bestBearing(c) - map.getBearing() + 540) % 360) - 180;   // end the orbit on a clear view of the house
  if (Math.abs(delta) < 100) delta += (delta < 0 ? -360 : 360);
  if (Math.abs(delta) > 300) delta -= Math.sign(delta) * 360;
  await moveDone(() => map.easeTo({ center: c, bearing: map.getBearing() + delta, pitch: 63, zoom: 17.9, duration: 4200, easing: t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2 }));
  if (run !== cine) return;
  highlightHome(); findPlaces(); showTray(true); maybeCoach();
}
const toM = (c0, q) => [(q[0] - c0[0]) * 111320 * Math.cos(rad(c0[1])), (q[1] - c0[1]) * 110540];
// footprints can arrive as one shape made of many separate buildings: split them into single polygons
const partsOf = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [];
function edgeDist(c, poly) {   // metres from the point to the nearest wall of one polygon
  let best = Infinity;
  for (const r of poly) for (let i = 1; i < r.length; i++) {
    const [ax, ay] = toM(c, r[i - 1]), [bx, by] = toM(c, r[i]), dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}
let homeH = 12, homePoly = null;
function highlightHome() {
  if (!home || !map.getLayer('bld')) return;
  const pt = map.project([home.lng, home.lat]), c = [home.lng, home.lat];
  const fs = map.queryRenderedFeatures([[pt.x - 90, pt.y - 90], [pt.x + 90, pt.y + 90]], { layers: ['bld'] });
  const cand = fs.flatMap(f => partsOf(f).map(poly => ({ f, poly })));
  if (!cand.length) return;
  // exactly one building: the polygon the address is in, otherwise the one whose wall is closest
  const hit = cand.find(x => pip(c, x.poly)) || cand.map(x => [x, edgeDist(c, x.poly)]).sort((a, b) => a[1] - b[1])[0][0];
  if (hit.f.id != null && lotHidden.has(hit.f.id)) { map.getSource('homebld').setData({ type: 'FeatureCollection', features: [] }); homeH = 0; homePoly = null; liftHome(); return; }   // the home building was demolished: no pink building
  const r0 = hit.poly[0], cx = r0.reduce((a, q) => a + q[0], 0) / r0.length, cy = r0.reduce((a, q) => a + q[1], 0) / r0.length;
  const poly = hit.poly.map(r => r.map(([x, y]) => [cx + (x - cx) * 1.02, cy + (y - cy) * 1.02]));
  homeH = hit.f.properties.render_height || 12; homePoly = hit.poly; liftHome();
  map.getSource('homebld').setData({ type: 'Feature', geometry: { type: 'Polygon', coordinates: poly }, properties: { h: homeH + .4, b: hit.f.properties.render_min_height || 0 } });
}
// ── empty lots: a building demolished for rebuilding (TAMA 38/2 or pinui binui) whose works started and have not ended.
// The base map's old building is hidden only when its id belongs to that one building alone; otherwise it is left as is.
const lotHidden = new Set(), lotFeats = new Map();
const demolished = x => { const p = x.kind === 'permit' ? x.o : x.permit, tx = `${p?.type || ''} ${p?.what || ''} ${x.o?.what || ''}`;
  return (p?.tamaNew || x.rtype === 'pinui' || /הריסה/.test(tx)) && (p ? p.d.start && !p.d.done && !p.d.occ : x.kind === 'site'); };
function findLots() {
  if (!home || !map.getLayer('bld') || map.getZoom() < 15.5) return;
  const W = map.getCanvas().clientWidth, H = map.getCanvas().clientHeight;
  let changed = false;
  for (const x of D.feats) {
    if (lotFeats.has(x.id) || !demolished(x) || dist([home.lng, home.lat], x.c) > 900) continue;
    const pt = map.project(x.c); if (pt.x < 0 || pt.y < 0 || pt.x > W || pt.y > H) continue;
    const near = map.queryRenderedFeatures([[pt.x - 40, pt.y - 40], [pt.x + 40, pt.y + 40]], { layers: ['bld'] });
    const hit = near.find(f => partsOf(f).some(poly => pip(x.c, poly)));
    lotFeats.set(x.id, null);
    if (!hit || hit.id == null) continue;
    const same = map.queryRenderedFeatures({ layers: ['bld'], filter: ['==', ['id'], hit.id] });
    const alone = same.every(f => partsOf(f).every(poly => dist(x.c, poly[0][0]) < 80));
    if (!alone) continue;
    lotHidden.add(hit.id); changed = true;
    const lbl = x.rtype === 'pinui' ? 'נהרס · נבנה מחדש בפינוי בינוי' : 'נהרס · נבנה מחדש בתמ״א 38';
    lotFeats.set(x.id, partsOf(hit).map(poly => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: poly }, properties: { lbl } })));
  }
  if (!changed) return;
  map.setFilter('bld', lotHidden.size ? ['!', ['in', ['id'], ['literal', [...lotHidden]]]] : null);
  map.getSource('lots').setData({ type: 'FeatureCollection', features: [...lotFeats.values()].filter(Boolean).flat() });
}
let lotT = null;
map.on('idle', () => { clearTimeout(lotT); lotT = setTimeout(findLots, 150); });
// ── 2. pick the side of the building with nothing tall between the camera and the house
function bestBearing(c) {
  const fs = map.queryRenderedFeatures({ layers: ['bld'] });
  const obs = fs.flatMap(f => partsOf(f).map(p => ({ f, r: p[0] }))).map(({ f, r }) => {
    if (!r) return null;
    const q = [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length];
    const [x, y] = toM(c, q), d = Math.hypot(x, y);
    return { d, az: (Math.atan2(x, y) * 180 / Math.PI + 360) % 360, h: f.properties.render_height || 0 };
  }).filter(o => o && o.d > 12 && o.d < 120);
  let best = 0, bestScore = Infinity;
  for (let b = 0; b < 360; b += 45) {
    const camAz = (b + 180) % 360;   // the camera stands behind the house, looking along the bearing
    const score = obs.reduce((a, o) => { const da = Math.abs(((o.az - camAz + 540) % 360) - 180); return da < 30 && o.h > homeH * .7 ? a + o.h * (1.4 - o.d / 120) : a; }, 0);
    if (score < bestScore - .01) { bestScore = score; best = b; }
  }
  return best;
}

// ───────── places near home (from the OpenStreetMap map data itself)
let placesCache = null, poiMarkers = [];
const PT = { bar: 'בר', food: 'מסעדה', market: 'סופר', rail: 'רכבת קלה', kg: 'גן ילדים', school: 'בית ספר', gym: 'מכון כושר' };
function kindOf(p) {
  const c = p.class, s = p.subclass;
  if (['bar', 'beer', 'nightclub'].includes(c) || ['bar', 'pub', 'biergarten', 'nightclub'].includes(s)) return 'bar';
  if (['restaurant', 'fast_food'].includes(c)) return 'food';
  if (s === 'supermarket' || (c === 'grocery' && s !== 'convenience')) return 'market';
  if (c === 'railway' && ['station', 'halt', 'tram_stop'].includes(s)) return 'rail';
  if (s === 'kindergarten' || c === 'kindergarten' || s === 'childcare') return 'kg';
  if (s === 'school' || (c === 'school' && !s)) return 'school';
  if (['fitness_centre', 'fitness', 'gym'].includes(s) || c === 'fitness') return 'gym';
  return null;
}
function findPlaces() {
  if (!home) return [];
  const c = [home.lng, home.lat], seen = new Set(), out = { bar: [], food: [], market: [], rail: [], kg: [], school: [], gym: [] };
  for (const f of map.querySourceFeatures('omt', { sourceLayer: 'poi' })) {
    const k = kindOf(f.properties); if (!k) continue;
    const nm = f.properties['name:he'] || f.properties.name; if (!nm) continue;
    const pc = f.geometry.coordinates; const d = dist(c, pc);
    if (d > (k === 'rail' ? 2000 : 800) || seen.has(k + nm)) continue; seen.add(k + nm);
    out[k].push({ k, nm, club: f.properties.class === 'nightclub' || f.properties.subclass === 'nightclub', c: pc, d, min: Math.max(1, Math.round(d * 1.25 / 80)) });
  }
  for (const k in out) out[k].sort((a, b) => a.d - b.d).splice(k === 'rail' ? 1 : 2);
  placesCache = out; return out;
}
function clearPois() { poiMarkers.forEach(m => m.remove()); poiMarkers = []; }
function drawPois() {
  clearPois(); if (!placesCache) return;
  for (const k in placesCache) for (const p of placesCache[k]) {
    const el = document.createElement('div'); el.className = 'poi'; el.title = p.nm; el.innerHTML = ic(k, '#fff', 15);
    el.addEventListener('click', ev => { ev.stopPropagation(); openPlace(p); });
    poiMarkers.push(new maplibregl.Marker({ element: el }).setLngLat(p.c).addTo(map));
  }
}
function parkingZone() {
  if (!home || !D.parking) return null;
  return D.parking.features.find(f => inGeom([home.lng, home.lat], f.geometry))?.properties || null;
}

// ───────── share
function shareText() {
  const m = homeMatch, p = m && (m.kind === 'permit' ? m.o : m.permit), e = m && estimate(m);
  let t = `${home.label}: `;
  t += m ? `${m.kindTxt} · ${m.stageLong}` : 'פה גרים בכיף: לא נמצאה בקשה לבנייה בבניין בנתוני העירייה';
  if (e && !e.note && !e.done) t += `. צפי לאכלוס: ${e.lo === e.hi ? e.lo : `${e.lo}–${e.hi}`} (הערכה)`;
  if (homePlan) t += `. בתחום תכנית פינוי בינוי`;
  return `${t}\n${shareUrl()}`;
}
const shareBtn = () => `<button class="btn ghost" id="shareImg">${ic('chat', 'currentColor', 16)}&nbsp;שיתוף</button>`;
const shareUrl = () => `${location.origin}${location.pathname}?a=${home.lng.toFixed(6)},${home.lat.toFixed(6)}&l=${encodeURIComponent(home.label)}`;
// ── the shared image: a square card with the building's details, drawn in the current palette
const plain = s => String(s ?? '').replace(/[\u2066-\u2069]/g, '').replace(/(\d)–(\d)/g, '$1-$2');   // a plain hyphen keeps year ranges in order in RTL
function wrapLines(ctx, text, w) {
  const out = []; let line = '';
  for (const word of plain(text).split(' ')) { const t = line ? line + ' ' + word : word; if (ctx.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; }
  if (line) out.push(line); return out;
}
// the logo on canvas: "BanuPo" and a tower-crane question mark, right edge at R
function drawLogo(g, R, base, size, ink, acc) {
  g.save(); g.direction = 'ltr'; g.textAlign = 'left'; g.font = `800 ${size}px Heebo`;
  const s = size * .74 / 32, qw = 26 * s, w = g.measureText('BanuPo').width, x0 = R - qw - size * .06 - w;
  g.fillStyle = ink; g.fillText('BanuPo', x0, base);
  g.translate(R - qw, base - 32 * s); g.scale(s, s);
  g.fillStyle = ink; g.fillRect(0, 1, 4, 5);
  g.strokeStyle = ink; g.lineWidth = 1.1; g.strokeRect(4.6, 1.6, 19, 4);
  g.lineWidth = .8; g.beginPath(); [4.6, 7, 9.4, 11.8, 14.2, 16.6, 19, 21.4, 23.6].forEach((x, i) => g.lineTo(x, i % 2 ? 1.6 : 5.6)); g.stroke();
  g.lineWidth = 3.4; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(8, 5.6); g.lineTo(8, 11); g.moveTo(22, 5.6); g.lineTo(22, 12.4); g.lineTo(14, 17.4); g.lineTo(14, 24.4); g.stroke();
  g.lineWidth = .9; g.beginPath(); g.moveTo(14, 24.4); g.lineTo(14, 26.6); g.stroke();
  g.fillStyle = acc; g.beginPath(); g.roundRect(11, 26.6, 6, 4.6, .8); g.fill();
  g.restore();
}
async function shareImage() {
  try { await Promise.all(['400 30px Heebo', '700 30px Heebo', '800 30px Heebo'].map(f => document.fonts.load(f))); } catch {}
  const S = 1080, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), c = C(), R = S - 90, W = S - 180;
  g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
  const m = homeMatch, p = m && (m.kind === 'permit' ? m.o : m.permit), e = m && estimate(m);
  const h = [home.lng, home.lat], list = D.feats.filter(f => f !== homeMatch).map(f => [f, dist(h, f.c)]).filter(x => x[1] <= 300).sort((a, b) => a[1] - b[1]);
  // laid out twice: once to measure, once to draw, so the card fits its content and the whole block sits in the middle
  const paint = (dry, top) => {
    let y = top + 88;
    const text = (t, font, color, gap, maxLines = 3) => { g.font = font; g.fillStyle = color; for (const l of wrapLines(g, t, W).slice(0, maxLines)) { if (!dry) g.fillText(l, R, y); y += gap; } };
    const head = (t, color) => { y += 22; if (!dry) { g.fillStyle = color; g.beginPath(); g.arc(R - 9, y - 13, 9, 0, 7); g.fill(); g.font = '700 30px Heebo'; g.fillStyle = c.label; g.fillText(t, R - 30, y); } y += 50; };
    text(home.label, '800 58px Heebo', c.ink, 70, 2);
    head('הבניין', c.build);
    if (m) {
      text(`${m.kindTxt} · ${m.stageLong}`, '700 36px Heebo', c.ink, 48, 3);
      text(`צפי לאכלוס: ${estTxt(e)}${e && !e.done && !e.note ? ' (הערכה)' : ''}`, '400 32px Heebo', c.ink, 46, 2);
    } else text('לא נמצאה בקשה לתמ״א 38 או בנייה פעילה בנתוני העירייה', '400 32px Heebo', c.ink, 46, 2);
    text(homePlan ? `בתחום תכנית פינוי בינוי: ${homePlan.status || homePlan.name || ''}` : 'פינוי בינוי: לא נמצאה תכנית', '400 32px Heebo', c.ink, 46, 2);
    head('בנייה בסביבה', c.ren);
    if (list.length) {
      text(`${list.length} פרויקטים ברדיוס 300 מ׳`, '700 36px Heebo', c.ink, 48, 1);
      const [f, d] = list[0];
      text(`הקרוב: ${f.kindTxt} · ${f.stage} · ${fmtM(d)}`, '400 32px Heebo', c.ink, 46, 2);
    } else text('אין פרויקטים רשומים ברדיוס 300 מ׳', '400 32px Heebo', c.ink, 46, 1);
    head('דיירים', c.zone);
    text('עוד אין תגובות דיירים לבניין הזה', '400 32px Heebo', c.ink, 46, 1);
    return y - 46 + 56;                                   // bottom edge of the card
  };
  const cardH = paint(true, 0), blockH = 96 + cardH + 70, t0 = Math.max(30, (S - blockH) / 2), cardTop = t0 + 96;
  g.fillStyle = c.land; g.fillRect(0, 0, S, S);
  drawLogo(g, R, t0 + 56, 54, c.ink, c.build);
  g.beginPath(); g.roundRect(54, cardTop, S - 108, cardH, 44); g.fillStyle = 'rgba(255,255,255,.88)'; g.fill();
  paint(false, cardTop);
  g.font = '400 26px Heebo'; g.fillStyle = c.label; g.fillText(`נתוני עיריית תל אביב-יפו · ${new Date().toLocaleDateString('he-IL')}`, R, cardTop + cardH + 56);
  return await new Promise(res => cv.toBlob(res, 'image/png'));
}
let shareFile = null;
async function prepareShare() { shareFile = null; const b = await shareImage(); shareFile = b && new File([b], 'BanuPo.png', { type: 'image/png' }); }
async function doShare() {
  const f = shareFile || (await prepareShare(), shareFile);
  const text = `${home.label} · BanuPo?\n${shareUrl()}`;
  if (f && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text }); } catch {} return; }
  if (f) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  try { await navigator.clipboard.writeText(shareUrl()); toast('התמונה ירדה והקישור הועתק'); } catch { toast('התמונה ירדה'); }
}

// ───────── cards
const CARDS = [
  { k: 'bld', t: 'הבניין', i: 'house' }, { k: 'near', t: 'בנייה בסביבה', i: 'crane' }, { k: 'places', t: 'ליד הבית', i: 'pin' },
  { k: 'sun', t: 'שמש', i: 'sun' }, { k: 'apt', t: 'הדירה', i: 'door' }, { k: 'res', t: 'דיירים', i: 'chat' }
];
let tabs = [], act = -1, tabSeq = 0;
const curX = () => curTab()?.sub || curTab()?.x || null;
const curTab = () => tabs[act] || null, curCard = () => curTab()?.kind === 'card' ? curTab().k : null;
const swF = (f, t) => `<span class="sw"><i style="${dotCss(f)};border-radius:50%"></i>${esc(t)}</span>`;
const sw = (c, t, r = '3px') => `<span class="sw"><i style="background:${c};border-radius:${r}"></i>${esc(t)}</span>`;
const row = (a, b, sub = '') => `<div class="row"><div class="l"><span>${a}</span><b>${b}</b></div>${sub ? `<div class="muted" style="margin-top:3px">${sub}</div>` : ''}</div>`;
// ── signature stage: the highest stage that an official source shows, with that source, its date and a link
const SIG = ['התארגנות', 'חתימות', 'תכנית', 'היתר', 'בנייה'];
const normAddr = s => String(s || '').replace(/רחוב|רח'|שדרות|שד'|["'״׳\-–,.]/g, ' ').replace(/\s+/g, ' ').trim();
const mDate = d => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? '' : `${x.getMonth() + 1}.${x.getFullYear()}`; };
function sigStage(c, lbl) {
  const ev = [], m = homeMatch, p = m && (m.kind === 'permit' ? m.o : m.permit);
  const city = { src: 'לפי עיריית תל אביב-יפו', url: null };
  if (m?.kind === 'proto') ev.push({ i: 3, now: true, line: 'הבקשה להיתר נדונה בוועדת התכנון. בדרך כלל זה אומר שהיזם כבר אסף מספיק חתימות.', src: 'לפי פרוטוקול הוועדה', url: m.o.doc, d: m.o.date });
  else if (m && (m.kind === 'site' || p?.d?.start)) ev.push({ i: 4, line: 'יש בנייה פעילה בבניין.', ...city, d: p?.d?.start || m.o?.start });
  else if (p?.d?.permit) ev.push({ i: 3, line: 'התקבל היתר לתמ״א 38. היתר ניתן רק אחרי שהושג הרוב הדרוש.', ...city, d: p.d.permit });
  else if (p) ev.push({ i: 3, now: true, line: 'הוגשה בקשה להיתר. בדרך כלל זה אומר שהיזם כבר אסף מספיק חתימות.', ...city, d: p.d.open });
  const xp = D.xplan.map(f => f.properties && inGeom(c, f.geometry) ? f.properties : null).filter(Boolean)
    .sort((a, b) => (/הפקדה|הכרעה|אישור|תוקף/.test(b.st) - /הפקדה|הכרעה|אישור|תוקף/.test(a.st)) || String(b.d).localeCompare(String(a.d)))[0];
  if (xp) ev.push(/הפקדה|הכרעה|אישור|תוקף/.test(xp.st || '')
    ? { i: 2, line: `תכנית ההתחדשות: ${xp.st}. בדרך כלל זה אומר שרוב הדיירים כבר חתמו.`, src: 'לפי מינהל התכנון', url: xp.url, d: xp.d, dl: 'עודכן', no: xp.no, name: xp.name }
    : { i: 1, line: `הוגשה תכנית התחדשות (${xp.st || 'בבדיקה'}). החתימות כנראה עדיין בתהליך.`, src: 'לפי מינהל התכנון', url: xp.url, d: xp.d, dl: 'עודכן', no: xp.no, name: xp.name });
  if (homePlan && /תוקף|מאושר|אושר|הפקד/.test(`${homePlan.status} ${homePlan.detail}`)) ev.push({ i: 2, line: `תכנית פינוי בינוי: ${homePlan.status}. בדרך כלל זה אומר שרוב הדיירים כבר חתמו.`, src: 'לפי עיריית תל אביב-יפו', url: homePlan.iplan || homePlan.docs, d: homePlan.deposit || homePlan.valid, no: homePlan.no });
  // a declared compound is matched through its plan: same Mavat link, or its plan number appears in the plan's number or name
  const keys = ev.flatMap(e => [e.no, e.url, e.name]).filter(Boolean).map(String);
  const cp = keys.length && D.compounds.find(r => [r.KishurLatar, r.MisparTochnit].filter(Boolean).map(String).some(v => keys.some(k => k === v || k.includes(v) || v.includes(k))));
  if (cp) { const v = Object.values(cp).map(String).join(' '); ev.push({ i: 1, line: `המתחם ״${cp.ShemMitcham || ''}״ הוכרז כמתחם פינוי בינוי${cp.Maslul ? ` (מסלול ${cp.Maslul})` : ''}${cp.Status ? `. סטטוס: ${cp.Status}` : ''}.`, src: 'לפי הרשות הממשלתית להתחדשות עירונית', url: cp.KishurLaMapa || 'https://www.gov.il/he/pages/mappat-hitchadshut-ironit', d: cp.TaarichHachraza?.replace(/^(\d+)\/(\d+)\/(\d+)$/, '$3-$2-$1') }); }
  const ma = D.maya.find(x => normAddr(x.addr) && normAddr(lbl).startsWith(normAddr(x.addr)));
  if (ma) ev.push({ i: 1, line: ma.pct >= (ma.req || 67) ? 'היזם דיווח שהושג הרוב הנדרש.' : 'היזם דיווח שהחתימות בתהליך.', src: `לפי דוח היזם בבורסה${ma.company ? ` (${ma.company})` : ''}`, url: ma.url, d: ma.date, pct: ma.pct, req: ma.req || 67 });
  if (!ev.length) return null;
  ev.sort((a, b) => b.i - a.i);
  return { top: ev[0], maya: ev.find(e => e.pct != null) || null };
}
function sigHtml() {
  const s = homeSig, top = s?.top, i = top ? top.i : -1;
  const sc = C()[homeMatch ? tyOf(homeMatch) === 'neu' ? 'tama' : tyOf(homeMatch) : homePlan ? 'pinui' : 'tama'];
  let h = `<div class="sig"><b class="type">שלב חתימות</b><div class="tracker">${SIG.map((t, k) => `<div class="${k <= i ? 'done' : ''} ${k === i ? 'now' : ''}"><i${k <= i ? ` style="background:${tint(sc, .3 + .7 * k / (SIG.length - 1))}"` : ''}></i><span>${t}</span></div>`).join('')}</div>`;
  if (!top) return h + `<span class="muted">אין מידע רשמי על חתימות בבניין הזה.</span></div>`;
  const src = e => `<span class="muted">${esc(e.src)}${e.d ? ` · ${e.dl ? e.dl + ' ' : ''}${mDate(e.d)}` : ''}${e.url ? ` · <a class="lnk" href="${esc(e.url)}" target="_blank" rel="noopener">למקור ↗</a>` : ''}</span>`;
  h += `<span>${esc(top.line)}</span>` + src(top);
  const mm = s.maya;
  if (mm) h += `<div class="sbar"><b style="width:${Math.min(100, mm.pct)}%;background:${sc}"></b><s style="right:${mm.req}%"></s></div><div class="sm"><span>${mm.pct}% חתמו</span><span>הרוב הנדרש: ${mm.req}%</span></div>` + (mm === top ? '' : src(mm));
  return h + '</div>';
}
function tracker(i, col) { return `<div class="tracker">${STAGES.map((s, k) => `<div class="${k <= i ? 'done' : ''} ${k === i ? 'now' : ''}"><i${col && k <= i ? ` style="background:${col}"` : ''}></i><span>${s}</span></div>`).join('')}</div>`; }
function links(x) {
  const L = [];
  const a = (x?.kind === 'site' ? x.o.archive : null)?.replace(/^https?:\/\/handasa-archive\//i, 'https://archive-binyan.tel-aviv.gov.il/');
  if (a) L.push(`<a class="lnk" href="${esc(a)}" target="_blank" rel="noopener">לתיק הבניין בארכיון העירייה ↗</a>`);
  const sim = x?.kind === 'permit' ? x.o.sim : x?.permit?.sim;
  if (sim && /^https?:/.test(sim)) L.push(`<a class="lnk" href="${esc(sim)}" target="_blank" rel="noopener">הדמיית הבניין ↗</a>`);
  if (x?.kind === 'plan') { if (x.o.docs) L.push(`<a class="lnk" href="${esc(x.o.docs)}" target="_blank" rel="noopener">מסמכי התכנית ↗</a>`); if (x.o.iplan) L.push(`<a class="lnk" href="${esc(x.o.iplan)}" target="_blank" rel="noopener">התכנית במינהל התכנון ↗</a>`); }
  return L.join('');
}

const R_ = {
  bld() {
    const m = homeMatch, c = C();
    let body = `<span class="sub">${esc(home.label)}${m?.o?.file ? ` · תיק בניין ${esc(m.o.file)}` : ''}</span>`;
    if (m?.kind === 'proto') {
      const r = m.o;
      body += `<span class="type" style="font-size:13px;font-weight:700">${esc(m.kindTxt)}</span><span>${esc(m.stageLong)}</span>`;
      body += `<span class="muted src">לפי פרוטוקול ${esc(r.body)}${r.date ? ` מ־${new Date(r.date).toLocaleDateString('he-IL')}` : ''}. הבקשה עוד לא מופיעה במפת ההיתרים של העירייה.</span><a class="lnk" href="${esc(r.doc)}" target="_blank" rel="noopener">לפרוטוקול ↗</a>`;
    } else if (m) {
      const p = m.kind === 'permit' ? m.o : m.permit;
      body += `<span class="type" style="font-size:13px;font-weight:700">${esc(m.kindTxt)}</span>${m.rtype === 'rova' ? '<span class="muted">לפי תכנית העירייה שמחליפה את תמ״א 38</span>' : ''}<span>${esc(m.stageLong)}</span>`;
      if (String(m.addr || '').includes(',')) body += addrHtml(m);
      if (p) body += tracker(stageIdx(p), fCol(m));
      const e = estimate(m);
      body += `<div class="est"><b class="type">צפי לאכלוס: ${esc(estTxt(e))}</b> ${e && !e.done && !e.note ? '<em>הערכה</em>' : ''}${e?.hist ? `<div class="sub" style="margin-top:2px;font-size:12px">${esc(e.hist)}</div>` : ''}</div>`;
      body += detailsHtml(p?.what || m.o.what);
    } else {
      // nothing requested here: just a happy home (signature stage and sharing stay below)
      body += `<div class="happy">${homeSvg(c.build, .5)}<b>פה גרים בכיף</b><span class="muted">לא נמצאה בקשה לבנייה בבניין הזה בנתוני העירייה ובפרוטוקולים של ועדת התכנון.</span></div>`;
      body += sigHtml() + shareBtn();
      return body;
    }
    if (m?.kind !== 'proto') body += srcLine(m && (m.kind === 'permit' ? m.o : m.permit));
    body += sigHtml();
    body += shareBtn();
    body += row('פינוי בינוי', homePlan ? esc(homePlan.status || 'יש תכנית') : 'לא נמצאה תכנית', homePlan ? esc(homePlan.name || '') : '');
    body += links(m) + (homePlan?.docs ? `<a class="lnk" href="${esc(homePlan.docs)}" target="_blank" rel="noopener">מסמכי תכנית הפינוי בינוי ↗</a>` : '');
    return body + `<div class="legend"><span class="sw">${homeSvg(c.ink, .27)}הכתובת</span>${homeMatch ? sw(fCol(homeMatch), 'השלב הנוכחי') : ''}</div>`;
  },
  near() {
    const c = C(), h = [home.lng, home.lat];
    const list = D.feats.filter(f => f !== homeMatch).map(f => [f, dist(h, f.c)]).filter(x => x[1] <= 300).sort((a, b) => a[1] - b[1]);
    const nb = list.find(x => x[0].cat === 'build');
    let head = !nb ? 'אין בנייה פעילה ברדיוס 300 מ׳ מהבניין.' : nb[1] <= 50 ? 'יש פרויקט בבנייה צמוד לבניין. בשעות העבודה יהיה רעש.' : nb[1] <= 150 ? 'יש בנייה קרובה. ייתכנו רעשים בשעות העבודה.' : 'יש בנייה בסביבה, אבל לא צמוד לבניין.';
    if (list.some(x => x[0].kind === 'site' && x[1] <= 150 && x[0].o.night && !/לא/.test(x[0].o.night))) head += ' באחד האתרים הקרובים אושרו עבודות לילה.';
    let body = `<span class="type" style="font-size:14px;font-weight:700">${esc(head)}</span>`;
    body += list.slice(0, 8).map(([f, d]) => `<div class="row" data-f="${esc(f.id)}" style="cursor:pointer"><div class="l"><span>${swF(f, `${f.kindTxt} · ${f.stage}`)}</span><b>${fmtM(d)} · ${nearWord(d)}</b></div><div class="muted" style="margin-top:3px">${esc(String(f.addr || '').split(/\s*,\s*/).map(cleanAddr).join(', '))}${f.addr ? ' · ' : ''}צפי לאכלוס: ${esc(estTxt(estimate(f)))}${estimate(f)?.lo ? ' (הערכה)' : ''}</div></div>`).join('');
    if (!list.length) body += `<div class="empty">אין פרויקטים רשומים ברדיוס 300 מ׳.</div>`;
    body += srcLine(null);
    const lg = (lv, t) => `<span class="sw"><i style="${dotCss({ ty: 'tama', lv })};border-radius:50%"></i>${t}</span>`;
    return body + `<div class="legend">${sw(c.tama, 'תמ״א 38', '50%')}${sw(c.pinui, 'פינוי בינוי', '50%')}${sw(c.neu, 'בנייה חדשה', '50%')}</div><div class="legend">${lg(0, 'הוגשה בקשה')}${lg(1, 'התקבל היתר')}${lg(2, 'בבנייה')}<span>טבעות: 50 · 150 · 300 מ׳</span></div>`;
  },
  places() {
    const P = placesCache || findPlaces() || {}, rows = [];
    for (const k of ['market', 'kg', 'school', 'gym', 'bar', 'food', 'rail']) for (const [i, p] of (P[k] || []).entries()) rows.push(`<div data-p="${k}:${i}" style="cursor:pointer">${row(`${ic(k, 'currentColor', 14)} ${esc(p.nm)}`, `${p.min} דק׳`, `${p.club ? 'מועדון' : PT[k]}${k === 'bar' ? ' · רועש בלילה' : ''} · ${fmtM(p.d)} הליכה`)}</div>`);
    const z = parkingZone();
    rows.push(row('חניה', z ? esc(/אזור/.test(z.label || '') ? z.label : `אזור ${z.label || z.zone}`) : 'לא ידוע', `<a class="lnk" href="https://www.tel-aviv.gov.il/Residents/Transportation/Pages/ParkingArrangements.aspx" target="_blank" rel="noopener">הסדרי חניה ותו חניה באתר העירייה ↗</a>`));
    const leg = Object.entries(PT).map(([k, n]) => `<span class="sw"><span style="width:18px;height:18px;border-radius:50%;background:var(--ink);display:inline-flex;align-items:center;justify-content:center">${ic(k, '#fff', 10)}</span>${n}</span>`).join('');
    return (rows.length > 1 ? '' : '<div class="empty">לא מצאתי מקומות במרחק הליכה במפה. נסו להתקרב.</div>') + rows.join('') + `<div class="legend">${leg}</div>`;
  },
  sun() {
    return `<div style="display:flex;justify-content:space-between;align-items:baseline"><span id="sunT" style="font-size:26px;font-weight:800"></span><span id="sunW" class="muted"></span></div>
      <input id="sunR" type="range" min="5" max="21" step="0.25" aria-label="שעה ביום">
      <div class="grid2" id="faces"></div>
      <div class="legend"><span>הבניינים במפה מקבלים אור לפי השעה</span></div>`;
  },
  apt() {
    return `<div style="display:flex;justify-content:space-between;align-items:center"><span class="muted">מספר דירה</span><span class="step"><button id="aM" aria-label="פחות">−</button><b id="aN">${aptN}</b><button id="aP" aria-label="יותר">+</button></span></div>
      <div id="aptBody"></div>
      <button class="btn" id="aLook">להסתכל מהחלון</button>
      <div class="legend">${sw(C().ren, 'מאומת')}${sw('#F2C46D', 'משוער')}<span>בלי מידע מדיירים, הקומה והצד הם הערכה לפי 4 דירות בקומה</span></div>`;
  },
  res() {
    return `<div class="bar"></div>
      <div class="empty">עוד אין תגובות דיירים לבניין הזה. תגובות מתפרסמות רק אחרי אישור, ורק מדיירים מאומתים.</div>
      <button class="btn" id="compose">כתיבת תגובה</button>
      <div class="legend">${sw(C().ren, 'תומכים')}${sw(C().neu, 'מתלבטים')}${sw(C().zone, 'מתנגדים')}</div>`;
  }
};
let aptN = 7;
const SIDES = [['צפון-מערב', 315, 'מערב, צפון'], ['דרום-מערב', 225, 'מערב, דרום'], ['צפון-מזרח', 45, 'מזרח, צפון'], ['דרום-מזרח', 135, 'מזרח, דרום']];
// ── the home building's real walls: each wall's outward direction (0 = north, 90 = east) from the base map's footprint
const COMPASS = ['צפון', 'צפון-מזרח', 'מזרח', 'דרום-מזרח', 'דרום', 'דרום-מערב', 'מערב', 'צפון-מערב'];
const compass = az => COMPASS[Math.round(((az % 360) + 360) % 360 / 45) % 8];
function facades(poly) {
  const r = poly?.[0]; if (!r || r.length < 4) return [];
  const kx = R * Math.cos(rad(r[0][1])) * Math.PI / 180, ky = R * Math.PI / 180;
  let area = 0; for (let i = 0; i < r.length - 1; i++) area += (r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]);
  const ccw = area > 0, out = [];
  for (let i = 0; i < r.length - 1; i++) {
    const dx = (r[i + 1][0] - r[i][0]) * kx, dy = (r[i + 1][1] - r[i][1]) * ky, len = Math.hypot(dx, dy);
    if (len < 2.5) continue;
    const nx = ccw ? dy : -dy, ny = ccw ? -dx : dx;   // outward normal (east, north)
    out.push({ az: (Math.atan2(nx, ny) * 180 / Math.PI + 360) % 360, len, mid: [(r[i][0] + r[i + 1][0]) / 2, (r[i][1] + r[i + 1][1]) / 2] });
  }
  return out;
}
const angDiff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
function sunOf(azs) {
  const t = new Set(); for (const az of azs) { if (angDiff(az, 90) < 70) t.add('בבוקר'); if (angDiff(az, 180) < 70) t.add('בצהריים'); if (angDiff(az, 270) < 70) t.add('אחר הצהריים'); }
  return t.size ? [...t].join(' ו') : 'כמעט בלי שמש ישירה';
}
// an estimated apartment: 4 per floor, one in each corner; its windows face the building's real walls nearest that corner
function aptInfo(n) {
  const side = SIDES[(n - 1) % 4], floor = Math.ceil(n / 4), fs = facades(homePoly);
  if (!fs.length) { const sun = side[1] === 45 ? 'בבוקר' : side[1] === 135 ? 'בבוקר ובצהריים' : side[1] === 225 ? 'בצהריים ואחר הצהריים' : 'אחר הצהריים'; return { floor, side, sun, dirs: side[2], look: null }; }
  const score = f => angDiff(f.az, side[1]) < 100 ? f.len * Math.cos(rad(angDiff(f.az, side[1]))) : -1;
  const sorted = [...fs].sort((a, b) => score(b) - score(a)), main = sorted[0], second = sorted.find(f => angDiff(f.az, main.az) > 45 && score(f) > 0);
  const names = [...new Set([main, second].filter(Boolean).map(f => compass(f.az)))];
  return { floor, side: [names.join('-') || side[0], main.az, ''], sun: sunOf([main, second].filter(Boolean).map(f => f.az)), dirs: names.join(', '), look: main };
}
function drawApt() {
  const a = aptInfo(aptN), b = $('#aptBody'); if (!b) return;
  $('#aN').textContent = aptN;
  b.innerHTML = `<div style="font-size:18px;font-weight:800">קומה ${a.floor} · חלונות ל${a.dirs} <span class="badge" style="background:#F2C46D;color:var(--ink)">משוער</span></div>${row('כיווני אוויר', `${a.dirs.split(', ').length} · ${a.dirs}`)}${row('שמש ישירה', a.sun)}`;
}
function drawSun() {
  const r = $('#sunR'); if (!r || !home) return;
  const h = +r.value, d = new Date(); d.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0);
  const pos = SunCalc.getPosition(d, home.lat, home.lng), alt = pos.altitude * 180 / Math.PI, az = (pos.azimuth * 180 / Math.PI + 180 + 360) % 360;
  $('#sunT').textContent = d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
  $('#sunW').textContent = alt < 0 ? 'לילה' : h < 11 ? 'בוקר' : h < 14 ? 'צהריים' : h < 17.5 ? 'אחר הצהריים' : 'ערב';
  const F = [['חזית מזרחית', 90], ['חזית דרומית', 180], ['חזית מערבית', 270], ['חזית צפונית', 0]];
  $('#faces').innerHTML = F.map(([n, b]) => { const diff = Math.abs(((az - b + 540) % 360) - 180); const lit = alt > 0 && diff < 80; return `<div class="face ${lit ? 'lit' : ''}">${n}<b>${alt <= 0 ? 'אין שמש' : lit ? 'שמש עכשיו' : 'בצל'}</b></div>`; }).join('');
  if (curCard() !== 'sun' || $('#deck').hidden) return;
  $('#night').style.opacity = alt < -6 ? .5 : alt < 0 ? .32 : alt < 8 ? .14 : 0;
  try { map.setLight({ anchor: 'map', color: alt < 0 ? '#8ea0d0' : '#fff6e8', intensity: alt < 0 ? .25 : .45, position: [1.4, az, Math.max(10, 90 - Math.max(alt, 0))] }); } catch {}
}

const deckOpen = () => !$('#deck').hidden;
const tabName = x => x.kind === 'card' ? CARDS.find(c => c.k === x.k).t : x.x.work ? (x.x.work.L === 'nightworks' ? 'עבודות לילה' : x.x.work.L === 'roadworks' ? 'עבודות בכביש' : 'רכבת קלה') : x.x.place ? x.x.place.nm : x.x.f ? (x.x.d != null ? `${x.x.f.kindTxt} · ${fmtM(x.x.d)}` : x.x.f.kindTxt) : 'מידע';
const tabLead = x => x.x.work ? ic(x.x.work.L === 'station' || x.x.work.L === 'route' || x.x.work.L === 'staging' ? 'rail' : 'crane', 'currentColor', 18, 1.8) : x.x.place ? ic(x.x.place.k, 'currentColor', 18, 1.8) : x.x.f ? `<i class="cdot" style="${dotCss(x.x.f)}"></i>` : ic('pin', 'currentColor', 18, 1.8);
// ── icon tray: the six cards, plus a temporary icon for a project or place; the open card is joined to its icon
// first visit only: the tray icons pulse in a slow wave and a bubble says what they are for, until an icon is tapped
function maybeCoach() {
  if (store.get('coached')) return;
  setTimeout(() => {
    const bs = [...document.querySelectorAll('#tray [data-k]')], n = bs.length;
    bs.forEach((b, i) => b.style.setProperty('--d', ((n - 1 - i) * .2) + 's'));   // right to left
    $('#tray').classList.add('coach'); $('#coach').hidden = false;
  }, 1400);
}
function endCoach() {
  if (!$('#tray').classList.contains('coach') && $('#coach').hidden) return;
  $('#tray').classList.remove('coach'); $('#coach').hidden = true; store.set('coached', '1');
}
function showTray(enter) {
  if (!home) return;
  const t = $('#tray'), cur = deckOpen() ? curTab() : null;
  if (!t.querySelector('[data-k]')) t.innerHTML = CARDS.map(x => `<button data-k="${x.k}" aria-label="${esc(x.t)}" title="${esc(x.t)}">${ic(x.i, 'currentColor', 18, 1.8)}</button>`).join('');
  const xt = tabs.find(y => y.kind === 'x');
  let xb = t.querySelector('.xb');
  if (xt) {
    if (!xb) { xb = document.createElement('button'); xb.className = 'xb'; t.append(xb); }
    if (xb._id !== xt.id) { xb._id = xt.id; xb.innerHTML = `${tabLead(xt)}<span class="xx" role="button" aria-label="סגירה">×</span>`; xb.setAttribute('aria-label', tabName(xt)); }
  } else if (xb) xb.remove();
  for (const b of t.querySelectorAll('button')) {
    const tab = b.classList.contains('xb') ? xt : tabs.find(y => y.k === b.dataset.k);
    b.classList.toggle('on', !!tab && tab === cur);
  }
  t.hidden = false;
  if (enter) { t.classList.remove('enter'); void t.offsetWidth; t.classList.add('enter'); clearTimeout(t._e); t._e = setTimeout(() => t.classList.remove('enter'), 1300); }
  placeTip();
}
// the tip: a small glass triangle from the card's bottom edge down to the active icon
function placeTip() {
  const tip = $('#tip'), on = $('#tray button.on');
  if (!on || !deckOpen()) { tip.hidden = true; return; }
  const P = phone.getBoundingClientRect(), b = on.getBoundingClientRect(), d = $('#deck').getBoundingClientRect();
  const was = tip.hidden;
  tip.style.left = (b.left + b.width / 2 - P.left - 11) + 'px';
  tip.style.top = (d.bottom - P.top - 1) + 'px';
  tip.style.height = Math.max(4, b.top - d.bottom + 2) + 'px';
  tip.hidden = false;
  if (was) { tip.classList.remove('tin'); void tip.offsetWidth; tip.classList.add('tin'); }
}
addEventListener('resize', () => placeTip());
function hideDeck() { $('#deck').hidden = true; $('#deck').style.height = ''; phone.classList.remove('carded'); showTray(); showForCard(); }
$('#tray').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  endCoach();
  if (b.classList.contains('xb')) {
    const i = tabs.findIndex(t => t.kind === 'x');
    if (e.target.closest('.xx')) { closeExtra(); return; }
    if (i === act && deckOpen()) { hideDeck(); return; }
    act = i; renderDeck({ grow: deckOpen() ? null : b }); return;
  }
  const k = b.dataset.k, i = tabs.findIndex(t => t.k === k);
  if (i >= 0 && i === act && deckOpen()) { hideDeck(); return; }        // tapping the open card's icon tucks it away
  if (i >= 0) act = i; else { tabs.push({ id: ++tabSeq, kind: 'card', k }); act = tabs.length - 1; }
  renderDeck({ grow: deckOpen() ? null : b });
});
function closeExtra() {
  const i = tabs.findIndex(t => t.kind === 'x'); if (i < 0) return;
  const wasAct = i === act && deckOpen();
  clearSel(); tabs.splice(i, 1);
  if (act > i) act--;
  if (!tabs.length) { act = -1; hideDeck(); return; }
  if (wasAct) { act = Math.min(act, tabs.length - 1); renderDeck(); } else showTray();
}

// ── the card: one shown at a time, the rest stay open behind their icons (dot)
function renderDeck(o = {}) {
  if (!home) return;
  const deck = $('#deck');
  if (act >= tabs.length) act = tabs.length - 1;
  if (!tabs.length || act < 0) { deck.hidden = true; phone.classList.remove('carded'); showTray(); if (o.cam !== false) showForCard(); return; }
  const t = curTab(), k = curCard();
  $('#dtitle').textContent = tabName(t);
  const body = $('#body');
  body.innerHTML = t.sub?.compose ? composeHtml(t.sub.compose) : t.sub ? `<button class="back" id="tBack">› חזרה לרשימה</button>` + extraHtml(t.sub) : k ? R_[k]() : extraHtml(t.x);
  body.scrollTop = 0;
  const wasHidden = deck.hidden;
  deck.hidden = false; phone.classList.add('carded');
  bindBody(); showTray();
  if (o.anim !== false) { if (wasHidden) animateIn(o.grow); else { body.classList.remove('swap'); void body.offsetWidth; body.classList.add('swap'); } }
  if (o.cam !== false) showForCard();
}

// entrance: the card is born as a thin line at the icon and widens; rows and words follow
function animateIn(fromBtn) {
  const deck = $('#deck'), body = $('#body');
  if (fromBtn) {
    const d = deck.getBoundingClientRect(), b = fromBtn.getBoundingClientRect();
    deck.style.transformOrigin = `${b.left + b.width / 2 - d.left}px 100%`;
    deck.classList.remove('born'); void deck.offsetWidth; deck.classList.add('born');
  }
  const kids = [...body.children];
  kids.forEach((el, i) => { el.style.animationDelay = `${(fromBtn ? 260 : 40) + i * 55}ms`; el.classList.remove('rin'); void el.offsetWidth; el.classList.add('rin'); });
  body.querySelectorAll('.type').forEach((el, j) => {
    if (el.dataset.typed) return; el.dataset.typed = 1;
    const walk = n => { for (const c of [...n.childNodes]) { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) f.append(w); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; f.append(s); } }); c.replaceWith(f); } else if (c.nodeType === 1 && !c.classList.contains('w')) walk(c); } };
    walk(el);
    el.querySelectorAll('.w').forEach((w, i) => w.style.animationDelay = `${(fromBtn ? 380 : 120) + j * 120 + i * 45}ms`);
  });
}

function bindBody() {
  const r = $('#sunR'); if (r) { const n = new Date(); r.value = Math.min(21, Math.max(5, n.getHours() + n.getMinutes() / 60)); r.oninput = drawSun; drawSun(); }
  if ($('#aM')) { $('#aM').onclick = () => { aptN = Math.max(1, aptN - 1); drawApt(); }; $('#aP').onclick = () => { aptN++; drawApt(); }; $('#aLook').onclick = () => windowView(aptInfo(aptN)); drawApt(); }
  if ($('#compose')) $('#compose').onclick = compose;
  if ($('#shareImg')) { $('#shareImg').onclick = doShare; prepareShare(); }
  $('#body').querySelectorAll('[data-f]').forEach(el => el.onclick = () => { const f = D.feats.find(x => x.id === el.dataset.f); if (f) openProject(f); });
  const x = curX();
  if ($('#tBack')) $('#tBack').onclick = () => { const t = curTab(); if (t.sub?.f) clearSel(); delete t.sub; renderDeck(); };
  if (curTab()?.sub?.compose) bindCompose(curTab());
  if ($('#tStand')) $('#tStand').onclick = () => street(x?.f?.c || x?.pt?.c || x?.place?.c);
  if ($('#tJump')) $('#tJump').onclick = () => jumpTo(x.f);
  $('#body').querySelectorAll('[data-p]').forEach(el => el.onclick = () => { const [k, i] = el.dataset.p.split(':'); const p = placesCache?.[k]?.[+i]; if (p) openPlace(p); });
  if ($('#tFull')) $('#tFull').onclick = () => { x.expanded = true; renderDeck({ cam: false }); };
  if ($('#tHere')) $('#tHere').onclick = () => goHome(x.pt.c, x.pt.lbl);
}
// move between the six cards: swipe (the open card tab changes to the next card)
const stepCard = d => {
  const k = curCard(); if (!k) return;
  const nk = CARDS[(CARDS.findIndex(c => c.k === k) + d + CARDS.length) % CARDS.length].k;
  const j = tabs.findIndex(t => t.k === nk);
  if (j >= 0) act = j; else tabs[act] = { id: ++tabSeq, kind: 'card', k: nk };
  $('#body').dataset.dir = d > 0 ? 'l' : 'r';
  renderDeck();
  const b = $('#body'); b.classList.remove('slide-l', 'slide-r'); void b.offsetWidth; b.classList.add(b.dataset.dir === 'r' ? 'slide-r' : 'slide-l');
};
let sx = null, sy = null;
$('#body').addEventListener('touchstart', e => { if (!curCard() || curTab()?.sub?.compose) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
$('#body').addEventListener('touchend', e => {
  if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
  if (Math.abs(dx) > 55 && Math.abs(dy) < 45 && !e.target.closest('input')) stepCard(dx < 0 ? 1 : -1);
});
// drag the grip to make the card shorter or taller; the content scrolls inside
let gy = null, gh = 0, gDown = false;
$('#grip').addEventListener('pointerdown', e => { gy = e.clientY; gh = $('#deck').offsetHeight; gDown = false; $('#grip').setPointerCapture(e.pointerId); $('#deck').classList.add('sizing'); });
$('#grip').addEventListener('pointermove', e => {
  if (gy == null) return; const H = phone.clientHeight, want = gh - (e.clientY - gy);
  gDown = want < 110;                                   // pulled well below the smallest size: let go to tuck it away
  $('#deck').style.height = Math.max(gDown ? 90 : 150, Math.min(H * .72, want)) + 'px';
  $('#deck').classList.toggle('going', gDown);
});
$('#grip').addEventListener('pointerup', () => {
  if (gy == null) return; gy = null; const d = $('#deck'); d.classList.remove('sizing', 'going');
  if (gDown) { gDown = false; hideDeck(); return; }
  placeTip(); showForCard();
});
$('#grip').addEventListener('pointercancel', () => { gy = null; gDown = false; $('#deck').classList.remove('sizing', 'going'); });

// what the map shows for the open card
function resetLight() { $('#night').style.opacity = 0; try { map.setLight({ anchor: 'viewport', color: '#ffffff', intensity: .5, position: [1.15, 210, 30] }); } catch {} }
function showForCard(noCam) {
  if (!home) return;
  const open = deckOpen(), k = open ? curCard() : null, x = open ? curX() : null;
  map.setLayoutProperty('rings', 'visibility', k === 'near' ? 'visible' : 'none');
  k === 'places' ? drawPois() : clearPois();
  k === 'sun' ? drawSun() : resetLight();
  if (noCam) return;
  const H = map.getContainer().clientHeight;
  const pad = { top: 90, bottom: open ? Math.min($('#deck').offsetHeight + 100, H * .7) : 90, left: 0, right: 0 };
  const target = x?.f?.c || x?.pt?.c || x?.place?.c || [home.lng, home.lat];
  const z = x && k ? Math.max(map.getZoom(), 16.6) : k === 'near' ? 16 : k === 'places' ? 15.8 : Math.max(map.getZoom(), 17.2);
  map.easeTo({ center: target, zoom: z, pitch: k === 'near' || k === 'places' ? 45 : Math.max(map.getPitch(), 55), padding: pad, duration: 800 });
}

// ───────── a tapped empty point opens as a temporary icon beside the cards
function clearSel() { selId = null; renderTags(true); map.getSource('sel')?.setData({ type: 'FeatureCollection', features: [] }); }
function putExtra(x) {
  const i = tabs.findIndex(t => t.kind === 'x');
  if (i >= 0) { tabs[i] = { id: ++tabSeq, kind: 'x', x }; act = i; } else { tabs.push({ id: ++tabSeq, kind: 'x', x }); act = tabs.length - 1; }
}
function openProject(f) {
  selId = f.id; renderTags(true); playAnim(f);
  map.getSource('sel').setData({ type: 'Feature', geometry: { type: 'Point', coordinates: snaps.get(f.id)?.c || f.c }, properties: {} });
  const x = { f, d: home ? dist([home.lng, home.lat], f.c) : null, expanded: false };
  if (!home) return openNoHome(x);
  openInCard('near', x);
}
// ── once, when a project is tapped: scaffolding goes up on a TAMA 38 building; a pinui binui building comes down and a new one rises
let animRun = 0;
const easeIn = t => t * t, easeOut = t => 1 - (1 - t) * (1 - t);
function scalePoly(poly, c, mOut) {   // grow a polygon outward by about mOut metres
  const r0 = poly[0], kx = R * Math.cos(rad(c[1])) * Math.PI / 180, ky = R * Math.PI / 180;
  const size = Math.max(6, Math.min(...[[0, kx], [1, ky]].map(([i, k]) => (Math.max(...r0.map(q => q[i])) - Math.min(...r0.map(q => q[i]))) * k)));
  const s = 1 + 2 * mOut / size;
  return poly.map(r => r.map(([x, y]) => [c[0] + (x - c[0]) * s, c[1] + (y - c[1]) * s]));
}
function stopAnim() {
  animRun++;
  if (!map.getSource('anim')) return;
  map.getSource('anim').setData({ type: 'FeatureCollection', features: [] }); map.getSource('anim2').setData({ type: 'FeatureCollection', features: [] });
  map.setPaintProperty('anim', 'fill-extrusion-opacity', 1); map.setPaintProperty('anim2', 'fill-extrusion-opacity', .55);
  map.setFilter('bld', lotHidden.size ? ['!', ['in', ['id'], ['literal', [...lotHidden]]]] : null);
}
function playAnim(f) {
  stopAnim();
  const ty = tyOf(f); if (ty === 'neu' || !map.getSource('anim')) return;
  const run = animRun, go = () => {
    if (run !== animRun) return;
    const b = bldAt(f.c); if (!b) return;
    const p = C(), H = Math.max(b.h, 6), feat = (poly, h, base, col) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: poly }, properties: { h, b: base, col } });
    const frames = (ms, step, done) => { const t0 = performance.now(); const tick = now => { if (run !== animRun) return; const t = Math.min(1, (now - t0) / ms); step(t); t < 1 ? requestAnimationFrame(tick) : done?.(); }; requestAnimationFrame(tick); };
    const fade = () => setTimeout(() => frames(600, t => { map.setPaintProperty('anim', 'fill-extrusion-opacity', 1 - t); map.setPaintProperty('anim2', 'fill-extrusion-opacity', .55 * (1 - t)); }, stopAnim), 2200);
    if (ty === 'tama') {
      // scaffolding: decks every 3 m around the building, poles at its corners, up to two floors above the roof
      const out = scalePoly(b.poly, b.c, 1.6), inn = scalePoly(b.poly, b.c, .4), ring = [out[0], [...inn[0]].reverse()];
      const top = H + 6, decks = Math.ceil(top / 3), kx = R * Math.cos(rad(b.c[1])) * Math.PI / 180, ky = R * Math.PI / 180;
      const poles = out[0].slice(0, -1).map(([x, y]) => { const dx = .25 / kx, dy = .25 / ky; return [[[x - dx, y - dy], [x + dx, y - dy], [x + dx, y + dy], [x - dx, y + dy], [x - dx, y - dy]]]; });
      frames(1600, t => {
        const lvl = easeOut(t) * top, fs = poles.map(q => feat(q, lvl, 0, p.tamaD));
        for (let k = 0; k < decks && k * 3 <= lvl; k++) fs.push(feat(ring, k * 3 + .35, k * 3, p.tama));
        map.getSource('anim').setData({ type: 'FeatureCollection', features: fs });
        map.getSource('anim2').setData({ type: 'FeatureCollection', features: t > .55 ? [feat(b.poly, H + 6 * easeOut((t - .55) / .45), H, p.tama)] : [] });
      }, fade);
    } else {
      // pinui binui: the old building comes down, a new taller one rises in its place
      const NH = Math.max(H * 1.7, H + 12);
      if (!b.gone && b.id != null) map.setFilter('bld', ['!', ['in', ['id'], ['literal', [...lotHidden, b.id]]]]);
      const rise = () => frames(1300, t => map.getSource('anim2').setData({ type: 'FeatureCollection', features: [feat(b.poly, NH * easeOut(t), 0, p.pinui)] }), fade);
      if (b.gone) return rise();
      frames(900, t => map.getSource('anim').setData({ type: 'FeatureCollection', features: [feat(b.poly, Math.max(.2, H * (1 - easeIn(t))), b.b, p.bld)] }), () => setTimeout(rise, 250));
    }
  };
  map.isMoving() ? map.once('moveend', go) : go();
}
// a project opens inside "בנייה בסביבה", a place inside "ליד הבית": the card shows it, with a way back to the list
function openInCard(k, sub) {
  let i = tabs.findIndex(t => t.k === k);
  if (i < 0) { tabs.push({ id: ++tabSeq, kind: 'card', k }); i = tabs.length - 1; }
  const was = deckOpen();
  tabs[i].sub = sub; act = i;
  renderDeck({ grow: was ? null : $(`#tray [data-k="${k}"]`) });
}
function openNoHome(x) { // before any search there is no deck; show it in a small sheet
  $('#sbox').innerHTML = extraHtml(x) + '<button class="btn ghost" id="iclose">סגירה</button>';
  $('#sheet').hidden = false; $('#iclose').onclick = () => { $('#sheet').hidden = true; clearSel(); };
  if ($('#tStand')) $('#tStand').onclick = () => { $('#sheet').hidden = true; street(x.f ? x.f.c : x.pt.c); };
  if ($('#tFull')) $('#tFull').onclick = () => { x.expanded = true; openNoHome(x); };
  if ($('#tHere')) $('#tHere').onclick = () => { $('#sheet').hidden = true; goHome(x.pt.c, x.pt.lbl); };
}
function openPlace(p) { clearSel(); openInCard('places', { place: p }); }
// ── where each fact comes from and how fresh it is; a warning if the city's data has not refreshed for 3 days
const lastFileDate = p => p ? Object.values(p.d || {}).filter(Boolean).sort().pop() : null;
function srcLine(p) {
  const up = D.updated ? new Date(D.updated) : null, stale = up && (Date.now() - up) > 3 * 864e5;
  const last = lastFileDate(p);
  return `<span class="muted src">לפי עיריית תל אביב-יפו${last ? ` · שינוי אחרון בתיק: ${new Date(last).toLocaleDateString('he-IL')}` : ''}${up ? ` · נבדק: ${up.toLocaleDateString('he-IL')}` : ''}</span>`
    + (stale ? `<span class="stale">שימו לב: נתוני העירייה לא התעדכנו מאז ${up.toLocaleDateString('he-IL')}. ייתכן שחלק מהמידע לא עדכני.</span>` : '');
}
const LINE = { red: 'הקו האדום', green: 'הקו הירוק', purple: 'הקו הסגול', 'אדום': 'הקו האדום', 'ירוק': 'הקו הירוק', 'סגול': 'הקו הסגול' };
const dt = ms => ms ? new Date(+ms).toLocaleDateString('he-IL') : '';
const plainW = v => esc(String(v ?? '').replace(/תת["״]ק/g, 'תת-קרקעי').replace(/חסימה הרמטית/g, 'הכביש חסום לגמרי'));
function workHtml(w) {
  const d = home ? fmtM(dist([home.lng, home.lat], w.c)) + ' מהבית' : '', src = '<span class="muted src">לפי עיריית תל אביב-יפו (שכבות הרכבת הקלה והעבודות במפת העירייה)</span>';
  const H = (badge, title, rows) => `<div><span class="badge" style="background:var(--ink)">${badge}</span></div><span class="t type">${esc(title)}</span>${d ? `<span class="sub">${d}</span>` : ''}${rows.filter(Boolean).join('')}${src}`;
  if (w.L === 'station') return H('רכבת קלה', `תחנת ${w.station_name_HEB || ''}`, [row('קו', LINE[w.line] || ''), w.type ? row('סוג', w.type === 'עילית' ? 'עילית (על הקרקע)' : w.type === 'תת קרקעית' || /תת/.test(w.type) ? 'תת-קרקעית' : esc(w.type)) : '']);
  if (w.L === 'route') {
    const s = w.startWork || w.startwork, e = w.endWork;
    return H('רכבת קלה', `תוואי ${LINE[w.line] || 'הרכבת הקלה'}`, [w.mikta_teor ? row('קטע', plainW(w.mikta_teor)) : '', s ? row('תחילת עבודות', esc(s)) : '', e ? row('סיום עבודות', esc(e)) : '', w.startInf2 ? row('תחילת שלב 2', esc(w.startInf2)) : '', w.level ? row('סוג תוואי', plainW(w.level)) : '', !s && !e && !/red|אדום/.test(w.line) ? '<span class="muted">העירייה לא מסרה תאריכי עבודות לקטע הזה.</span>' : '', /red|אדום/.test(w.line) ? '<span class="sub">הקו האדום פועל.</span>' : '']);
  }
  if (w.L === 'staging') return H('רכבת קלה', 'שטח התארגנות של הרכבת הקלה', ['<span class="sub">אזור מגודר שבו מחזיקים ציוד וחומרים בזמן העבודות על הרכבת. בדרך כלל יש בו תנועה של משאיות ורעש בשעות העבודה.</span>']);
  if (w.L === 'roadworks') return H('עבודות בכביש', w.mahut_avoda || 'עבודות בכביש', [w.t_ktovet ? row('איפה', esc(w.t_ktovet)) : '', w.date_start || w.date_end ? row('תאריכים', esc(`${w.date_start || ''} – ${w.date_end || ''}`)) : '', w.time_start ? row('שעות', esc(`${w.time_start}–${w.time_end || ''}`)) : '', w.sivug_yom_layla ? row('מתי', esc(w.sivug_yom_layla)) : '', w.tzimtzum_netivim ? row('השפעה על התנועה', plainW(w.tzimtzum_netivim)) : '', w.commnets ? `<span class="sub">${plainW(w.commnets)}</span>` : '']);
  if (w.L === 'nightworks') return H('עבודות לילה', `עבודות לילה ב${w.t_rechov || 'רחוב'}`, [w.t_rechov_me ? row('בקטע', esc(`בין ${w.t_rechov_me} ל${w.t_rechov_ad || ''}`)) : '', w.taarichim_shaot ? row('מתי', esc(w.taarichim_shaot)) : row('מתי', esc(`${dt(w.tr_avodat_laila_me)} – ${dt(w.tr_avodat_laila_ad)}`)), w.gorem_yozem_rishayon ? row('מי עובד', esc(w.gorem_yozem_rishayon)) : '', '<span class="muted">עבודות בלילה מותרות רק באישור מיוחד של העירייה, ולעבודות האלה ניתן אישור כזה.</span>']);
  return '';
}
function extraHtml(x) {
  if (x.work) return workHtml(x.work);
  if (x.place) {
    const p = x.place;
    return `<div><span class="badge" style="background:var(--ink)">${esc(p.club ? 'מועדון' : PT[p.k])}</span></div>
      <span class="t type">${esc(p.nm)}</span>
      <span class="sub">${p.min} דק׳ הליכה · ${fmtM(p.d)} מהבית</span>
      ${p.k === 'bar' ? `<span class="sub">רועש בלילה: מוזיקה ואנשים בחוץ עד שעות מאוחרות.</span>` : ''}
      <span class="muted">דירוג ושעות פתיחה לא מוצגים: אין להם מקור חופשי.</span>
      <div class="btns"><button class="btn" id="tStand">לעמוד כאן</button><a class="btn ghost" href="https://www.google.com/maps/dir/?api=1&destination=${p.c[1]},${p.c[0]}&travelmode=walking" target="_blank" rel="noopener">ניווט ↗</a></div>`;
  }
  if (x.pt) {
    const { lbl, plan } = x.pt;
    return `<span class="t type">${esc(lbl)}</span>
      <span class="sub">${plan ? `בתחום תכנית פינוי בינוי: ${esc(plan.name || plan.no || '')} (${esc(plan.status || '')})` : 'אין כאן בקשה לתמ״א 38 או בנייה פעילה בנתוני העירייה.'}</span>
      <div class="btns"><button class="btn" id="tHere">לחפש את הכתובת הזאת</button><button class="btn ghost" id="tStand">לעמוד כאן</button></div>`;
  }
  const f = x.f, e = estimate(f), d = x.d;
  if (f.kind === 'proto') {
    const r = f.o, when = r.date ? new Date(r.date).toLocaleDateString('he-IL') : '';
    const what = { tamaNew: 'הריסה ובנייה מחדש לפי תמ״א 38', tamaAdd: 'תוספת קומות וחיזוק לפי תמ״א 38', new: 'בניין חדש' }[r.kind] || 'בקשה להיתר';
    return `<div><span class="badge proto" style="${badgeCss(f)}">${esc(f.kindTxt)}</span></div>
      <span class="t type">${esc(f.stageLong)}${d != null ? ` · ${fmtM(d)} מהבית` : ''}</span>
      ${addrHtml(f)}
      ${r.decision ? `<span class="sub">החלטת ${esc(r.body)}: ${esc(r.decision)}</span>` : ''}
      <span class="muted src">לפי פרוטוקול ${esc(r.body)}${when ? ` מ־${when}` : ''}. הבקשה עוד לא מופיעה במפת ההיתרים של העירייה.</span>
      <a class="lnk" href="${esc(r.doc)}" target="_blank" rel="noopener">לפרוטוקול ↗</a>
      <div class="btns"><button class="btn" id="tJump">לבניין הזה</button></div>`;
  }
  let h = `<div><span class="badge" style="${badgeCss(f)}">${esc(f.kindTxt)}</span></div>
    <span class="t type">${esc(f.stageLong)}${d != null ? ` · ${fmtM(d)} מהבית` : ''}</span>
    ${addrHtml(f)}`;
  h += noiseHtml(f, d);
  h += `<span class="muted">צפי לאכלוס: ${esc(estTxt(e))}${e?.lo ? ' · הערכה' : ''}</span>`;
  h += srcLine(f.kind === 'permit' ? f.o : f.permit);
  if (x.expanded) {
    const p = f.kind === 'permit' ? f.o : f.permit;
    if (p) h += tracker(stageIdx(p), fCol(f)) + ['open', 'permit', 'start', 'done', 'occ'].filter(k => p.d[k]).map(k => row({ open: 'הגשת בקשה', permit: 'היתר', start: 'התחלת בנייה', done: 'גמר', occ: 'אכלוס' }[k], new Date(p.d[k]).toLocaleDateString('he-IL'))).join('');
    if (f.kind === 'site' && f.o.start) h += row('אישור עבודות', new Date(f.o.start).toLocaleDateString('he-IL'));
    if (f.kind === 'plan') h += row('תכנית', esc(f.o.no || ''), esc(f.o.name || '')) + (f.o.detail ? row('סטטוס', esc(f.o.detail)) : '');
    h += detailsHtml(p?.what || f.o.what);
    if (e?.hist) h += `<span class="muted">${esc(e.hist)}</span>`;
    h += links(f);
  }
  return h + `<div class="btns"><button class="btn" id="tJump">לבניין הזה</button>${x.expanded ? '' : '<button class="btn ghost" id="tFull">לכרטיס המלא</button>'}</div>`;
}
async function tapInfo(ll) {
  const c = [ll.lng, ll.lat];
  if (poiMarkers.length && placesCache) {
    const q = map.project(ll), pl = Object.values(placesCache).flat().map(p => { const s = map.project(p.c); return [p, Math.hypot(s.x - q.x, s.y - q.y)]; }).filter(x => x[1] < 40).sort((a, b) => a[1] - b[1])[0];
    if (pl) return openPlace(pl[0]);
  }
  const near = D.feats.map(f => [f, dist(c, f.c)]).filter(x => x[1] < 25).sort((a, b) => a[1] - b[1])[0];
  if (near) return openProject(near[0]);
  const q = map.project(ll), tw = map.queryRenderedFeatures([[q.x - 10, q.y - 10], [q.x + 10, q.y + 10]], { layers: ['tr-road', 'tr-st', 'tr-night', 'tr-stage', 'tr-route'].filter(l => map.getLayer(l)) })[0];
  if (tw) { const x = { work: { ...tw.properties, c } }; clearSel(); if (!home) return openNoHome(x); putExtra(x); renderDeck(); return; }
  const g = await reverse(ll); const lbl = label(g, 'הנקודה הזאת');
  const plan = D.plans.features.find(f => f.properties.pinui && inGeom(c, f.geometry))?.properties;
  const x = { pt: { c, lbl, plan } }; clearSel();
  if (!home) return openNoHome(x);
  putExtra(x); renderDeck();
}

// tap = info, long-press = street level
let pressT = null, pressAt = null, longFired = false;
const startPress = (pt, ll) => { longFired = false; pressAt = pt; clearTimeout(pressT); pressT = setTimeout(() => { longFired = true; street([ll.lng, ll.lat]); }, 600); };
const movePress = pt => { if (pressAt && Math.hypot(pt.x - pressAt.x, pt.y - pressAt.y) > 8) clearTimeout(pressT); };
map.on('touchstart', e => { if (e.originalEvent.touches.length === 1) startPress(e.point, e.lngLat); else clearTimeout(pressT); });
map.on('touchmove', e => movePress(e.point)); map.on('touchend', () => clearTimeout(pressT));
map.on('mousedown', e => startPress(e.point, e.lngLat)); map.on('mousemove', e => movePress(e.point)); map.on('mouseup', () => clearTimeout(pressT));
map.on('click', e => {
  if (longFired || phone.classList.contains('street')) return;
  if (e.defaultPrevented) return;
  if (home && $('#search').classList.contains('open')) { $('#search').classList.remove('open'); $('#q').blur(); hideSugg(); return; }
  const hit = map.queryRenderedFeatures(e.point, { layers: ['cl', 'pt'] }); if (hit.length) return;
  tapInfo(e.lngLat);
});

// street level
let saved = null;
function windowView(a) {
  if (!a.look) { street([home.lng, home.lat], a.side[1]); return; }
  const f = a.look, kx = R * Math.cos(rad(f.mid[1])) * Math.PI / 180, ky = R * Math.PI / 180;
  const at = m => [f.mid[0] + Math.sin(rad(f.az)) * m / kx, f.mid[1] + Math.cos(rad(f.az)) * m / ky];
  const alt = Math.min(Math.max(homeH - 1, 2), a.floor * 3 + 1.6);
  let cam = null; try { cam = map.calculateCameraOptionsFromTo(maplibregl.LngLat.convert(at(1.5)), alt, maplibregl.LngLat.convert(at(160)), Math.max(1, alt - 4)); } catch {}
  if (!cam) { street([home.lng, home.lat], f.az); return; }
  street(cam.center.toArray ? cam.center.toArray() : [cam.center.lng, cam.center.lat], cam.bearing, { zoom: cam.zoom, pitch: Math.min(85, cam.pitch) });
  setTimeout(() => toast(`כך נראה הנוף מקומה ${a.floor}, מהחלון שפונה ל${compass(f.az)}. גוררים כדי להסתובב`, 5500), 2300);
}
function street(c, bearing, cam) {
  if (!phone.classList.contains('street')) saved = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() };
  phone.classList.add('street'); clearPois(); renderTags(true); cine++;
  if (map.getLayer('sel')) map.setLayoutProperty('sel', 'visibility', 'none');
  $('#exitStreet').hidden = false;
  map.dragPan.disable();
  map.flyTo({ center: c, zoom: cam?.zoom ?? 19.3, pitch: cam?.pitch ?? 80, bearing: bearing ?? map.getBearing(), padding: { bottom: 0, top: 0 }, duration: 2200, essential: true });
  if (!cam) toast('גוררים כדי להסתובב');
}
$('#exitStreet').onclick = () => {
  phone.classList.remove('street'); $('#exitStreet').hidden = true; map.dragPan.enable();
  if (map.getLayer('sel')) map.setLayoutProperty('sel', 'visibility', 'visible');
  if (saved) map.flyTo({ ...saved, duration: 1400 });
  if (home) { map.once('moveend', () => { renderTags(true); showForCard(true); }); }
};
let look = null;
map.getCanvasContainer().addEventListener('pointerdown', e => { if (phone.classList.contains('street')) look = { x: e.clientX, y: e.clientY, b: map.getBearing(), p: map.getPitch() }; });
window.addEventListener('pointermove', e => { if (!look) return; map.jumpTo({ bearing: look.b - (e.clientX - look.x) * .35, pitch: Math.max(55, Math.min(85, look.p + (e.clientY - look.y) * .12)) }); });
window.addEventListener('pointerup', () => look = null);

// ───────── compose: inside the residents card, one question at a time (stays on the device in the prototype)
const CQ = [['עמדה', ['תומכים', 'מתלבטים', 'מתנגדים']], ['שלב החתימות בבניין', ['לא התחלנו', 'בתהליך', 'עברנו את הרוב', 'נחתם']], ['חניה', ['קלה', 'בינונית', 'קשה']], ['אווירה', ['שקטה', 'משפחתית', 'צעירה', 'סואנת']], ['רעש', ['שקט', 'בינוני', 'רועש']], ['נציגות', ['פעילה', 'לא פעילה', 'אין']]];
function compose() { const t = curTab(); t.sub = { compose: { i: 0, ans: {}, text: '' } }; renderDeck({ cam: false, anim: false }); slideBody('l'); }
function composeHtml(s) {
  const n = CQ.length + 1, last = s.i === CQ.length;
  return `<div class="cqh"><button class="back" id="tBack">› חזרה</button><span class="muted">${s.i + 1}/${n}</span></div>
    ${last ? `<div class="cq">מה חשוב לדעת על הבניין?</div>
      <textarea id="ctext" placeholder="אנונימי. בלי פרטים על שכנים מסוימים." maxlength="600">${esc(s.text)}</textarea>
      <button class="btn" id="csend">שליחה לאישור</button>
      <span class="muted">מתפרסם רק אחרי אישור.</span>`
    : `<div class="cq">${CQ[s.i][0]}</div>
      <div class="opts big" id="copts">${CQ[s.i][1].map(x => `<button class="${s.ans[CQ[s.i][0]] === x ? 'on' : ''}">${x}</button>`).join('')}</div>`}`;
}
function slideBody(dir) { const b = $('#body'); b.classList.remove('slide-l', 'slide-r', 'swap'); void b.offsetWidth; b.classList.add(dir === 'r' ? 'slide-r' : 'slide-l'); }
function bindCompose(t) {
  const s = t.sub.compose, step = (d) => { s.i += d; renderDeck({ cam: false, anim: false }); slideBody(d > 0 ? 'l' : 'r'); };
  $('#tBack').onclick = () => { if ($('#ctext')) s.text = $('#ctext').value; if (s.i > 0) step(-1); else { delete t.sub; renderDeck({ cam: false, anim: false }); slideBody('r'); } };
  if ($('#copts')) $('#copts').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    s.ans[CQ[s.i][0]] = b.textContent; $('#copts').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    setTimeout(() => step(1), 220);                       // a beat to see the choice, then the next question
  };
  if ($('#csend')) $('#csend').onclick = () => { delete t.sub; renderDeck({ cam: false, anim: false }); slideBody('r'); toast('באב-טיפוס התגובה לא נשלחת לשום מקום'); };
}
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') $('#sheet').hidden = true; });

// ───────── info / credits
$('#infoBtn').onclick = () => {
  const s = D.stats?.counts;
  $('#sbox').innerHTML = `<h2>מקורות</h2>
    <div class="sub">מפה: <a class="lnk" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>, <a class="lnk" href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, <a class="lnk" href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a></div>
    <div class="sub">חיפוש כתובות: <a class="lnk" href="https://nominatim.org" target="_blank" rel="noopener">Nominatim</a> (OpenStreetMap)</div>
    <div class="sub">בקשות והיתרי בנייה, תמ״א 38, אתרי בנייה, תכניות ואזורי חניה: עיריית תל אביב-יפו, לפי <a class="lnk" href="https://opendatasource.tel-aviv.gov.il/en/Pages/FAQ.aspx" target="_blank" rel="noopener">תנאי השימוש בנתונים הפתוחים</a>.${D.updated ? ` עודכן ${new Date(D.updated).toLocaleDateString('he-IL')}.` : ''}${s ? ` ${s.permits.toLocaleString('he-IL')} בקשות, ${s.sites.toLocaleString('he-IL')} אתרי בנייה.` : ''}</div>
    <div class="muted">צפי האכלוס הוא חישוב סטטיסטי לפי משך פרויקטים קודמים בעיר, ולא מידע רשמי. זה אב-טיפוס.</div>
    <button class="btn ghost" id="iclose">סגירה</button>`;
  $('#sheet').hidden = false; $('#iclose').onclick = () => $('#sheet').hidden = true;
};

// ───────── chrome
$('#zin').onclick = () => map.zoomIn(); $('#zout').onclick = () => map.zoomOut();
$('#cityBtn').onclick = e => { e.stopPropagation(); $('#cityList').hidden = !$('#cityList').hidden; };
document.querySelectorAll('[data-city]').forEach(b => b.onclick = () => { $('#cityList').hidden = true; if (b.dataset.city === 'jlm') toast('ירושלים תתווסף בהמשך'); });
document.addEventListener('click', e => { if (!e.target.closest('#cityList, #cityBtn')) $('#cityList').hidden = true; });
}

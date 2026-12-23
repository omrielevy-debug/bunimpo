// Pulls public Tel Aviv-Yafo GIS layers and writes compact files to data/.
// Source: Tel Aviv-Yafo Municipality GIS (gisn.tel-aviv.gov.il), used under the municipality's open-data terms (credit + link).
import { writeFile, mkdir, readFile } from 'node:fs/promises';

const BASE = 'https://gisn.tel-aviv.gov.il/arcgis/rest/services/IView2/MapServer';
const PAGE = 2000;
const r5 = n => Math.round(n * 1e5) / 1e5;

async function getJSON(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'bunimpo-prototype (GitHub Actions)' } });
      if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
      return await res.json();
    } catch (e) {
      console.warn('retry', i + 1, url.slice(0, 120), e.message);
      await new Promise(r => setTimeout(r, 3000 * (i + 1)));
    }
  }
  throw new Error('failed ' + url);
}

async function layer(id, outFields, oid, where = '1=1', geom = true) {
  const all = [];
  for (let off = 0; ; off += PAGE) {
    const q = new URLSearchParams({
      where, outFields: outFields.join(','), returnGeometry: geom ? 'true' : 'false', outSR: '4326', f: 'geojson',
      resultOffset: String(off), resultRecordCount: String(PAGE), orderByFields: oid
    });
    const j = await getJSON(`${BASE}/${id}/query?${q}`);
    const f = j.features || [];
    all.push(...f);
    console.log(`layer ${id}: ${all.length}`);
    if (f.length < PAGE && !j.exceededTransferLimit) break;
    if (f.length === 0) break;
  }
  return all;
}

function ringCentroid(ring) {
  let a = 0, x = 0, y = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x0, y0] = ring[j], [x1, y1] = ring[i];
    const c = x0 * y1 - x1 * y0; a += c; x += (x0 + x1) * c; y += (y0 + y1) * c;
  }
  if (Math.abs(a) < 1e-14) { const n = ring.length; return [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n]; }
  return [x / (3 * a), y / (3 * a)];
}
function centroid(g) {
  if (!g) return null;
  if (g.type === 'Point') return g.coordinates;
  const ring = g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : null;
  return ring ? ringCentroid(ring).map(r5) : null;
}
function roundGeom(g) {
  if (!g) return g;
  const rr = c => typeof c[0] === 'number' ? [r5(c[0]), r5(c[1])] : c.map(rr);
  return { type: g.type, coordinates: rr(g.coordinates) };
}
const yes = v => v != null && /^(1|y|yes|כן|true|t)$/i.test(String(v).trim());
// Dates arrive as epoch ms, ISO text or dd/mm/yyyy; anything unreadable becomes null.
function day(v) {
  if (v == null || v === '') return null;
  let d;
  if (typeof v === 'number' || /^-?\d{9,}$/.test(String(v))) d = new Date(Number(v));
  else {
    const m = String(v).trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);
    d = m ? new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])) : new Date(v);
  }
  return isNaN(d) || d.getUTCFullYear() < 1900 || d.getUTCFullYear() > 2100 ? null : d.toISOString().slice(0, 10);
}
const txt = (v, n = 180) => v == null ? null : String(v).replace(/\s+/g, ' ').trim().slice(0, n) || null;

await mkdir('data', { recursive: true });
const now = new Date().toISOString();
// Yesterday's counts, to catch a source that suddenly returns far less (then we keep yesterday's file instead).
let prev = {}; try { prev = JSON.parse(await readFile('data/stats.json', 'utf8')).counts || {}; } catch {}
const health = { updated: now, sources: {}, dropped: {}, kept: [] };
const inTA = c => c && c[0] > 34.7 && c[0] < 34.86 && c[1] > 32.0 && c[1] < 32.16;   // a record outside Tel Aviv-Yafo is a bad record
const guard = (name, n, file) => { const p = prev[name], ok = !p || n >= p * 0.7; health.sources[name] = { count: n, prev: p ?? null, ok }; if (!ok) health.kept.push(file); return ok; };

// 1) Building permit requests (772): status, TAMA 38 flags, process dates.
const P = await layer(772, ['oid_permit', 'request_num', 'permission_date', 'expiry_date', 'open_request', 'building_num', 'sw_tama_38', 'sw_tama_38_chadash', 'sw_tama_38_tosefet', 'sug_bakasha', 'tochen_bakasha', 'finished', 'occupation', 'tr_hathalat_bniya', 'protected', 'building_stage', 'request_stage', 'yechidot_diyur', 'addresses', 'ms_tik_binyan', 'url_hadmaya'], 'oid_permit');
const permits = [];
console.log('sample dates', JSON.stringify(Object.fromEntries(['open_request','permission_date','tr_hathalat_bniya','finished','occupation'].map(k => [k, P.find(f => f.properties?.[k] != null)?.properties[k]]))));
for (const f of P) {
  const a = f.properties || {};
  if (yes(a.protected)) continue;
  const c = centroid(f.geometry); if (!inTA(c)) { health.dropped.permits = (health.dropped.permits || 0) + 1; continue; }
  permits.push({
    id: a.oid_permit, c, addr: txt(a.addresses, 120), req: a.request_num ?? null,
    tama: yes(a.sw_tama_38) || yes(a.sw_tama_38_chadash) || yes(a.sw_tama_38_tosefet),
    tamaNew: yes(a.sw_tama_38_chadash), tamaAdd: yes(a.sw_tama_38_tosefet),
    type: txt(a.sug_bakasha, 60), what: txt(a.tochen_bakasha, 1500), stage: txt(a.request_stage, 60), last: txt(a.building_stage, 60),
    units: a.yechidot_diyur ?? null, file: a.ms_tik_binyan ?? null, sim: txt(a.url_hadmaya, 300),
    d: { open: day(a.open_request), permit: day(a.permission_date), start: day(a.tr_hathalat_bniya), done: day(a.finished), occ: day(a.occupation), exp: day(a.expiry_date) }
  });
}

// 2) Active construction sites (499).
const S = await layer(499, ['oid_site', 'status_pikuach', 'matzav_bniya', 'tr_tchilat_avoda', 'shimush', 'sug_bakasha', 'tochen_bakasha', 'ktovet', 'ms_tik_binyan', 'ishurei_laila', 'url_archion_tik'], 'oid_site');
const sites = S.map(f => { const a = f.properties || {}; return {
  id: a.oid_site, c: centroid(f.geometry), addr: txt(a.ktovet, 120), status: txt(a.status_pikuach, 60), stage: txt(a.matzav_bniya, 60),
  start: day(a.tr_tchilat_avoda), use: txt(a.shimush, 60), type: txt(a.sug_bakasha, 60), what: txt(a.tochen_bakasha, 1500), file: a.ms_tik_binyan ?? null,
  night: txt(a.ishurei_laila, 60), archive: txt(a.url_archion_tik, 300).replace(/^https?:\/\/handasa-archive\//i, 'https://archive-binyan.tel-aviv.gov.il/') }; }).filter(s => inTA(s.c) || ((health.dropped.sites = (health.dropped.sites || 0) + 1), false));

// 3) Parking zones (544).
const Z = await layer(544, ['oid_chanaya', 'ms_ezor', 'LABEL'], 'oid_chanaya');
const parking = { type: 'FeatureCollection', features: Z.map(f => ({ type: 'Feature', geometry: roundGeom(f.geometry), properties: { zone: f.properties?.ms_ezor ?? null, label: txt(f.properties?.LABEL, 40) } })) };

// 4) Plans (528) that include urban renewal — used for pinui binui areas.
const T = await layer(528, ['oid_taba', 'taba', 'shem_taba', 't_status_klali', 't_status', 'tr_matan_tokef', 'tr_hafkada', 'tr_shinuy_status', 'sw_hitchadshut_ironit', 'maslul', 'url_documents', 'url_iplan'], 'oid_taba');
const plans = { type: 'FeatureCollection', features: [] };
for (const f of T) {
  const a = f.properties || {};
  const name = `${a.taba ?? ''} ${a.shem_taba ?? ''} ${a.maslul ?? ''}`;
  const renewal = yes(a.sw_hitchadshut_ironit) || /פינוי|התחדשות/.test(name);
  if (!renewal || !f.geometry) continue;
  plans.features.push({ type: 'Feature', geometry: roundGeom(f.geometry), properties: {
    id: a.oid_taba, no: txt(a.taba, 40), name: txt(a.shem_taba, 140), status: txt(a.t_status_klali, 40), detail: txt(a.t_status, 80),
    pinui: /פינוי/.test(name), valid: day(a.tr_matan_tokef), deposit: day(a.tr_hafkada), changed: day(a.tr_shinuy_status),
    docs: txt(a.url_documents, 300), iplan: txt(a.url_iplan, 300), c: centroid(f.geometry) } });
}

// 5) How long past TAMA 38 projects took (years), for "in similar projects it took X–Y years".
const yrs = (a, b) => a && b ? (new Date(b) - new Date(a)) / 3.15576e10 : null;
const q = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((x, y) => x - y); return Math.round(s[Math.floor((s.length - 1) * p)] * 10) / 10; };
const span = (from, to, filt = () => true) => { const v = permits.filter(filt).map(p => yrs(p.d[from], p.d[to])).filter(x => x != null && x > 0.05 && x < 25); return { n: v.length, p25: q(v, .25), p50: q(v, .5), p75: q(v, .75) }; };
const stats = { updated: now, counts: { permits: permits.length, sites: sites.length, parking: parking.features.length, plans: plans.features.length } };
for (const [k, f] of [['tama', p => p.tama], ['all', () => true]]) {
  stats[k] = { open_occ: span('open', 'occ', f), permit_occ: span('permit', 'occ', f), start_occ: span('start', 'occ', f), open_permit: span('open', 'permit', f), permit_start: span('permit', 'start', f) };
}

// Keep the map light: projects not yet occupied, or occupied in the last 2 years.
const recent = d => d && (Date.now() - new Date(d)) < 2 * 3.15576e10;
// On the map: TAMA 38 requests, requests under the city's plan that replaces TAMA 38 in the centre ("רובעים", plan 3616א),
// and any request for a new building (regular construction, and pinui binui buildings once they reach the permit stage).
const ROVA = /רובע|3616/;
for (const p of permits) {
  p.rova = !p.tama && ROVA.test(`${p.type} ${p.what}`);
  p.newb = /בני[י]?ה חדשה|הריסה/.test(`${p.type} ${p.what}`);
}
health.rovaPermits = permits.filter(p => p.rova).length;
const live0 = permits.filter(p => p.tama || p.rova || p.newb).filter(p => !p.d.occ || recent(p.d.occ)).filter(p => p.d.open && new Date(p.d.open).getFullYear() >= 2008);
// One request can cover several buildings and arrives once per building: keep it once, at the middle of its buildings.
const byReq = new Map();
for (const p of live0) { const k = p.req ?? 'id' + p.id; if (!byReq.has(k)) byReq.set(k, { ...p, pts: [] }); byReq.get(k).pts.push(p.c); }
const live = [...byReq.values()].map(({ pts, ...p }) => ({ ...p, c: [r5(pts.reduce((a, q) => a + q[0], 0) / pts.length), r5(pts.reduce((a, q) => a + q[1], 0) / pts.length)], nb: pts.length }));
health.duplicatesMerged = live0.length - live.length;
stats.counts.live = live.length;

if (guard('live', live.length, 'projects.json')) await writeFile('data/projects.json', JSON.stringify({ updated: now, items: live }));
if (guard('sites', sites.length, 'sites.json')) await writeFile('data/sites.json', JSON.stringify({ updated: now, items: sites }));
await writeFile('data/parking.geojson', JSON.stringify(parking));
await writeFile('data/plans.geojson', JSON.stringify(plans));
await writeFile('data/stats.json', JSON.stringify(stats, null, 1));

// 6) Street addresses (527): the app's own address search — instant, in Hebrew, no outside service.
try {
  const A = await layer(527, ['t_rechov', 'k_rechov', 'ms_bayit', 'knisa', 'lon', 'lat', 'ms_gush', 'ms_chelka'], 'oid_ktovet', '1=1', false);
  const streets = [], codes = [], si = new Map(), rows = [];
  for (const f of A) {
    const a = f.properties || f.attributes || {}, st = txt(a.t_rechov, 60), c = [r5(+a.lon), r5(+a.lat)];
    if (!st || !a.ms_bayit || !inTA(c)) { health.dropped.addresses = (health.dropped.addresses || 0) + 1; continue; }
    if (!si.has(st)) { si.set(st, streets.length); streets.push(st); codes.push(a.k_rechov ?? null); }
    rows.push([si.get(st), a.ms_bayit, txt(a.knisa, 4) || '', c[0], c[1], a.ms_gush || 0, a.ms_chelka || 0]);
  }
  if (guard('addresses', rows.length, 'addresses.json')) await writeFile('data/addresses.json', JSON.stringify({ updated: now, streets, codes, a: rows }));
} catch (e) { health.sources.addresses = { ok: false, error: e.message }; }

health.ok = Object.values(health.sources).every(x => x.ok !== false);
await writeFile('data/health.json', JSON.stringify(health, null, 1));
console.log('done', stats.counts, 'live projects', live.length, 'health', JSON.stringify(health));

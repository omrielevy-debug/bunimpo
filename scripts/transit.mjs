// Light rail and street works from the Tel Aviv-Yafo Municipality GIS (open data, credit + link):
// light-rail routes and stations, light-rail staging areas, road works and night works in public space.
import { writeFile, readFile } from 'node:fs/promises';

const BASE = 'https://gisn.tel-aviv.gov.il/arcgis/rest/services/IView2/MapServer';
const r5 = n => Math.round(n * 1e5) / 1e5;
const LAYERS = [
  ['route', 760, 'red'], ['route', 761, 'green'], ['route', 762, 'purple'],
  ['station', 423, 'red'], ['station', 764, 'green'], ['station', 766, 'purple'],
  ['staging', 633], ['roadworks', 853], ['nightworks', 858]
];

async function getJSON(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'bunimpo-prototype (GitHub Actions)' } });
      if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
      return await res.json();
    } catch (e) { console.warn('retry', i + 1, url.slice(0, 120), e.message); await new Promise(r => setTimeout(r, 3000 * (i + 1))); }
  }
  throw new Error('failed ' + url);
}
const rr = c => typeof c[0] === 'number' ? [r5(c[0]), r5(c[1])] : c.map(rr);
// only what a neighbour needs; no names or phone numbers of contractors or contact people
const KEEP = {
  route: ['line', 'mikta_teor', 'startWork', 'startwork', 'endWork', 'startInf2', 'endinf2', 'level'],
  station: ['line', 'station_name_HEB', 'type'], staging: [],
  roadworks: ['t_ktovet', 'mahut_avoda', 'sivug_yom_layla', 'tzimtzum_netivim', 'commnets', 'time_start', 'time_end', 'date_start', 'date_end'],
  nightworks: ['t_rechov', 't_rechov_me', 't_rechov_ad', 'taarichim_shaot', 'gorem_yozem_rishayon', 'tr_avodat_laila_me', 'tr_avodat_laila_ad']
};
// thin a ring: drop points closer than ~1.5 m to the straight line between their neighbours (Douglas-Peucker)
function thin(pts, tol = 0.000015) {
  if (pts.length < 5) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1;
    const [x1, y1] = pts[a], [x2, y2] = pts[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1e-12;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const thinG = g => g.type === 'Polygon' ? { ...g, coordinates: g.coordinates.map(r => thin(r)) } : g.type === 'MultiPolygon' ? { ...g, coordinates: g.coordinates.map(p => p.map(r => thin(r))) } : g.type === 'LineString' ? { ...g, coordinates: thin(g.coordinates) } : g;
const dmy = v => { const m = String(v || '').match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) : null; };
const today = Date.now() - 864e5;
const clean = v => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 200) : v;

const out = [], fields = {};
for (const [kind, id, line] of LAYERS) {
  try {
    const meta = await getJSON(`${BASE}/${id}?f=json`);
    fields[id] = { name: meta.name, geometryType: meta.geometryType, fields: (meta.fields || []).map(f => [f.name, f.alias, f.type]) };
    for (let off = 0; ; off += 1000) {
      const q = new URLSearchParams({ where: '1=1', outFields: '*', returnGeometry: 'true', outSR: '4326', f: 'geojson', resultOffset: String(off), resultRecordCount: '1000' });
      const j = await getJSON(`${BASE}/${id}/query?${q}`);
      const fs = j.features || [];
      for (const f of fs) {
        if (!f.geometry) continue;
        const p = {}; for (const k of KEEP[kind]) { const v = f.properties?.[k]; if (v != null && v !== '') p[k] = clean(v); }
        // works that already ended are left out
        if (kind === 'nightworks' && p.tr_avodat_laila_ad && p.tr_avodat_laila_ad < today) continue;
        if (kind === 'roadworks' && dmy(p.date_end) && dmy(p.date_end) < today) continue;
        out.push({ type: 'Feature', geometry: thinG({ type: f.geometry.type, coordinates: rr(f.geometry.coordinates) }), properties: { L: kind, ...p, ...(line ? { line } : {}) } });
      }
      fields[id].count = (fields[id].count || 0) + fs.length;
      if (fs.length < 1000 && !j.exceededTransferLimit) break;
      if (!fs.length) break;
    }
    console.log(`layer ${id} (${kind}): ${fields[id].count}`);
  } catch (e) { console.warn('layer', id, 'failed:', e.message); fields[id] = { ...(fields[id] || {}), error: e.message }; }
}
// keep yesterday's file if today's came back much smaller (a source hiccup)
let prev = 0; try { prev = JSON.parse(await readFile('data/transit.geojson', 'utf8')).features.length; } catch {}
if (prev && out.length < prev * .7) console.warn(`transit shrank ${prev} → ${out.length}: kept yesterday's file`);
else await writeFile('data/transit.geojson', JSON.stringify({ type: 'FeatureCollection', updated: new Date().toISOString(), features: out }));
await writeFile('data/transit-fields.json', JSON.stringify(fields, null, 1));

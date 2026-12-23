// Light rail and street works from the Tel Aviv-Yafo Municipality GIS (open data, credit + link):
// light-rail routes and stations, light-rail staging areas, road works and night works in public space.
import { writeFile, readFile } from 'node:fs/promises';

const BASE = 'https://gisn.tel-aviv.gov.il/arcgis/rest/services/IView2/MapServer';
const r5 = n => Math.round(n * 1e5) / 1e5;
const LAYERS = [
  ['route', 760, 'red'], ['route', 761, 'green'], ['route', 762, 'purple'],
  ['station', 423, 'red'], ['station', 764, 'green'], ['station', 766, 'purple'],
  ['staging', 633], ['roadworks', 852], ['roadworks', 853], ['nightworks', 858]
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
        const p = {}; for (const [k, v] of Object.entries(f.properties || {})) if (v != null && v !== '' && !/^(shape|oid|objectid|globalid)/i.test(k)) p[k] = clean(v);
        out.push({ type: 'Feature', geometry: { type: f.geometry.type, coordinates: rr(f.geometry.coordinates) }, properties: { L: kind, id, ...(line ? { line } : {}), ...p } });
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

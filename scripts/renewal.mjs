// Signals for the "signature stage" of a building, from open government sources (not the municipality):
//  1) Israel Planning Administration XPLAN — Tel Aviv-Yafo plans that are urban renewal / pinui binui, with their status and Mavat link.
//  2) data.gov.il "התחדשות עירונית" — compounds declared by the Government Authority for Urban Renewal (track, planning status).
// Runs after fetch.mjs; a failure here never stops the municipal data. Writes data/xplan.geojson, data/compounds.json, data/sources.json.
import { writeFile, readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);
const r5 = n => Math.round(n * 1e5) / 1e5;
const txt = (v, n = 200) => v == null ? null : String(v).replace(/\s+/g, ' ').trim().slice(0, n) || null;
const day = v => { if (v == null || v === '') return null; const d = typeof v === 'number' ? new Date(v) : /^\d{1,2}\/\d{1,2}\/\d{4}/.test(v) ? new Date(v.replace(/^(\d+)\/(\d+)\/(\d+).*/, '$3-$2-$1')) : new Date(v); return isNaN(d) ? null : d.toISOString().slice(0, 10); };
const log = { updated: new Date().toISOString() };

// The planning server only speaks old TLS, so go through curl (and relax its security level if the first try fails).
async function curlJSON(url) {
  const base = ['-sS', '--max-time', '90', '-A', 'bunimpo-prototype (GitHub Actions)', url];
  for (const extra of [[], ['--ciphers', 'DEFAULT@SECLEVEL=1'], ['--tlsv1.2', '--ciphers', 'DEFAULT@SECLEVEL=0']]) {
    try { const { stdout } = await run('curl', [...extra, ...base], { maxBuffer: 256 * 1024 * 1024 }); return JSON.parse(stdout); }
    catch (e) { console.warn('curl', extra.join(' ') || 'default', e.message.slice(0, 160)); }
  }
  throw new Error('failed ' + url.slice(0, 120));
}

// ── 1) XPLAN
const X = 'https://ags.iplan.gov.il/arcgisiplan/rest/services/PlanningPublic/xplan_without_77_78/MapServer/1';
const RENEW = /פינוי|התחדשות|תמ"?א\s*38|38\/|עיבוי/;
try {
  const meta = await curlJSON(`${X}?f=json`);
  log.xplanFields = (meta.fields || []).map(f => f.name);
  const page = Math.min(meta.maxRecordCount || 1000, 1000), feats = [];
  for (let off = 0; off < 50000; off += page) {
    const q = new URLSearchParams({ where: "jurstiction_area_name LIKE '%תל אביב%'", outFields: '*', returnGeometry: 'true', outSR: '4326', maxAllowableOffset: '0.00002', f: 'json', resultOffset: String(off), resultRecordCount: String(page) });
    const j = await curlJSON(`${X}/query?${q}`);
    if (j.error) throw new Error(JSON.stringify(j.error).slice(0, 200));
    const f = j.features || []; feats.push(...f);
    console.log('xplan', feats.length);
    if (f.length < page && !j.exceededTransferLimit) break;
    if (!f.length) break;
  }
  log.xplanAll = feats.length;
  const out = { type: 'FeatureCollection', features: [] };
  for (const f of feats) {
    const a = f.attributes || {}, text = `${a.pl_name ?? ''} ${a.pl_objectives ?? ''}`;
    if (!RENEW.test(text) || !f.geometry?.rings) continue;
    out.features.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: f.geometry.rings.map(r => r.map(p => [r5(p[0]), r5(p[1])])) }, properties: {
      no: txt(a.pl_number, 40), name: txt(a.pl_name, 160), st: txt(a.station_desc, 60), url: txt(a.pl_url, 300),
      pinui: /פינוי/.test(text), d: day(a.last_update_date) || day(a.date_saf) || day(a.open_date) } });
  }
  log.xplanRenewal = out.features.length;
  log.xplanStations = [...new Set(out.features.map(f => f.properties.st))];
  await writeFile('data/xplan.geojson', JSON.stringify(out));
} catch (e) { log.xplanError = e.message; console.warn('xplan failed', e.message); }

// ── 2) data.gov.il — declared urban renewal compounds
const RES = 'f65a0daf-f737-49c5-9424-d378d52104f5';
try {
  const recs = [];
  for (let off = 0; off < 20000; off += 1000) {
    const r = await fetch(`https://data.gov.il/api/3/action/datastore_search?resource_id=${RES}&limit=1000&offset=${off}`, { headers: { 'User-Agent': 'bunimpo-prototype (GitHub Actions)' } });
    const j = await r.json(); const rs = j.result?.records || [];
    if (off === 0) log.compoundFields = (j.result?.fields || []).map(f => f.id);
    recs.push(...rs); if (rs.length < 1000) break;
  }
  log.compoundsAll = recs.length;
  const ta = recs.filter(r => Object.values(r).some(v => /תל אביב/.test(String(v ?? ''))));
  log.compoundsTA = ta.length;
  // keep every column (names are not documented); the app reads the plan number, track and status by pattern
  await writeFile('data/compounds.json', JSON.stringify({ updated: log.updated, items: ta.map(r => { const o = {}; for (const [k, v] of Object.entries(r)) if (k !== '_id' && v != null && v !== '') o[k] = typeof v === 'string' ? txt(v, 200) : v; return o; }) }));
} catch (e) { log.compoundsError = e.message; console.warn('compounds failed', e.message); }

// Developer disclosures (TASE / MAYA) are collected by hand into data/maya.json — never scraped.
try { JSON.parse(await readFile('data/maya.json', 'utf8')); } catch { await writeFile('data/maya.json', JSON.stringify({ note: 'Signature rates from public companies\' TASE (MAYA) disclosures, entered by hand with date and link.', items: [] }, null, 1)); }
await writeFile('data/sources.json', JSON.stringify(log, null, 1));
console.log('renewal done', log);

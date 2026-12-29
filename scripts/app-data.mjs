// Data for the iPhone app, worked out with the SAME code the website uses (taken from app.js), so both
// show the same projects, wording and numbers:
//  data/app.json        every project on the map with its card text ready to show,
//                       and for each address of the city: its project (within 30 m), pinui binui plan and signature stage
//  data/style-ios.json  the map style (same colours as the website)
import { readFile, writeFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

const src = await readFile('app.js', 'utf8');
const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' });
// the website's code sits inside one top-level block; collect its declarations by name
const block = ast.body.find(n => n.type === 'BlockStatement');
const decl = new Map();   // name → { code, uses }
const usesOf = node => { const u = new Set(); walk.full(node, x => { if (x.type === 'Identifier') u.add(x.name); }); return u; };
for (const n of block.body) {
  if (n.type === 'FunctionDeclaration') decl.set(n.id.name, { code: src.slice(n.start, n.end), uses: usesOf(n), at: n.start });
  else if (n.type === 'VariableDeclaration') for (const d of n.declarations) if (d.id.type === 'Identifier') decl.set(d.id.name, { code: `${n.kind} ${src.slice(d.start, d.end)};`, uses: d.init ? usesOf(d.init) : new Set(), at: d.start });
}
// what the app needs, plus everything those use (but nothing that touches the page or the map)
const NEED = ['style', 'buildFeats', 'stageIdx', 'estimate', 'estTxt', 'detailsHtml', 'addrHtml', 'lastFileDate', 'sigStage', 'inGeom', 'dist', 'C', 'mDate'];
const PAGE = new Set(['$', 'phone', 'map', 'renderTags', 'ready', 'D', 'homeMatch', 'homePlan', 'home', 'pal']);
const missing = NEED.filter(k => !decl.has(k));
if (missing.length) throw new Error('app.js no longer declares: ' + missing.join(', '));
const take = new Set(), todo = [...NEED];
while (todo.length) { const k = todo.pop(); if (take.has(k) || PAGE.has(k) || !decl.has(k)) continue; take.add(k); for (const u of decl.get(k).uses) if (decl.has(u) && !take.has(u)) todo.push(u); }
const code = "let pal = 't';\n" + [...take].sort((a, b) => decl.get(a).at - decl.get(b).at).map(k => decl.get(k).code).join('\n');

const J = async f => JSON.parse(await readFile(f, 'utf8'));
const opt = async (f, d) => { try { return await J(f); } catch { return d; } };
const [pj, sj, plans, stats, addr] = await Promise.all([J('data/projects.json'), J('data/sites.json'), J('data/plans.geojson'), opt('data/stats.json', null), J('data/addresses.json')]);
const D = { projects: pj.items, sites: sj.items, plans, stats, updated: pj.updated,
  xplan: (await opt('data/xplan.geojson', { features: [] })).features || [], compounds: (await opt('data/compounds.json', { items: [] })).items || [],
  maya: (await opt('data/maya.json', { items: [] })).items || [], protocols: (await opt('data/protocols.json', { reqs: [] })).reqs || [] };

const ctx = vm.createContext({ D, console, homeMatch: null, homePlan: null, map: { getSource: () => ({ setData() {} }), once() {} }, ready: true, renderTags() {}, phone: { dataset: {} } });
vm.runInContext(code + '\nglobalThis.__x = { style, buildFeats, stageIdx, estimate, estTxt, detailsHtml, addrHtml, lastFileDate, sigStage, inGeom, dist, C, mDate };', ctx);
const X = ctx.__x;
X.buildFeats();
const F = ctx.D.feats;

// HTML of the website → plain lines for the app
const strip = h => String(h || '').replace(/<small>.*?<\/small>/g, '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const lis = h => [...String(h || '').matchAll(/<li>(.*?)<\/li>/g)].map(m => { const n = m[1].match(/<small>(.*?)<\/small>/); return n ? { t: strip(m[1]), n: strip(n[1]) } : { t: strip(m[1]) }; });
const ARCH = a => a?.replace(/^https?:\/\/handasa-archive\//i, 'https://archive-binyan.tel-aviv.gov.il/');
const r5 = v => Math.round(v * 1e5) / 1e5;

const feats = F.map(f => {
  const p = f.kind === 'permit' ? f.o : f.permit;
  const o = { id: f.id, c: [r5(f.c[0]), r5(f.c[1])], kind: f.kind, ty: f.ty, lv: f.lv, kind_t: f.kindTxt, stage: f.stage, stage_t: f.stageLong };
  if (f.rtype === 'rova') o.sub = 'לפי תכנית העירייה שמחליפה את תמ״א 38';
  if (f.o?.file) o.file = String(f.o.file);
  if (f.kind === 'plan') return o;
  if (f.kind !== 'proto' && String(f.addr || '').includes(',')) { const h = X.addrHtml(f), head = strip(h.split('<ul')[0]), list = [...new Set(lis(h).map(x => x.t))]; if (list.length > 1) o.addr = { head, list }; }
  o.short_addr = String(f.addr || '').split(/\s*,\s*/)[0].replace(/^רחוב\s+/, '').replace(/\s*מס['׳]\s*/, ' ').trim();
  if (p) o.track = X.stageIdx(p);
  if (f.kind === 'proto') { o.proto = { body: f.o.body || '', date: f.o.date || null, doc: f.o.doc || null }; return o; }
  const e = X.estimate(f); o.est = { t: X.estTxt(e), guess: !!(e && !e.done && !e.note) }; if (e?.hist) o.est.hist = e.hist;
  const dh = X.detailsHtml(p?.what || f.o.what);
  if (dh) { const L = lis(dh).filter((x, i, a) => a.findIndex(y => y.t === x.t) === i); o.details = L.length ? L : [{ t: strip(dh.replace(/^.*?<b>מה ביקשו<\/b>/, '')) }]; }
  const last = X.lastFileDate(p); if (last) o.last = last;
  const L = []; const a = ARCH(f.kind === 'site' ? f.o.archive : null); if (a) L.push({ t: 'לתיק הבניין בארכיון העירייה', u: a });
  const sim = p?.sim; if (sim && /^https?:/.test(sim)) L.push({ t: 'הדמיית הבניין', u: sim });
  if (L.length) o.links = L;
  return o;
});

// for every address: the project within 30 m, the pinui binui plan it is in, its signature stage (as on the website)
const nonPlan = F.map((f, i) => [f, i]).filter(([f]) => f.kind !== 'plan');
const grid = new Map(), cell = c => `${Math.floor(c[0] / 0.0005)},${Math.floor(c[1] / 0.0005)}`;
for (const [f, i] of nonPlan) { const k = cell(f.c); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([f, i]); }
const nearOf = c => { const [gx, gy] = cell(c).split(',').map(Number); let best = null;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const [f, i] of grid.get(`${gx + dx},${gy + dy}`) || []) { const d = X.dist(c, f.c); if (d < 30 && (!best || d < best[1])) best = [i, d]; }
  return best ? best[0] : -1; };
const pinuiPlans = plans.features.filter(f => f.properties.pinui).map(f => { const xs = f.geometry.coordinates.flat(Infinity); const lo = xs.filter((_, i) => !(i % 2)), la = xs.filter((_, i) => i % 2); return { f, b: [Math.min(...lo), Math.min(...la), Math.max(...lo), Math.max(...la)] }; });
const planList = [], planIdx = new Map(), sigList = [], sigIdx = new Map(), rows = [];
const fmtSig = e => e && { line: e.line, src: e.src, d: e.d ? `${e.dl ? e.dl + ' ' : ''}${X.mDate(e.d)}` : '', url: e.url || null, ...(e.pct != null ? { pct: e.pct, req: e.req } : {}) };
addr.a.forEach((r, ri) => {
  const c = [r[3], r[4]], lbl = `${addr.streets[r[0]]} ${r[1]}${r[2] || ''}`;
  const m = nearOf(c);
  const pl = pinuiPlans.find(x => c[0] >= x.b[0] && c[0] <= x.b[2] && c[1] >= x.b[1] && c[1] <= x.b[3] && X.inGeom(c, x.f.geometry))?.f.properties || null;
  ctx.homeMatch = m >= 0 ? F[m] : null; ctx.homePlan = pl;
  const s = X.sigStage(c, lbl);
  let p = -1, g = -1;
  if (pl) { const k = pl.id ?? pl.no ?? pl.name; if (!planIdx.has(k)) { planIdx.set(k, planList.length); planList.push({ status: pl.status || 'יש תכנית', name: pl.name || '', docs: pl.docs || null }); } p = planIdx.get(k); }
  if (s) { const v = { i: s.top.i, top: fmtSig(s.top), ...(s.maya && s.maya !== s.top ? { maya: fmtSig(s.maya) } : s.maya ? { maya_is_top: true } : {}) }; const k = JSON.stringify(v); if (!sigIdx.has(k)) { sigIdx.set(k, sigList.length); sigList.push(v); } g = sigIdx.get(k); }
  if (m >= 0 || p >= 0 || g >= 0) rows.push([ri, m, p, g]);
});

await writeFile('data/app.json', JSON.stringify({ v: 1, updated: D.updated, addrUpdated: addr.updated || null, made: new Date().toISOString(), feats, plans: planList, sigs: sigList, addr: rows }));
await writeFile('data/style-ios.json', JSON.stringify(X.style()));
console.log(`app.json: ${feats.length} projects, ${rows.length} addresses with info, ${sigList.length} signature texts, ${planList.length} plans`);

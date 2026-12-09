// Second source for building requests: the published protocols of the Tel Aviv-Yafo planning sub-committee
// (licensing & supervision) and the licensing authority. Some requests discussed there are missing from the
// city's permit map layer, so the app adds them, marked as coming from a protocol.
// 1) find the PDF links on the city's transparency pages (they are drawn by script, so a headless browser reads them)
// 2) read each new PDF's text (pdftotext), and pull out: request number, building file, type, decision, date
// Writes data/protocols.json (results + which PDFs were already read) and data/protocols-log.json (diagnostics).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { chromium } from 'playwright';
const run = promisify(execFile);
const PAGES = ['https://www.tel-aviv.gov.il/Transparency/Pages/Supervision.aspx', 'https://www.tel-aviv.gov.il/Transparency/Pages/Authority.aspx'];
const SINCE = new Date(Date.now() - 2 * 365.25 * 864e5);          // two years back
const log = { started: new Date().toISOString(), pages: {}, xhr: [], errors: [] };
let state = { docs: {}, reqs: [] };
try { state = JSON.parse(await readFile('data/protocols.json', 'utf8')); } catch {}
if (state.v !== 4) state = { v: 4, docs: {}, reqs: [], missing: state.missing || {} };           // format changed: read everything again

// ── 1) links
const links = new Map();
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ locale: 'he-IL', userAgent: 'Mozilla/5.0 bunimpo-prototype (GitHub Actions)' });
  const page = await ctx.newPage();
  page.on('response', r => { const u = r.url(); if (/_api|_vti_bin|\.json|lists/i.test(u)) log.xhr.push(u.slice(0, 300)); });
  for (const url of PAGES) {
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
      await page.waitForTimeout(3000);
      // some lists page their rows: keep pressing "more"/"next" while new links appear
      for (let round = 0; round < 60; round++) {
        const found = await page.$$eval('a[href*=".pdf"]', as => as.map(a => ({ href: a.href, text: (a.textContent || '').trim() })));
        const before = links.size;
        for (const f of found) if (/פרוטוקול/.test(decodeURIComponent(f.href)) && /(רשות רישוי|ועדת משנה לתכנון ובני)/.test(decodeURIComponent(f.href)) && !/עסקים/.test(decodeURIComponent(f.href))) links.set(f.href, f.text);
        const more = await page.$('text=/^(הבא|עוד|טען עוד|לעמוד הבא)$/');
        if (!more || links.size === before && round > 0) break;
        await more.click().catch(() => {}); await page.waitForTimeout(1500);
      }
      log.pages[url] = links.size;
    } catch (e) { log.errors.push(`page ${url}: ${e.message.slice(0, 200)}`); }
  }
} finally { await browser.close(); }

// The lists on the pages show only the latest documents, so older ones are found by their predictable names.
const nowYY = new Date().getFullYear() % 100, sinceYY = SINCE.getFullYear() % 100;
const NAMES = [['פרוטוקול דיון מאושר ועדת משנה לתכנון ובניה', 2, 45], ['פרוטוקול החלטות ועדת משנה לתכנון ובניה', 2, 45], ['פרוטוקול החלטות רשות רישוי', 1, 340]];
state.missing ||= {};
const cands = [];
for (let yy = sinceYY; yy <= nowYY; yy++) for (const [pre, k, max] of NAMES) for (let n = 1; n <= max; n++) {
  const name = `${pre} ${k}-${yy}-${String(n).padStart(4, '0')}.pdf`;
  if (state.docs[name] || (state.missing[name] && yy < nowYY)) continue;           // known, or known missing in a past year
  cands.push(name);
}
const BASE = 'https://www.tel-aviv.gov.il/Transparency/DocLib3/';
for (let i = 0; i < cands.length; i += 12) {
  await Promise.all(cands.slice(i, i + 12).map(async name => {
    const href = BASE + encodeURIComponent(name);
    try { const r = await fetch(href, { method: 'HEAD', headers: { 'User-Agent': 'bunimpo-prototype (GitHub Actions)' } });
      if (r.ok) { links.set(href, name); delete state.missing[name]; } else state.missing[name] = r.status; } catch { state.missing[name] = 'err'; }
  }));
}
log.guessed = cands.length;

// ── 2) read new PDFs
const dateOf = (name, text) => {
  const m = text.match(/מתאריך\s*(\d{2})\/(\d{2})\/(\d{4})/) || text.match(/תאריך:\s*(\d{2})\/(\d{2})\/(\d{4})/) || name.match(/(\d{1,2})\.(\d{1,2})\.(\d{2,4})/);
  if (!m) return null; const y = m[3].length === 2 ? '20' + m[3] : m[3];
  return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
};
const DECIDE = [[/לא לאשר|לדחות את הבקשה|לסרב/, 'נדחתה'], [/לשוב ולדון|לדחות את הדיון|להעביר לדיון|לשוב לדיון/, 'הדיון נדחה'], [/לאשר/, 'אושרה']];
// what the request is for, read from its own section (the agenda line is cut across columns)
const kindOf = t => { const tama = /תמ["״׳']?א/.test(t), nw = /בני[י]?ה חדשה/.test(t);
  return tama && nw ? 'tamaNew' : tama ? 'tamaAdd' : nw ? 'new' : /הריסה/.test(t) ? 'demolish' : /תוספות? בני[י]?ה|תוספת קומ/.test(t) ? 'add' : 'other'; };
const TYPE = /(תוספות? בני[י]?ה[^|]{0,40}?תמ"?א\s*38|בני[י]?ה חדשה[^|]{0,30}?תמ"?א\s*38|בני[י]?ה חדשה[^|]{0,40}|תוספות? בני[י]?ה[^|]{0,40}|הריסה[^|]{0,30}|שינויים[^|]{0,30}|שימוש חורג[^|]{0,30})/;
await mkdir('/tmp/prot', { recursive: true });
let read = 0;
for (const [href, title] of links) {
  const name = decodeURIComponent(href.split('/').pop());
  if (state.docs[name]) continue;
  const ny = name.match(/\b\d-(\d{2})-\d{4}\b/);
  if (ny && +ny[1] < sinceYY) { state.docs[name] = { old: true }; continue; }          // older than two years, by its number
  if (read >= 400) break;                                          // a first run reads at most 400 PDFs; the rest follow on later days
  try {
    const res = await fetch(href, { headers: { 'User-Agent': 'bunimpo-prototype (GitHub Actions)' } });
    if (!res.ok) throw new Error(res.status);
    const buf = Buffer.from(await res.arrayBuffer()), f = `/tmp/prot/${read}.pdf`;
    await writeFile(f, buf);
    const { stdout } = await run('pdftotext', ['-layout', '-enc', 'UTF-8', f, '-'], { maxBuffer: 64 * 1024 * 1024 });
    const text = stdout.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '');
    const date = dateOf(name, text);
    read++;
    if (date && new Date(date) < SINCE) { state.docs[name] = { date, old: true }; continue; }
    const body = /רשות רישוי/.test(name) ? 'רשות רישוי' : 'ועדת משנה לתכנון ובנייה';
    // agenda lines carry the building file (4 digits-3 digits, maybe a letter) and the request (2 digits-4 digits) together
    const found = new Map();
    for (const line of text.split('\n')) {
      const fm = line.match(/(\d{4}-\d{3}[א-ת]?)/), rm = line.match(/(?<![\d-])(\d{2}-\d{4})(?![\d-])/);
      if (!fm || !rm) continue;
      if (!found.has(rm[1])) found.set(rm[1], { req: rm[1], file: fm[1], kind: kindOf(line), line: line.replace(/\s+/g, ' ').trim().slice(0, 160) });
    }
    // decisions: each request's section starts with "בקשת רישוי: NN-NNNN"; the first decision word after "ההחלטה" in it
    // the label and the number can come out in either order in right-to-left text
    const marks = [...text.matchAll(/בקשת רישוי:?\s*(\d{2}-\d{4})|(\d{2}-\d{4})\s*:?\s*בקשת רישוי/g)].map(m => ({ r: m[1] || m[2], at: m.index }));
    if (!log.snippet && marks.length) log.snippet = text.slice(Math.max(0, marks[0].at - 300), marks[0].at + 1500);
    const parts = marks.map((m, i) => [m.r, text.slice(m.at, marks[i + 1]?.at ?? text.length)]);
    for (const [r, p] of parts) {
      if (!found.has(r)) continue;
      const after = p.split(/ההחלטה/)[1] || '';
      const d = DECIDE.find(([re]) => re.test(after.slice(0, 600)));
      if (d) found.get(r).decision = d[1];
      // the "סיווג" (classification) line says exactly what the request is; otherwise the start of the section
      const cls = p.split('\n').find(l => /סיווג/.test(l));
      const k = kindOf(cls || p.slice(0, 2500)); if (k !== 'other' || !found.get(r).kind) found.get(r).kind = k;
      if (cls) found.get(r).cls = cls.replace(/סיווג|תיק בניין|[\d-]{6,}/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
    }
    for (const x of found.values()) state.reqs.push({ ...x, date, body, doc: href });
    state.docs[name] = { date, n: found.size };
  } catch (e) { log.errors.push(`pdf ${name}: ${String(e.message || e).slice(0, 160)}`); }
}
// newest decision per request wins
const best = new Map();
for (const r of state.reqs) { const o = best.get(r.req); if (!o || String(r.date) > String(o.date)) best.set(r.req, r); }
state.reqs = [...best.values()];
// place each request by its building file: street code (4 digits) and house number (3 digits, maybe a letter)
try {
  const A = JSON.parse(await readFile('data/addresses.json', 'utf8')), byFile = new Map();
  A.a.forEach(r => { const code = A.codes?.[r[0]]; if (code == null) return; const k = `${code}-${r[1]}${r[2] || ''}`; if (!byFile.has(k)) byFile.set(k, { c: [r[3], r[4]], addr: `${A.streets[r[0]]} ${r[1]}${r[2] || ''}` }); });
  let placed = 0;
  for (const r of state.reqs) {
    const m = r.file?.match(/^(\d{4})-(\d{3})([א-ת]?)$/); if (!m) continue;
    const hit = byFile.get(`${+m[1]}-${+m[2]}${m[3]}`) || byFile.get(`${+m[1]}-${+m[2]}`);
    if (hit) { r.c = hit.c; r.addr = hit.addr; placed++; }
  }
  log.placed = placed;
} catch (e) { log.errors.push('place ' + e.message); }
// coverage: of the requests these protocols discussed in the last 4 months that the app shows (TAMA 38, new buildings),
// how many are also on the city's permit map layer
try {
  const pj = JSON.parse(await readFile('data/projects.json', 'utf8')).items;
  const inGIS = new Set(pj.map(p => { const s = String(p.req ?? ''); return s.length === 8 ? `${s.slice(2, 4)}-${s.slice(4)}` : null; }).filter(Boolean));
  const recent = state.reqs.filter(r => ['tamaNew', 'tamaAdd', 'new'].includes(r.kind) && r.date && (Date.now() - new Date(r.date)) < 120 * 864e5);
  const hit = recent.filter(r => inGIS.has(r.req)).length, inApp = recent.filter(r => inGIS.has(r.req) || r.c).length;
  const pc = n => recent.length ? Math.round(n / recent.length * 1000) / 10 : null;
  // pct: on the city's permit map alone; appPct: in the app, which adds the protocol-only requests it could place
  state.coverage = { asOf: new Date().toISOString().slice(0, 10), discussed: recent.length, onCityMap: hit, pct: pc(hit), inApp, appPct: pc(inApp) };
  log.coverage = state.coverage;
} catch (e) { log.errors.push('coverage ' + e.message); }
state.updated = new Date().toISOString();
log.links = links.size; log.read = read; log.reqs = state.reqs.length; log.sample = [...links.keys()].slice(0, 5).map(decodeURIComponent);
await writeFile('data/protocols.json', JSON.stringify(state));
await writeFile('data/protocols-log.json', JSON.stringify(log, null, 1));
console.log('protocols', JSON.stringify({ links: links.size, read, reqs: state.reqs.length, errors: log.errors.length }));

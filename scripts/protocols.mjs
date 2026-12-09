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

// ── 2) read new PDFs
const dateOf = (name, text) => {
  const m = text.match(/מתאריך\s*(\d{2})\/(\d{2})\/(\d{4})/) || text.match(/תאריך:\s*(\d{2})\/(\d{2})\/(\d{4})/) || name.match(/(\d{1,2})\.(\d{1,2})\.(\d{2,4})/);
  if (!m) return null; const y = m[3].length === 2 ? '20' + m[3] : m[3];
  return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
};
const DECIDE = [[/לא לאשר|לדחות את הבקשה|לסרב/, 'נדחתה'], [/לשוב ולדון|לדחות את הדיון|להעביר לדיון|לשוב לדיון/, 'הדיון נדחה'], [/לאשר/, 'אושרה']];
const TYPE = /(תוספות? בני[י]?ה[^|]{0,40}?תמ"?א\s*38|בני[י]?ה חדשה[^|]{0,30}?תמ"?א\s*38|בני[י]?ה חדשה[^|]{0,40}|תוספות? בני[י]?ה[^|]{0,40}|הריסה[^|]{0,30}|שינויים[^|]{0,30}|שימוש חורג[^|]{0,30})/;
await mkdir('/tmp/prot', { recursive: true });
let read = 0;
for (const [href, title] of links) {
  const name = decodeURIComponent(href.split('/').pop());
  if (state.docs[name]) continue;
  if (read >= 400) break;                                          // a first run reads at most 400 PDFs; the rest follow on later days
  try {
    const res = await fetch(href, { headers: { 'User-Agent': 'bunimpo-prototype (GitHub Actions)' } });
    if (!res.ok) throw new Error(res.status);
    const buf = Buffer.from(await res.arrayBuffer()), f = `/tmp/prot/${read}.pdf`;
    await writeFile(f, buf);
    const { stdout } = await run('pdftotext', ['-layout', '-enc', 'UTF-8', f, '-'], { maxBuffer: 64 * 1024 * 1024 });
    const text = stdout.replace(/‏|‎/g, '');
    const date = dateOf(name, text);
    read++;
    if (date && new Date(date) < SINCE) { state.docs[name] = { date, old: true }; continue; }
    const body = /רשות רישוי/.test(name) ? 'רשות רישוי' : 'ועדת משנה לתכנון ובנייה';
    // agenda lines carry the building file (4 digits-3 digits, maybe a letter) and the request (2 digits-4 digits) together
    const found = new Map();
    for (const line of text.split('\n')) {
      const fm = line.match(/(\d{4}-\d{3}[א-ת]?)/), rm = line.match(/(?<![\d-])(\d{2}-\d{4})(?![\d-])/);
      if (!fm || !rm) continue;
      const t = line.match(TYPE)?.[0]?.replace(/\s+/g, ' ').trim() || null;
      if (!found.has(rm[1])) found.set(rm[1], { req: rm[1], file: fm[1], type: t, line: line.replace(/\s+/g, ' ').trim().slice(0, 160) });
    }
    // decisions: each request's section starts with "בקשת רישוי: NN-NNNN"; the first decision word after "ההחלטה" in it
    const parts = text.split(/בקשת רישוי:\s*/).slice(1);
    for (const p of parts) {
      const r = p.match(/^(\d{2}-\d{4})/)?.[1]; if (!r || !found.has(r)) continue;
      const after = p.split(/ההחלטה/)[1] || '';
      const d = DECIDE.find(([re]) => re.test(after.slice(0, 600)));
      if (d) found.get(r).decision = d[1];
      if (!found.get(r).type) { const t = p.slice(0, 1500).match(TYPE)?.[0]; if (t) found.get(r).type = t.replace(/\s+/g, ' ').trim(); }
    }
    for (const x of found.values()) state.reqs.push({ ...x, date, body, doc: href });
    state.docs[name] = { date, n: found.size };
  } catch (e) { log.errors.push(`pdf ${name}: ${String(e.message || e).slice(0, 160)}`); }
}
// newest decision per request wins
const best = new Map();
for (const r of state.reqs) { const o = best.get(r.req); if (!o || String(r.date) > String(o.date)) best.set(r.req, r); }
state.reqs = [...best.values()];
state.updated = new Date().toISOString();
log.links = links.size; log.read = read; log.reqs = state.reqs.length; log.sample = [...links.keys()].slice(0, 5).map(decodeURIComponent);
await writeFile('data/protocols.json', JSON.stringify(state));
await writeFile('data/protocols-log.json', JSON.stringify(log, null, 1));
console.log('protocols', JSON.stringify({ links: links.size, read, reqs: state.reqs.length, errors: log.errors.length }));

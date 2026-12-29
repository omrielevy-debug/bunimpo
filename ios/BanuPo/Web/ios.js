// The iPhone app's own additions to the prototype. The website does not load this file.
// - the iPhone's share sheet instead of the browser's
// - links open outside the app (Safari, phone)
// - a microphone in the search box: the app asks "מה הכתובת שלך?" aloud and searches what was said
(() => {
  const post = m => { try { window.webkit.messageHandlers.banupo.postMessage(m); } catch { /* not inside the app */ } };
  const SITE = 'https://omrielevy-debug.github.io/bunimpo/';
  const HERE = location.origin + location.pathname;
  document.documentElement.classList.add('app');

  // ── share: links point to the website, not to the app's inside address
  const toSite = t => String(t ?? '').split(HERE).join(SITE);
  const asData = f => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res({ name: f.name, type: f.type, data: String(r.result).split(',')[1] || '' });
    r.onerror = () => rej(r.error);
    r.readAsDataURL(f);
  });
  navigator.canShare = () => true;
  navigator.share = async (d = {}) => {
    const files = await Promise.all([...(d.files || [])].map(asData));
    post({ type: 'share', text: toSite(d.text), url: d.url ? toSite(d.url) : null, files });
  };

  // ── links: outside the app
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]'); if (!a) return;
    if (/^(https?:|tel:|mailto:)/i.test(a.href)) { e.preventDefault(); e.stopPropagation(); post({ type: 'open', url: a.href }); }
  }, true);

  // ── voice
  const q = document.getElementById('q'), form = document.getElementById('sform'), box = document.getElementById('search');
  const sugg = document.getElementById('sugg'), toastEl = document.getElementById('toast');
  if (!q || !form || !box) return;
  const placeholder = q.placeholder;
  const mic = document.createElement('button');
  mic.type = 'button'; mic.id = 'mic'; mic.setAttribute('aria-label', 'חיפוש בקול');
  mic.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  form.insertBefore(mic, form.querySelector('.go'));
  mic.addEventListener('pointerdown', e => e.preventDefault());
  mic.addEventListener('click', () => post({ type: 'voice' }));

  let toastT;
  const toast = (t, ms = 3200) => { if (!toastEl) return; toastEl.textContent = t; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, ms); };
  const quietSugg = () => { if (sugg) { sugg.hidden = true; sugg.innerHTML = ''; } };
  // the box opens the same way as when it is tapped
  const openBox = () => new Promise(res => {
    if (box.classList.contains('open')) return res();
    form.requestSubmit();
    const t0 = Date.now(), iv = setInterval(() => { if (box.classList.contains('open') || Date.now() - t0 > 1500) { clearInterval(iv); res(); } }, 40);
  });

  let seq = 0;   // only the latest state counts (states can arrive while the box is still opening)
  window.banupoVoice = {
    async state(s, text) {
      const my = ++seq, on = s === 'speaking' || s === 'listening';
      mic.classList.toggle('on', on);
      if (on) {
        const before = q.value;
        await openBox();
        if (my !== seq) return;
        q.blur(); quietSugg();
        if (s === 'speaking' && q.value === before) q.value = '';
        q.placeholder = s === 'speaking' ? 'מה הכתובת שלך?' : 'מקשיבה…';
      } else q.placeholder = placeholder;
      if (s === 'denied' && text) toast(text);
    },
    partial(t) { q.value = t; },
    async heard(t) {
      ++seq;
      await openBox();
      q.placeholder = placeholder; q.value = t; quietSugg();
      form.requestSubmit();                     // the same search as pressing the search button
    }
  };
  post({ type: 'ready' });
})();

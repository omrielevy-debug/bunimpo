// Copies the website (the prototype) into the iPhone app, so the app shows exactly the same thing.
//   ios/BanuPo/Web/index.html, app.js, style.css  ← copied from the site on every run
//   ios/BanuPo/Web/vendor/, ios.js, ios.css         ← kept in the repo (libraries and the app's own additions)
// Outside libraries come from inside the app instead of the internet; the city's data still comes fresh from the site.
import { readFile, writeFile } from 'node:fs/promises';

const ROOT = new URL('../', import.meta.url), OUT = new URL('ios/BanuPo/Web/', ROOT);
const read = f => readFile(new URL(f, ROOT), 'utf8');
const swap = (txt, from, to, file) => {
  if (!txt.includes(from)) throw new Error(`${file}: did not find ${from}`);
  return txt.split(from).join(to);
};

let html = await read('index.html');
html = html.replace(/<link rel="preconnect"[^>]*>\s*/g, '');
html = html.replace(/<link href="https:\/\/fonts\.googleapis\.com[^"]*" rel="stylesheet">/, '<link href="vendor/heebo.css" rel="stylesheet">');
html = swap(html, 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css', 'vendor/maplibre-gl.css', 'index.html');
html = swap(html, 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js', 'vendor/maplibre-gl.js', 'index.html');
html = swap(html, 'https://unpkg.com/suncalc@1.9.0/suncalc.js', 'vendor/suncalc.js', 'index.html');
html = html.replace(/ crossorigin="anonymous"/g, '').replace(/\?v=\d+/g, '');
html = swap(html, '<link href="style.css" rel="stylesheet">', '<link href="style.css" rel="stylesheet">\n<link href="ios.css" rel="stylesheet">', 'index.html');
html = swap(html, '<script src="app.js"></script>', '<script src="app.js"></script>\n<script src="ios.js"></script>', 'index.html');

let js = await read('app.js');
js = swap(js, "'https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js'", "new URL('vendor/mapbox-gl-rtl-text.js', location.href).href", 'app.js');

const css = await read('style.css');

for (const [f, t] of [['index.html', html], ['app.js', js], ['style.css', css]]) {
  if (/unpkg\.com|fonts\.googleapis|fonts\.gstatic/.test(t)) throw new Error(`${f}: still loads a library from the internet`);
  await writeFile(new URL(f, OUT), t);
}
console.log('copied the website into ios/BanuPo/Web');

// foto.mjs — le quattro foto del bagno molecolare (Playwright, Chromium, deviceScaleFactor 2): mare, aria, roccia con il
// suo minerale e i pori, l'aria di un altro pianeta. Le scene le calcola bagno.js qui (la stessa regola dell'app), la pagina
// bagno.html le disegna con resa.js e le muove nel filo bagno.worker.js.
// Uso: node strumenti/nodo.cjs prove/bagno_molecolare/foto.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { contesti } from './contesti.mjs';
import { bagno, coloriContinui } from '../../src/molecole_pdb/bagno.js';
import { coloreElemento } from '../../src/molecole_pdb/resa.js';
const radice = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), qui = path.dirname(fileURLToPath(import.meta.url));
const piatto = (k, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v);
const scene = [];
for (const l of contesti()) {
  const S = await bagno(l), X = Array.from(S.X), pixelA = (2 * l.lato * 2.7 * Math.tan(0.3)) / 1600, col = coloriContinui(S, { pixelA, coloreSopra: l.coloreSopra, coloreAtomo: coloreElemento });
  const fasi = S.fasi.map((f) => f.struttura ? `${f.nome}: ${f.struttura}${f.atomi ? `, ${f.atomi} atomi` : ''}` : `${f.nome} (${f.stato}): ${Object.entries(f.conteggi).filter(([, c]) => c).map(([k, c]) => `${c} ${k}`).join(', ')} — ${f.legge}`).join(' · ');
  const testo = `${l.nome} — ${l.dove}; T ${l.T.toFixed(1)} K, P ${(l.P / 1e5).toFixed(2)} bar; scatola ${(l.lato / 10).toFixed(0)} nm. ${fasi}`;
  S.X = null;
  scene.push(JSON.stringify({ n: X.length / 3, X, elementi: S.elementi, colori: Array.from(col.colori), fondo: col.fondo, lato: l.lato, T: l.T, testo, scena: S }, piatto));
  console.log(testo.slice(0, 400));
}
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), m = /^\/scena\/(\d+)\.json$/.exec(u);
  if (m) { r.writeHead(200, { 'content-type': 'application/json' }); r.end(scene[+m[1]]); return; }
  const f = path.join(radice, u); if (!f.startsWith(radice) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TIPI[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => server.listen(0, ok));
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pagina = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
pagina.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()); }); pagina.on('pageerror', (e) => console.log('errore:', e.message));
for (const [i, nome] of ['mare', 'aria', 'roccia', 'altro_pianeta'].entries()) {
  await pagina.goto(`http://localhost:${server.address().port}/prove/bagno_molecolare/bagno.html?i=${i}`);
  await pagina.waitForFunction(() => window.bagno?.passi >= 20, null, { timeout: 180000 });
  console.log(nome, 'passi di moto termico:', await pagina.evaluate(() => window.bagno.passi));
  await pagina.screenshot({ path: path.join(qui, `${nome}.png`) });
}
await browser.close(); server.close();

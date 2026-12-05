// foto.mjs — le foto del bagno molecolare pieno DALL'APP VERA (index.html, laboratorio.js, la stessa vista che si monta in
// fondo allo zoom: molecole_pdb/vista_pieno.js con i suoi fili), Playwright e Chromium con la grafica emulata (swiftshader),
// deviceScaleFactor 2: il mare e la roccia con un poro (i luoghi di prove/bagno_molecolare/contesti.mjs, presi
// dall'universo). L'app si apre all'avvio; il bagno si monta con window.__camera.montaBagno(luogo), la stessa funzione che
// usa la discesa. Misura: i fotogrammi al secondo, il colore medio visto da lontano contro la finestra di sopra (ΔE) e il
// salto del colore medio a ogni scatto di rotella attraverso il passaggio (dist da 1 a 300 nm, scatti di deltaY 100).
// Uso: node strumenti/nodo.cjs prove/bagno_pieno/foto.mjs   (SOLO=mare|roccia_poro; USCITA=cartella delle foto; SENZA_FOTO=1 e
// DA_NM=250: la sola misura del colore da lontano)
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { contesti } from '../bagno_molecolare/contesti.mjs';
import { preparaMezzo, distanzaPoro, deltaE } from '../../src/molecole_pdb/bagno_pieno.js';
const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), QUI = dirname(fileURLToPath(import.meta.url));
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = createServer((q, r) => { const f = join(RADICE, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RADICE)) { r.writeHead(403); return r.end(); } try { const d = readFileSync(f); r.writeHead(200, { 'Content-Type': TIPI[extname(f)] || 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const L = contesti(), mare = L[0], roccia = L[2];
// il poro della roccia: il primo punto lungo x (passi di 5 Å) sulla parete di un poro; la camera lì, il poro a sinistra
const M = await preparaMezzo(roccia); let parete = null; for (let x = 0; x < 4000 && !parete; x += 5) { const d0 = distanzaPoro(M, x, 200, 200), d1 = distanzaPoro(M, x + 5, 200, 200); if (d0 < M.rp && d1 >= M.rp) parete = [x / 10, 20, 20]; }
console.log('roccia:', roccia.dove, '· poro di raggio', (M.rp / 10).toFixed(1), 'nm, parete a', parete);
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// due pagine dell'app: la grande (1280×800, deviceScaleFactor 2) per le foto e i fotogrammi al secondo; la piccola (480×300,
// deviceScaleFactor 1, tetto di 60 000 atomi: la grafica emulata è lenta) per il colore a ogni scatto di rotella
async function apri(viewport, dsf) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: dsf }); page.setDefaultTimeout(900000);
  page.on('pageerror', (e) => console.log('ERRORE', e.message.slice(0, 300))); page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall/.test(m.text())) console.log('console', m.text().slice(0, 300)); });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForFunction(() => window.__camera?.universo3d?.pronto?.(), null, { timeout: 600000, polling: 1000 }); return page;
}
const grande = await apri({ width: 1280, height: 800 }, 2), piccola = await apri({ width: 480, height: 300 }, 1);
const pronta = (page) => page.waitForFunction(() => { const v = window.__camera.vistaAtomi; return v && v.mezzo && v.inAttesa === 0 && v.statistiche().celle > 0; }, null, { timeout: 900000, polling: 500 });
const media = (page) => page.evaluate(() => { const v = window.__camera.vistaAtomi, c = document.createElement('canvas'); c.width = 64; c.height = 40; const x = c.getContext('2d'); x.drawImage(v.gl.canvas, 0, 0, 64, 40); const d = x.getImageData(0, 0, 64, 40).data, l = (u) => { u /= 255; return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4; }, m = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += l(d[i + k]) / (d.length / 4); return m.map((u) => 255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055)); });
const fps = (page) => page.evaluate(async () => { const v = window.__camera.vistaAtomi; let n = 0; const t0 = performance.now(); while (performance.now() - t0 < 8000 || n < 3) { v.camera.yaw += 0.004; v.cambia(); await new Promise((ok) => requestAnimationFrame(ok)); n++; } return { fps: (1000 * n) / (performance.now() - t0), ...v.statistiche() }; });
const monta = (page, l, b, d, opz = {}) => page.evaluate(([l, b, d, opz]) => { window.__camera.montaBagno(l, { distNm: d, ...opz }); const v = window.__camera.vistaAtomi; v.camera.bersaglio = b; v.camera.pitch = 0.25; v.camera.yaw = 0.3; v.cambia(); }, [l, b, d, opz]);
for (const [nome, l, bers, dist] of [['mare', mare, [0, 0, 0], 4], ['roccia_poro', roccia, parete, 9]].filter((x) => !process.env.SOLO || x[0] === process.env.SOLO)) {
  if (!process.env.SENZA_FOTO) { await monta(grande, l, bers, dist); await pronta(grande); const st = await fps(grande);
  await grande.screenshot({ path: join(process.env.USCITA || QUI, `${nome}.png`), timeout: 300000 });
  console.log(nome, `${st.fps.toFixed(2)} fotogrammi al secondo (swiftshader, 2560×1600), ${st.atomi} atomi in ${st.celle} celle, orizzonte ${st.orizzonteNm.toFixed(1)} nm, ${st.msCella.toFixed(0)} ms per cella`); }
  // il passaggio: da 1 a 300 nm a scatti di rotella (deltaY 100 = ×1,127, la rotella di vista_pieno.js), il colore medio a ogni scatto
  await monta(piccola, l, bers, +(process.env.DA_NM || 1), { tettoAtomi: 60000 }); // (DA_NM: il passaggio da più lontano, per la sola misura) await piccola.evaluate(() => { const v = window.__camera.vistaAtomi; v.camera.yaw = 0; v.camera.pitch = 0; v.cambia(); }); await pronta(piccola);
  const sp = await fps(piccola); console.log(nome, `pagina piccola: ${sp.fps.toFixed(1)} fotogrammi al secondo (480×300, ${sp.atomi} atomi)`);
  let prima = await media(piccola), salto = 0, n = 0, dove = 0;
  while (true) { const d = await piccola.evaluate(() => { const v = window.__camera.vistaAtomi; v.camera.dist *= Math.exp(100 * 0.0012); v.cambia(); return v.camera.dist; }); await new Promise((ok) => setTimeout(ok, 300)); await pronta(piccola); await new Promise((ok) => setTimeout(ok, 300));
    const m = await media(piccola), dE = deltaE(m, prima); if (dE > salto) { salto = dE; dove = d; } prima = m; n++; if (d > 300) break; }
  const lontano = deltaE(prima, l.coloreSopra);
  console.log(nome, `colore di sopra ${l.coloreSopra.map(Math.round)}, visto da 300 nm ${prima.map(Math.round)}: ΔE ${lontano.toFixed(2)}; salto più grande per scatto di rotella (${n} scatti) ΔE ${salto.toFixed(2)} a ${dove.toFixed(1)} nm`);
}
await browser.close(); server.close();

// prova_rapida.mjs — (di servizio) monta un luogo a una distanza e salva una foto piccola: SOLO=mare|roccia, DIST=nm
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { contesti } from '../bagno_molecolare/contesti.mjs';
import { preparaMezzo, distanzaPoro } from '../../src/molecole_pdb/bagno_pieno.js';
const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = createServer((q, r) => { const f = join(RADICE, decodeURIComponent(q.url.split('?')[0])); try { const d = readFileSync(f); r.writeHead(200, { 'Content-Type': TIPI[extname(f)] || 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const L = contesti(), luogo = process.env.SOLO === 'roccia' ? L[2] : L[0];
let bers = [0, 0, 0]; if (process.env.SOLO === 'roccia') { const M = await preparaMezzo(luogo); let lontano = 0; for (let x = 0; x < 4000; x += 5) { const d = distanzaPoro(M, x, 200, 200); if (d > lontano) { lontano = d; bers = [x / 10, 20, 20]; } } }
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +(process.env.LARGO || 480), height: +(process.env.ALTO || 300) }, deviceScaleFactor: +(process.env.DSF || 1) }); page.setDefaultTimeout(900000);
page.on('pageerror', (e) => console.log('ERRORE', e.message.slice(0, 500))); page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall/.test(m.text())) console.log('console', m.text().slice(0, 800)); });
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
await page.waitForFunction(() => window.__camera?.universo3d?.pronto?.(), null, { timeout: 600000, polling: 1000 });
await page.evaluate(([l, b, d]) => { window.__camera.montaBagno(l, { distNm: d, moto: false, tettoAtomi: 60000 }); const v = window.__camera.vistaAtomi; v.camera.bersaglio = b; v.camera.pitch = 0.25; v.camera.yaw = 0.3; v.cambia(); }, [luogo, bers, 5]);
const pronta = () => page.waitForFunction(() => { const v = window.__camera.vistaAtomi; return v && v.mezzo && v.inAttesa === 0 && v.statistiche().celle > 0; }, null, { timeout: 900000, polling: 500 });
await pronta();
for (const D of (process.env.DIST || '4').split(',').map(Number)) {
  // con la rotella (scatti di 100) fino a D
  await page.evaluate((D) => { const v = window.__camera.vistaAtomi; let g = 0; while (Math.abs(Math.log(v.camera.dist / D)) > 0.06 && g++ < 400) v.rotella(v.camera.dist > D ? -100 : 100); v.cambia(); }, D);
  await new Promise((ok) => setTimeout(ok, 800)); await pronta(); await new Promise((ok) => setTimeout(ok, 1500));
  console.log(D, JSON.stringify(await page.evaluate(() => { const v = window.__camera.vistaAtomi, t = document.querySelectorAll("canvas"), c = document.createElement('canvas'); c.width = 240; c.height = 150; const x = c.getContext('2d'); x.drawImage(v.gl.canvas, 0, 0, 240, 150); const d = x.getImageData(0, 0, 240, 150).data, l = (u) => { u /= 255; return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4; }, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += l(d[i + k]) / (d.length / 4); return { schermo: m, medie: v.medie(), fondo: v.fondo, ...v.pesi, ...v.statistiche(), dist: v.camera.dist, tele: [...t].map((c) => [c.width, c.height, getComputedStyle(c).opacity, getComputedStyle(c).display, c.style.zIndex]) }; })));
  await page.screenshot({ path: join(process.env.USCITA || '/tmp', `rapida_${process.env.SOLO || 'mare'}_${D}.png`) });
}
await browser.close(); server.close();

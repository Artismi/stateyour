// foto.mjs — LE SCALE DA VICINO del bagno molecolare (src/molecole_pdb/vista_pieno.js): il solido come somma di Fourier
// (le frange), gli atomi coi legami a bastoncino, la densità elettronica. Misura, sulla pagina piccola (480×300,
// deviceScaleFactor 1, tetto di 60 000 atomi: la grafica emulata è lenta):
//   · il colore medio dello schermo contro la finestra di sopra (ΔE76) a 300, 30 e 10 nm, nel mare e nella roccia (ematite);
//   · la discesa da 100 nm a 100 pm a scatti di rotella (deltaY 100 = ×1/1,127, la rotella di vista_pieno.js, con l'aggancio
//     all'atomo sotto 1 nm): a ogni scatto il salto del colore medio e il salto «del giro» (strumenti/misure/analisi.mjs:
//     immagini sfocate a 240×150, la più grossa ingrandita del rapporto delle scale; un pixel è cambiato oltre ΔE 15, lo
//     scatto è un salto se cambia più del 20 % dello schermo, SOGLIE.salto).
// Poi le foto (1280×800, deviceScaleFactor 2) in questa cartella: le frange dell'ematite a 20 nm, gli atomi a 2 nm coi
// legami, la densità elettronica a 200 pm.
// node strumenti/nodo.cjs prove/bagno_resa2/foto.mjs   (SOLO=mare|roccia, SENZA_FOTO=1, SENZA_MISURE=1, USCITA=cartella;
// DA_NM: la discesa da più vicino; DETTAGLIO=1: ogni scatto, con la sua foto piccola)
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { contesti } from '../bagno_molecolare/contesti.mjs';
import { preparaMezzo, distanzaPoro, deltaE } from '../../src/molecole_pdb/bagno_pieno.js';
import { SOGLIE, labSfocato, confronta } from '../../strumenti/misure/analisi.mjs';
const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), QUI = dirname(fileURLToPath(import.meta.url)), USCITA = process.env.USCITA || QUI;
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = createServer((q, r) => { const f = join(RADICE, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RADICE)) { r.writeHead(403); return r.end(); } try { const d = readFileSync(f); r.writeHead(200, { 'Content-Type': TIPI[extname(f)] || 'application/octet-stream' }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const L = contesti(), mare = L[0], roccia = L[2];
// nella roccia: il punto lungo x (passi di 5 Å fino a 400 nm, a y = z = 20 nm) più lontano dai pori: dentro un grano
const M = await preparaMezzo(roccia); let pieno = [0, 20, 20], lontano = 0; for (let x = 0; x < 4000; x += 5) { const d = distanzaPoro(M, x, 200, 200); if (d > lontano) { lontano = d; pieno = [x / 10, 20, 20]; } }
console.log('roccia:', roccia.dove, '· bersaglio nel solido', pieno, `a ${((lontano - M.rp) / 10).toFixed(1)} nm dal poro`);
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function apri(viewport, dsf) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: dsf }); page.setDefaultTimeout(900000);
  page.on('pageerror', (e) => console.log('ERRORE', e.message.slice(0, 300))); page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/GPU stall/.test(m.text())) console.log('console', m.text().slice(0, 300)); });
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForFunction(() => window.__camera?.universo3d?.pronto?.(), null, { timeout: 600000, polling: 1000 }); return page;
}
const pronta = (page) => page.waitForFunction(() => { const v = window.__camera.vistaAtomi; return v && v.mezzo && v.inAttesa === 0 && v.statistiche().celle > 0; }, null, { timeout: 900000, polling: 500 });
const calma = async (page) => { await new Promise((ok) => setTimeout(ok, 300)); await pronta(page); await page.evaluate(() => new Promise((ok) => { window.__camera.vistaAtomi.cambia(); requestAnimationFrame(() => requestAnimationFrame(ok)); })); };
// il fotogramma della tela a 240×150 (sRGB a 8 bit) e il suo colore medio in luce lineare
const fotogramma = (page) => page.evaluate(() => { const v = window.__camera.vistaAtomi, c = document.createElement('canvas'); c.width = 240; c.height = 150; const x = c.getContext('2d'); x.drawImage(v.gl.canvas, 0, 0, 240, 150); return Array.from(x.getImageData(0, 0, 240, 150).data); });
const lin = (u) => { u /= 255; return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4; }, enc = (u) => 255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055);
const media = (d) => { const m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += lin(d[i + k]) / (d.length / 4); return m.map(enc); };
const monta = (page, l, b, d, opz = {}) => page.evaluate(([l, b, d, opz]) => { window.__camera.montaBagno(l, { distNm: d, ...opz }); const v = window.__camera.vistaAtomi; v.camera.bersaglio = b; v.camera.pitch = 0.25; v.camera.yaw = 0.3; v.cambia(); }, [l, b, d, opz]);
const a = (page, D) => page.evaluate((D) => { const v = window.__camera.vistaAtomi; v.camera.dist = D; v.cambia(); }, D);
const pesi = (page) => page.evaluate(() => window.__camera.vistaAtomi.pesi);
const luoghi = [['mare', mare, [0, 0, 0]], ['roccia', roccia, pieno]].filter((x) => !process.env.SOLO || x[0] === process.env.SOLO);

if (!process.env.SENZA_MISURE) {
  const piccola = await apri({ width: 480, height: 300 }, 1);
  for (const [nome, l, bers] of luoghi) {
    await monta(piccola, l, bers, 300, { tettoAtomi: 60000, moto: false }); await pronta(piccola);
    // 1. il colore medio contro la finestra di sopra
    const righe = [];
    for (const D of [300, 30, 10]) { await a(piccola, D); await calma(piccola); const m = media(await fotogramma(piccola)), p = await pesi(piccola);
      righe.push(`${D} nm ΔE ${deltaE(m, l.coloreSopra).toFixed(2)} (${m.map(Math.round)}; campo ${p.campo.toFixed(2)}, λ ${p.lambda.toFixed(2)})`); }
    console.log(nome, `colore di sopra ${l.coloreSopra.map(Math.round)}:`, righe.join(' · '));
    // 2. la discesa a scatti di rotella, da 100 nm a 100 pm
    const da = +(process.env.DA_NM || 100); await a(piccola, da); await calma(piccola);
    let F0 = await fotogramma(piccola), m0 = media(F0), d0 = da, n = 0; const peggio = { media: [0, 0], giro: [0, 0], deltaE: [0, 0] }, salti = [];
    while (d0 > 0.1) {
      const d1 = await piccola.evaluate(() => { const v = window.__camera.vistaAtomi; v.rotella(-100); return v.camera.dist; }); await calma(piccola);
      const F1 = await fotogramma(piccola), m1 = media(F1), dm = deltaE(m1, m0), g = confronta(labSfocato({ W: 240, H: 150, rgba: F0 }), labSfocato({ W: 240, H: 150, rgba: F1 }), d0 / d1);
      if (dm > peggio.media[0]) peggio.media = [dm, d1]; if (g.cambiata > peggio.giro[0]) peggio.giro = [g.cambiata, d1]; if (g.deltaE > peggio.deltaE[0]) peggio.deltaE = [g.deltaE, d1];
      if (g.cambiata > SOGLIE.salto) salti.push(`${(d1 * 1000).toFixed(0)} pm (${(100 * g.cambiata).toFixed(0)} %)`);
      if (process.env.DETTAGLIO) await piccola.screenshot({ path: join(USCITA, `passo_${nome}_${Math.round(d1 * 1000)}pm.png`) });
      if (process.env.DETTAGLIO) console.log(nome, d1.toFixed(4), 'nm', JSON.stringify(await pesi(piccola)), dm.toFixed(2), JSON.stringify(g));
      F0 = F1; m0 = m1; d0 = d1; n++;
    }
    const pm = (d) => (d < 1 ? `${(d * 1000).toFixed(0)} pm` : `${d.toFixed(1)} nm`);
    console.log(nome, `discesa da ${da} nm a ${pm(d0)} in ${n} scatti: salto del colore medio al più ΔE ${peggio.media[0].toFixed(2)} (a ${pm(peggio.media[1])});`,
      `giro: al più ${(100 * peggio.giro[0]).toFixed(1)} % dello schermo cambiato (a ${pm(peggio.giro[1])}, soglia ${100 * SOGLIE.salto} %), ΔE medio per pixel al più ${peggio.deltaE[0].toFixed(1)} (a ${pm(peggio.deltaE[1])});`,
      salti.length ? `SALTI: ${salti.join(', ')}` : 'nessun salto');
  }
  await piccola.close();
}

if (!process.env.SENZA_FOTO) {
  const grande = await apri({ width: 1280, height: 800 }, 2);
  const foto = async (nome, l, b, D, pitch, yaw) => {
    await monta(grande, l, b, D); await grande.evaluate(([p, y]) => { const v = window.__camera.vistaAtomi; v.camera.pitch = p; v.camera.yaw = y; v.cambia(); }, [pitch, yaw]);
    await calma(grande); await grande.screenshot({ path: join(USCITA, nome), timeout: 600000 }); console.log('foto', nome, JSON.stringify(await pesi(grande)));
  };
  for (const [nome, l, bers] of luoghi) {
    if (nome === 'roccia') { await foto('ematite_frange_20nm.png', l, bers, 20, 0.25, 0.3); await foto('ematite_atomi_2nm_legami.png', l, bers, 2, 0.25, 0.3); }
    if (nome === 'mare') { await foto('mare_atomi_2nm_legami.png', l, bers, 2, 0.25, 0.3);
      // la densità elettronica a 200 pm: con la rotella da 1 nm (l'aggancio all'atomo più vicino, come nell'app)
      await monta(grande, l, bers, 1); await calma(grande);
      await grande.evaluate(() => { const v = window.__camera.vistaAtomi; let g = 0; while (v.camera.dist > 0.2 && g++ < 100) v.rotella(-100); v.cambia(); });
      await calma(grande); await grande.screenshot({ path: join(USCITA, 'mare_densita_200pm.png'), timeout: 600000 }); console.log('foto mare_densita_200pm.png', JSON.stringify(await pesi(grande))); }
  }
}
await browser.close(); server.close();

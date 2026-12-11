// vista_fluorescenza.mjs — il muscolo al microscopio confocale (src/vita/microscopio.js, fluorescenza): sezione trasversale
// marcata con DAPI, falloidina e anti-TOM20, in falsi colori convenzionali (blu, rosso, verde).
// Uso: node strumenti/vista_fluorescenza.mjs [uscita.png]
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import { campo, OBIETTIVI, MARCATURE } from '../src/vita/microscopio.js';
const uscita = process.argv[2] ?? 'research_notes/Vita/immagini/14_confocale_muscolo.png', ind = 'cosmo 1/prova istologia';
const P = I.progettoMuscolo({ domanda: (0.35 / 22.414 / 60) * 1060, pO2c: (27 / 760) * 1.01325, T: 310.15 }), mus = { indirizzo: ind, progetto: P, a: 3e-3, b: 3e-3, pigmento: true, fluorescenza: MARCATURE };
console.time('63×'); const A = campo({ ...mus, centro: [0, 0], larghezza: 900, altezza: 900, pixel: 0.13e-6, obiettivo: OBIETTIVI['63× olio'] }); console.timeEnd('63×');
const b64 = (x) => Buffer.from(x.rgba.buffer).toString('base64'), it = (x, d) => x.toFixed(d).replace('.', ',');
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#000;color:#dde3ea;font:15px Inter,system-ui,sans-serif}h1{font-size:22px;margin:16px 20px 4px}p{margin:2px 20px 10px;color:#9aa6b2;max-width:900px}canvas{display:block;margin:0 20px 20px}</style>
<h1>Il muscolo al microscopio confocale (prototipo 22g)</h1>
<p>Sezione trasversale marcata: <b style="color:#5a7cff">DAPI</b> sul DNA dei nuclei, <b style="color:#ff3b2e">falloidina</b> sull'actina delle miofibrille, <b style="color:#3cff4c">anti-TOM20</b> sui mitocondri (giallo dove si sovrappongono: i mitocondri sotto il sarcolemma). Obiettivo 63×/1,40 a olio, sezione ottica di ${it(A.sezioneOttica, 2)} µm, risoluzione ${it(A.risoluzione * 1e6, 2)} µm, fotoni contati (rumore di Poisson). Falsi colori convenzionali; materia del modello: fibre di ${it(P.dFibra * 1e6, 0)} µm, mitocondri al ${it(P.VvMito * 100, 1)}%.</p>
<canvas id="a" width="${A.larghezza}" height="${A.altezza}"></canvas>
<script>const c=document.getElementById('a'),g=c.getContext('2d'),b=Uint8ClampedArray.from(atob('${b64(A)}'),ch=>ch.charCodeAt(0));g.putImageData(new ImageData(b,${A.larghezza},${A.altezza}),0,0);
g.fillStyle='#fff';g.fillRect(20,${A.altezza}-30,${10 / 0.13},6);g.font='bold 18px Inter,sans-serif';g.fillText('10 µm',20,${A.altezza}-40)</script>`;
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 940, height: 700 }, deviceScaleFactor: 1 });
await pg.setContent(html); await pg.screenshot({ path: uscita, fullPage: true }); await br.close(); console.log(uscita);

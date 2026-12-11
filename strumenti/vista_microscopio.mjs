// vista_microscopio.mjs — due campi al microscopio ottico (src/vita/microscopio.js): 20× e 100× a immersione.
// Uso: node strumenti/vista_microscopio.mjs [uscita.png]
import { createRequire } from 'node:module';
import * as I from '../src/vita/istologia.js';
import { campo, OBIETTIVI } from '../src/vita/microscopio.js';
const uscita = process.argv[2] ?? 'research_notes/Vita/immagini/7_microscopio_muscolo.png', ind = 'cosmo 1/prova istologia';
const P = I.progettoMuscolo({ domanda: (0.35 / 22.414 / 60) * 1060, pO2c: (27 / 760) * 1.01325, T: 310.15 }), mus = { indirizzo: ind, progetto: P, a: 3e-3, b: 3e-3, pigmento: true };
console.time('20×'); const A = campo({ ...mus, larghezza: 1000, altezza: 700, pixel: 0.45e-6, obiettivo: OBIETTIVI['20×'] }); console.timeEnd('20×');
const S = I.sezioneMuscolo({ indirizzo: ind, progetto: P, a: 3e-3, b: 3e-3, finestra: [-6e-5, -6e-5, 6e-5, 6e-5] }), c = S.capillari.reduce((m, k) => (Math.hypot(...k.p) < Math.hypot(...m.p) ? k : m));
console.time('100×'); const B = campo({ ...mus, centro: c.p, larghezza: 700, altezza: 700, pixel: 0.07e-6, obiettivo: OBIETTIVI['100× olio'] }); console.timeEnd('100×');
const b64 = (x) => Buffer.from(x.rgba.buffer).toString('base64'), it = (x, d) => x.toFixed(d).replace('.', ',');
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#11151c;color:#dde3ea;font:15px Inter,system-ui,sans-serif}h1{font-size:24px;margin:18px 24px 4px}p{margin:2px 24px 10px;color:#9aa6b2;max-width:1560px}
.r{display:flex;gap:16px;padding:0 24px 20px;align-items:flex-start}figcaption{color:#9aa6b2;font-size:13px;margin-top:6px;max-width:760px}canvas{border-radius:4px;display:block}</style>
<h1>Il muscolo al microscopio ottico (prototipo 22g, primo passo)</h1>
<p>Fetta di 5 µm colorata con ematossilina ed eosina, in campo chiaro. La luce di una lampada alogena attraversa la fetta e i coloranti la assorbono lunghezza d'onda per lunghezza d'onda (Beer–Lambert sugli spettri di eosina ed ematossilina); il colore viene dalle funzioni colorimetriche CIE; l'obiettivo sfuoca secondo la sua apertura; la camera aggiunge rumore e vignettatura. È la stessa materia dello schema di prima: ${(P.densitaCapillari * 1e-6).toFixed(0)} capillari/mm² (Krogh), fibre di ${it(P.dFibra * 1e6, 0)} µm, mitocondri al ${it(P.VvMito * 100, 1)}%.</p>
<div class="r"><figure><canvas id="a" width="${A.larghezza}" height="${A.altezza}" style="width:${A.larghezza * 0.78}px"></canvas><figcaption>Obiettivo 20×/0,40 (risoluzione ${it(A.risoluzione * 1e6, 2)} µm), campo di ${it(A.larghezza * 0.45, 0)} × ${it(A.altezza * 0.45, 0)} µm. Fibre in sezione trasversale, fascicoli separati dal perimisio, nuclei periferici, capillari agli angoli fra le fibre (molti col lume collassato, come dopo la fissazione), alcuni con un globulo rosso; la trama fine dentro le fibre sono le miofibrille.</figcaption></figure>
<figure><canvas id="b" width="${B.larghezza}" height="${B.altezza}" style="width:${B.larghezza * 0.78}px"></canvas><figcaption>Obiettivo 100×/1,30 a immersione (risoluzione ${it(B.risoluzione * 1e6, 2)} µm), campo di ${it(B.larghezza * 0.07, 0)} µm attorno a un capillare. Si risolve la punteggiatura delle miofibrille (campi di Cohnheim); i mitocondri, appena sopra il limite di risoluzione, sono granuli più scuri fra di esse e sotto il sarcolemma, più fitti verso il capillare.</figcaption></figure></div>
<script>for(const[id,d,w,h,pxm,bar]of[['a','${b64(A)}',${A.larghezza},${A.altezza},0.45,100],['b','${b64(B)}',${B.larghezza},${B.altezza},0.07,5]]){const c=document.getElementById(id),g=c.getContext('2d'),b=Uint8ClampedArray.from(atob(d),ch=>ch.charCodeAt(0));g.putImageData(new ImageData(b,w,h),0,0);
const L=bar/pxm;g.fillStyle='#111';g.fillRect(24,h-30,L,7);g.font='bold 22px Inter,sans-serif';g.fillText(bar+' µm',24,h-40)}</script>`;
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1430, height: 700 }, deviceScaleFactor: 2 });
await pg.setContent(html); await pg.screenshot({ path: uscita, fullPage: true }); await br.close(); console.log(uscita);

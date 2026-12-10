// canyon.mjs — dossier 18 §2: scenario tipo Grand Canyon. Ingressi (non leggi):
//  · pila orizzontale (dal basso; spessori, Beus e Morales 2003 [a memoria]): scisto (Vishnu), arenaria (Tapeats) 60,
//    argillite (Bright Angel) 100, calcare sottile (Muav) 100, calcare massiccio (Redwall) 150, Supai 300 come 4 × (arenaria
//    rossa 45 + siltite rossa 30), siltite rossa (Hermit) 90, arenaria eolica (Coconino) 100, marna (Toroweap) 75, calcare
//    massiccio (Kaibab) 90; la superficie iniziale 5 m sotto il tetto del Kaibab;
//  · sollevamento uniforme rispetto al livello di base 0,3 mm/anno per 5 Ma (incisione del Grand Canyon ≈ 1,5 km in 5–6 Ma
//    [a memoria]); il livello di base è il bordo est (unico sbocco);
//  · un fiume entra da ovest con il bacino a monte del Colorado, 3,6·10⁵ km² [a memoria] (apporto di area);
//  · arretramento delle pareti 0,5 mm/anno (scarpate dell'altopiano del Colorado, ordine 0,1–1 mm/anno [a memoria, DEBOLE]);
//  · deposito di Yuan spento (G = 0, CANYON_G per accenderlo): il Colorado porta via il sedimento; prima prova, dichiarato;
//  · K di base 2·10⁻⁷ (m^0/anno con m = 0,5; CANYON_K): con 2·10⁻⁶ i torrenti laterali rispondevano in ≈ 1 Ma e l altopiano
//    si consumava tutto a regime (§2.1); con 2·10⁻⁷ rispondono in ≈ 13 Ma e solo il Colorado (A enorme) tiene il passo;, moltiplicato per (10 MPa/σ_T)² di ogni roccia (litologie.js) [DEBOLE].
// Uso: node strumenti/canyon.mjs [anni=5e6] [ogni=50]   (CANYON_N=nx, CANYON_DX=m, CANYON_OUT=prefisso)
import { writeFileSync } from 'node:fs';
import { passoPaesaggio } from '../src/dinamica/paesaggio.js';
import { ROERING } from '../src/dinamica/versanti.js';
import { strati as pilaStrati } from '../src/dinamica/litologie.js';
import { stratoDi } from '../src/dinamica/paesaggio.js';
const anni = Number(process.argv[2] || 5e6), ogni = Number(process.argv[3] || 50), dx = Number(process.env.CANYON_DX || 100), nx = Number(process.env.CANYON_N || 160), ny = nx, N = nx * ny, out = process.env.CANYON_OUT || 'canyon';
const supai = []; for (let q = 0; q < 4; q++) supai.push(['arenariaRossa', 45], ['siltiteRossa', 30]);
const TOSC = process.env.PAES === 'toscana';
// PAES=toscana (dossier 18 §4): argille plioceniche 500 m (le crete) su calcare 150 m e flysch; sollevamento 0,3 mm/anno per
// 2 Ma [a memoria]; clima mediterraneo (produzione di suolo × 1); sbocco: tutto il bordo ovest (il mare); niente fiume da fuori.
// canyon: clima arido, produzione × 0,2 [DEBOLE].
const pila = TOSC ? [['flysch', 1500], ['calcareMassiccio', 150], ['argilla', 500]] : [['scisto', 3000], ['arenariaRossa', 60], ['argillite', 100], ['calcareSottile', 100], ['calcareMassiccio', 150], ...supai, ['siltiteRossa', 90], ['arenariaEolica', 100], ['marna', 75], ['calcareMassiccio', 90]];
const tot = pila.reduce((a, [, s]) => a + s, 0), ST = pilaStrati(pila, { scarto: tot - 5, immersione: 0 });
const h = new Float64Array(N), U = new Float64Array(N), usc = new Uint8Array(N), app = new Float64Array(N), dG = new Float64Array(N);
let s = 91; const caso = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (TOSC ? i === 0 : i === nx - 1) { usc[k] = 1; h[k] = -1; } else { h[k] = 5; U[k] = 3e-4; } }
for (let q = 0; q < 24; q++) { const L = 6000 * Math.pow(300 / 6000, q / 23), th = 2 * Math.PI * caso(), ph = 2 * Math.PI * caso(), a = (2 * L) / 6000 / 4; for (let j = 0; j < ny; j++) for (let i = 0; i < nx - 1; i++) h[j * nx + i] += a * Math.sin((2 * Math.PI * (Math.cos(th) * i + Math.sin(th) * j) * dx) / L + ph); }
if (!TOSC) app[Math.round(ny / 2) * nx + 1] = 3.6e11;
const SU = { s: new Float64Array(N).fill(0.3), dep: new Float64Array(N), clima: TOSC ? 1 : 0.2 };
const VERS = { ...ROERING, implicito: true, diagonali: true }, dt = 2e4, T0 = Date.now();
const salva = (t) => { writeFileSync(new URL(`misure/${out}_${t}.json`, import.meta.url), JSON.stringify({ nx, ny, dx, t, strati: ST, U: 3e-4, arido: !TOSC, s: Array.from(SU.s, (v) => +v.toFixed(3)), dep: Array.from(SU.dep, (v) => +v.toFixed(2)), u: Array.from({ length: N }, (_, k) => (h[k] < 0 ? -1 : stratoDi(h, k, nx, dx, ST))), b: Array.from(h, (v) => +v.toFixed(2)), d: Array.from(dG, (v) => +v.toFixed(2)) })); };
for (let t = 0, p = 1; t < anni; t += dt, p++) {
  passoPaesaggio(h, nx, ny, dx, dt, { K: Number(process.env.CANYON_K || 2e-7), m: 0.5, U, versanti: VERS, Ac: 5e4, G: Number(process.env.CANYON_G || 0), strati: ST, ghiaione: { d: dG, e: 5e-4 }, uscite: usc, apporto: app, suolo: SU });
  if (p % 10 === 0) { let zm = -1e9, zn = 1e9; for (let k = 0; k < N; k++) if (!usc[k]) { zm = Math.max(zm, h[k]); zn = Math.min(zn, h[k]); } console.error(`t ${(t + dt) / 1e6} Ma (${((Date.now() - T0) / 1000).toFixed(0)} s): quote ${zn.toFixed(0)}–${zm.toFixed(0)} m`); }
  if (p % ogni === 0) salva(t + dt);
}
salva(anni); console.error('fatto');

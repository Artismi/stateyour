// altopiano.mjs — dossier 17 §1.5: un vecchio piano (penepiano) sollevato a blocco, a strati duri e teneri, con fiumi che
// incidono e depositano, poi (facoltativo) una glaciazione. Scrive strumenti/misure/<VALLE_OUT o altopiano.json>.
// Uso: node strumenti/altopiano.mjs [anniFiumi=1e6] [anniGhiaccio=0]
// SCENARIO (ingressi, non leggi):
//  · 6,4 km di lato, VALLE_N celle per lato (128 → 50 m, 256 → 25 m); bordo = livello di base (il mare);
//  · superficie iniziale: piano a 5 m con rugosità rossa di ~2 m (sotto);
//  · sollevamento a blocco 1,5 mm/anno dentro un'ellisse, che sfuma a 0 verso il bordo in 1,2 km;
//  · strati, immersione 2° verso +x, ripetuti: calcare duro 100 m (K × 0,2, Sc = 2,75 ≈ 70°: pareti; Selby 1980 dà
//    pendii di equilibrio 35–90° secondo la resistenza dell'ammasso [a memoria]) e marna 60 m (K × 3, Sc = 0,6 ≈ 31°);
//    il contrasto di K di un fattore 15 sta dentro i 3 ordini di grandezza di Stock e Montgomery 1999 [a memoria];
//  · K = 1e-5, m = 0,5, testata di canale Ac = 5·10⁴ m², deposito G = 1 (Yuan e altri 2019 [a memoria]);
//  · versanti di Roering 1999, passo implicito, frane isotrope; pareti che arretrano 1 mm/anno e ghiaioni a 32° (pareti.js).
import { writeFileSync } from 'node:fs';
import { passoPaesaggio } from '../src/dinamica/paesaggio.js';
import { glaciazione } from '../src/dinamica/glaciazione.js';
import { ROERING } from '../src/dinamica/versanti.js';
import { sollevamentoAltopiano, STRATI_ALTOPIANO, stratiDolomiti } from './scenari.mjs';

const aF = Number(process.argv[2] || 1e6), aG = Number(process.argv[3] || 0), out = process.env.VALLE_OUT || 'altopiano.json';
const T0 = Date.now(), n = Number(process.env.VALLE_N || 128), dx = 6400 / n, h = new Float64Array(n * n), U = sollevamentoAltopiano(n, dx);
let s = 77; const caso = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const k = j * n + i, bordo = i === 0 || j === 0 || i === n - 1 || j === n - 1;
  h[k] = bordo ? -1 : 5;
}
// rugosità iniziale rossa (non bianca): somma di 24 onde piane con ampiezza ∝ lunghezza d'onda, da 3 km a 200 m, 2 m in
// tutto. Il rumore bianco per cella faceva nascere ogni forma alla scala della cella (punte ripetitive, dossier 17 §1.5)
for (let q = 0; q < 24; q++) {
  const L = 3000 * Math.pow(200 / 3000, q / 23), th = 2 * Math.PI * caso(), ph = 2 * Math.PI * caso(), a = (2 * L) / 3000 / 4;
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) h[j * n + i] += a * Math.sin((2 * Math.PI * (Math.cos(th) * i + Math.sin(th) * j) * dx) / L + ph);
}
const strati = process.env.ALT_SCEN === 'dolomiti' ? stratiDolomiti(3500, 3200, 900, 600) : STRATI_ALTOPIANO; // ALT_SCEN=dolomiti: piattaforma di §14
const VERS = { ...ROERING, implicito: true, diagonali: true }, dt = 2e4, dG = new Float64Array(n * n); // dG: ghiaione (pareti.js)
for (let t = 0; t < aF; t += dt) passoPaesaggio(h, n, n, dx, dt, { K: Number(process.env.VALLE_K || 1e-5), m: 0.5, U, versanti: VERS, Ac: 5e4, G: 1, strati, ghiaione: { d: dG, ...(process.env.ALT_E ? { e: Number(process.env.ALT_E) } : {}) } }); // ALT_E: arretramento delle pareti (m/anno), §14.2
let zmax = -1e9; for (const v of h) zmax = Math.max(zmax, v);
console.error(`fiumi (${((Date.now() - T0) / 1000).toFixed(0)} s): quota massima ${zmax.toFixed(0)} m`);
const b = Float64Array.from(h, (v) => Math.max(v, 0)), H = new Float64Array(n * n), d = Float64Array.from(dG);
const ELA = 0.6 * zmax;
if (aG > 0) glaciazione({ b, H, d }, n, n, dx, { ELA, anni: aG, ciclo: Number(process.env.VALLE_CICLO || 1000), anniGhiaccio: Number(process.env.VALLE_AG || 1000), dt: 1, log: (m) => console.error(m) });
writeFileSync(new URL('misure/' + out, import.meta.url), JSON.stringify({ n, dx, ELA: aG > 0 ? ELA : 1e9, strati: { ...strati, facies: undefined }, scen: process.env.ALT_SCEN || '', b: Array.from(b, (v) => +v.toFixed(2)), H: Array.from(H, (v) => +v.toFixed(2)), d: Array.from(d, (v) => +v.toFixed(3)) }));
console.error('scritto strumenti/misure/' + out);

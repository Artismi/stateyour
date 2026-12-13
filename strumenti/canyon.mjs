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
import { glaciazione } from '../src/dinamica/glaciazione.js';
import { stratiDolomiti } from './scenari.mjs';
const anni = Number(process.argv[2] || 5e6), ogni = Number(process.argv[3] || 50), dx = Number(process.env.CANYON_DX || 100), nx = Number(process.env.CANYON_N || 160), ny = nx, N = nx * ny, out = process.env.CANYON_OUT || 'canyon';
const supai = []; for (let q = 0; q < 4; q++) supai.push(['arenariaRossa', 45], ['siltiteRossa', 30]);
const PAES = process.env.PAES || 'canyon', TOSC = PAES === 'toscana', DOL = PAES === 'dolomiti', CER = PAES === 'cervino';
// PAES=dolomiti (dossier 18 §5): argillite (Werfen) 300, dolomia a banchi 1000, marna (Raibl) 300; fuori dall'impronta della
// piattaforma (ellisse irregolare 2500 × 1700 m al centro) la dolomia è argillite di bacino (Wengen, San Cassiano: argilliti
// e vulcanoclastiti scure [a memoria]) alla stessa quota (eteropia, Bosellini
// 1984 [a memoria]); sollevamento 1 mm/anno per 1 Ma; arretramento delle pareti 0,1 mm/anno (§14.1, DEBOLE); clima × 1.
// PAES=cervino (dossier 18 §6): scisto 3000 sotto gneiss 2000 (falda della Dent Blanche [a memoria]); sollevamento 1 mm/anno
// per 1 Ma di fiumi, poi glaciazione (glaciazione.js) con ELA al 55 % della quota massima per GLAC anni (default 1e5).
// PAES=toscana (dossier 18 §4): argille plioceniche 500 m (le crete) su calcare 150 m e flysch; sollevamento 0,3 mm/anno per
// 2 Ma [a memoria]; clima mediterraneo (produzione di suolo × 1); sbocco: tutto il bordo ovest (il mare); niente fiume da fuori.
// canyon: clima arido, produzione × 0,2 [DEBOLE].
// DP=spessore (dossier 21): sopra la piattaforma una cengia di Raibl (RAIBL m, default 80) e la Dolomia Principale (DP m),
// regionale (non eteropica), come sul Sella [a memoria, DEBOLI]; la Dolomia Cassiana sotto ha 1000 − DP m.
const DP = DOL && process.env.DP ? Number(process.env.DP) : 0, RAIBL = Number(process.env.RAIBL || 80);
const pila = DOL ? (DP ? [['argillite', 300], ['dolomia', 1000 - DP], ['marna', RAIBL], ['dolomia', DP], ['argillite', 0]] : [['argillite', 300], ['dolomia', 1000], ['marna', 300], ['argillite', 0]]) : CER ? [['scisto', 3000], ['gneiss', 2000]] : TOSC ? [['flysch', 1500], ['calcareMassiccio', 150], ['argilla', 500]] : [['scisto', 3000], ['arenariaRossa', 60], ['argillite', 100], ['calcareSottile', 100], ['calcareMassiccio', 150], ...supai, ['siltiteRossa', 90], ['arenariaEolica', 100], ['marna', 75], ['calcareMassiccio', 90]];
const tot = pila.reduce((a, [, s]) => a + s, 0), lato = nx * dx; let fac = DOL ? stratiDolomiti(lato / 2, lato / 2, Number(process.env.PIATT_A || 2500), Number(process.env.PIATT_B || 1700)).facies : undefined;
const fac0 = fac; if (DP) fac = (u, x, y) => { if (u === 1) { const r = fac0(1, x, y); return r === 3 ? 4 : 1; } if (u === 2 || u === 3) return fac0(1, x, y) === 3 ? 4 : u; return u; }; // fuori dalla piattaforma argillite di bacino; Raibl e Dolomia Principale solo sopra di essa (fuori erose prima del sollevamento [a memoria, DEBOLE])
const ST = pilaStrati(pila, { scarto: (DOL ? 1280 : CER ? 4800 : tot - 5) + Number(process.env.BASE || 0), immersione: 0, ...(fac ? { facies: fac } : {}) });
if (process.env.SC_TENERE) for (let i = 0; i < ST.Sc.length; i++) if (ST.tipo && ST.tipo[i] !== 'blocchi') ST.Sc[i] = Number(process.env.SC_TENERE); // dossier 23: Sc delle rocce tenere (tan φ residuo, DEBOLE)
// BASE (m): livello di base del bordo (valle alpina interna, non il mare; dossier 20 §4): il bordo è uscita fissa a quella quota
const h = new Float64Array(N), U = new Float64Array(N), usc = new Uint8Array(N), app = new Float64Array(N), dG = new Float64Array(N);
let s = 91; const caso = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; const bordo = i === 0 || j === 0 || i === nx - 1 || j === ny - 1; if (DOL || CER ? bordo : TOSC ? i === 0 : i === nx - 1) { usc[k] = 1; h[k] = process.env.BASE ? Number(process.env.BASE) : -1; } else { h[k] = Number(process.env.BASE || 0) + 5; U[k] = Number(process.env.CANYON_U || (DOL || CER ? 1e-3 : 3e-4)); } }
for (let q = 0; q < 24; q++) { const L = 6000 * Math.pow(300 / 6000, q / 23), th = 2 * Math.PI * caso(), ph = 2 * Math.PI * caso(), a = (2 * L) / 6000 / 4; for (let j = 0; j < ny; j++) for (let i = 0; i < nx - 1; i++) h[j * nx + i] += a * Math.sin((2 * Math.PI * (Math.cos(th) * i + Math.sin(th) * j) * dx) / L + ph); }
if (!TOSC && !DOL && !CER) app[Math.round(ny / 2) * nx + 1] = 3.6e11;
const SU = { s: new Float64Array(N).fill(0.3), dep: new Float64Array(N), clima: TOSC || DOL || CER ? 1 : 0.2 };
// DV: moltiplicatore della diffusività dei versanti (soliflusso, dossier 23)
const VERS = { ...ROERING, K: ROERING.K * Number(process.env.DV || 1), implicito: true, diagonali: true }, dt = 2e4, T0 = Date.now();
const Hg = new Float64Array(N); let ELAg = 1e9;
const salva = (t) => { writeFileSync(new URL(`misure/${out}_${t}.json`, import.meta.url), JSON.stringify({ nx, ny, dx, t, strati: { ...ST, facies: undefined }, faciesUsata: !!fac, ELA: ELAg, U: Number(process.env.CANYON_U || (DOL || CER ? 1e-3 : 3e-4)), H: Array.from(Hg, (v) => +v.toFixed(1)), arido: PAES === 'canyon', s: Array.from(SU.s, (v) => +v.toFixed(3)), dep: Array.from(SU.dep, (v) => +v.toFixed(2)), u: Array.from({ length: N }, (_, k) => (h[k] < 0 ? -1 : stratoDi(h, k, nx, dx, ST))), b: Array.from(h, (v) => +v.toFixed(2)), d: Array.from(dG, (v) => +v.toFixed(2)) })); };
function faseGlaciale(tt) {
  const f = Number(process.env.GLAC_F || 4), nc = Math.floor(nx / f), mc = Math.floor(ny / f), Nc = nc * mc, T1 = Date.now();
  const bc = new Float64Array(Nc), dc = new Float64Array(Nc), Hc = new Float64Array(Nc);
  for (let J = 0; J < mc; J++) for (let I = 0; I < nc; I++) { let sb = 0, sd = 0; for (let b = 0; b < f; b++) for (let a = 0; a < f; a++) { const k = (J * f + b) * nx + I * f + a; sb += h[k]; sd += dG[k]; } bc[J * nc + I] = sb / (f * f); dc[J * nc + I] = sd / (f * f); }
  const b0 = Float64Array.from(bc), d0 = Float64Array.from(dc); let zn = 1e9, zm = -1e9; for (const v of bc) { zn = Math.min(zn, v); zm = Math.max(zm, v); }
  const ELA = zn + Number(process.env.GLAC_ELA || 0.5) * (zm - zn); ELAg = ELA;
  console.error(`  fase glaciale a ${(tt / 1e6).toFixed(2)} Ma: inizio, ELA ${ELA.toFixed(0)}`);
  glaciazione({ b: bc, H: Hc, d: dc }, nc, mc, dx * f, { ELA, anni: Number(process.env.GLAC_FASE || 2e4), ciclo: 1000, anniGhiaccio: Number(process.env.GLAC_AG || 200), dt: 1, pozzo: true, smax: 1, maxPassi: 50, uMax: Number(process.env.GLAC_UMAX || 200), log: process.env.GLAC_LOG ? (m) => console.error('   ' + ((Date.now() - T1) / 1000).toFixed(1) + ' s ' + m) : null });
  console.error(`  ghiaccio fatto (${((Date.now() - T1) / 1000).toFixed(0)} s)`);
  let ghi = 0, scavo = 0; for (let k = 0; k < Nc; k++) { if (Hc[k] > 1) ghi++; scavo = Math.min(scavo, bc[k] - b0[k]); }
  const at = (A, x, y) => { const i0 = Math.max(0, Math.min(nc - 2, Math.floor(x))), j0 = Math.max(0, Math.min(mc - 2, Math.floor(y))), fx = Math.max(0, Math.min(1, x - i0)), fy = Math.max(0, Math.min(1, y - j0)); return (A(j0 * nc + i0) * (1 - fx) + A(j0 * nc + i0 + 1) * fx) * (1 - fy) + (A((j0 + 1) * nc + i0) * (1 - fx) + A((j0 + 1) * nc + i0 + 1) * fx) * fy; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (usc[k]) continue; const x = (i + 0.5) / f - 0.5, y = (j + 0.5) / f - 0.5;
    const db = at((q) => bc[q] - b0[q], x, y), dd = at((q) => dc[q] - d0[q], x, y); h[k] += db; if (dd > 0) { h[k] += dd; dG[k] += dd; } }
  console.error(`  fase glaciale a ${(tt / 1e6).toFixed(2)} Ma: ELA ${ELA.toFixed(0)} m, ${(100 * ghi / Nc).toFixed(0)} % sotto il ghiaccio, scavo massimo ${(-scavo).toFixed(0)} m (${((Date.now() - T1) / 1000).toFixed(0)} s)`);
}
for (let t = 0, p = 1; t < anni; t += dt, p++) {
  passoPaesaggio(h, nx, ny, dx, dt, { K: Number(process.env.CANYON_K || (DOL || CER ? 5e-6 : 2e-7)), m: 0.5, U, versanti: VERS, Ac: Number(process.env.AC ?? 5e4), G: Number(process.env.CANYON_G || 0), strati: ST, ghiaione: { d: dG, e: DOL ? 1e-4 : 5e-4 }, uscite: usc, ...(process.env.BASE ? { fissi: usc } : {}), apporto: app, suolo: SU, dinf: process.env.DINF === '1', scVar: process.env.SCVAR ? { sigma: Number(process.env.SCVAR), scala: 500, seme: 3 } : null, kw: Number(process.env.KW || 0), frane: process.env.FRANE === '1', snellezza: Number(process.env.SNELL || 0), durezza: process.env.DUREZZA ? { tb: 10, sigma: Number(process.env.DUREZZA), sigmaLat: 0.3, scala: 1000 } : null, giunti: process.env.GIUNTI ? { passo: Number(process.env.GIUNTI), fattore: Number(process.env.GIUNTI_F || 3) } : null });
  // CICLI GLACIALI (dossier 23): negli ultimi CICLI_GLAC anni, ogni 100 ka una fase glaciale di GLAC_FASE anni (default 2e4)
  // con glaciazione.js (ghiaccio SIA, scivolamento, erosione K_G·u_s^l, pareti, detriti) su una griglia GLAC_F volte più grossa;
  // la variazione del letto torna sulla griglia fine (bilineare). ELA = minimo + GLAC_ELA·(massimo − minimo) (default 0,5).
  if (process.env.CICLI_GLAC && t + dt > anni - Number(process.env.CICLI_GLAC) && Math.round((t + dt) / dt) % Math.round(1e5 / dt) === 0) faseGlaciale(t + dt);
  if (p % 10 === 0) { let zm = -1e9, zn = 1e9; for (let k = 0; k < N; k++) if (!usc[k]) { zm = Math.max(zm, h[k]); zn = Math.min(zn, h[k]); } console.error(`t ${(t + dt) / 1e6} Ma (${((Date.now() - T0) / 1000).toFixed(0)} s): quote ${zn.toFixed(0)}–${zm.toFixed(0)} m`); }
  if (p % ogni === 0) salva(t + dt);
}
salva(anni);
if (CER || (DOL && process.env.GLAC)) { // fase glaciale (Dolomiti: solo con GLAC, dossier 20): il letto è la quota (il mare ai bordi a 0), il ghiaione resta come detrito
  const b = Float64Array.from(h, (v) => Math.max(v, 0)); let zm = 0; for (const v of b) zm = Math.max(zm, v);
  ELAg = Number(process.env.GLAC_ELA || 0.55) * zm;
  glaciazione({ b, H: Hg, d: dG }, nx, ny, dx, { ELA: ELAg, anni: Number(process.env.GLAC || 1e5), ciclo: 1e4, anniGhiaccio: Number(process.env.GLAC_AG || 1000), dt: 1, pozzo: true, log: (m) => console.error(m) });
  for (let k = 0; k < N; k++) if (h[k] >= 0) h[k] = b[k]; salva(anni + Number(process.env.GLAC || 1e5));
}
console.error('fatto');

// istologia.js — LE CELLULE SPECIALIZZATE DEI TESSUTI (prototipi 22a e 22b). Dossier: research_notes/Vita/22_cellule_specializzate.md.
//
// Ogni struttura entra con il suo BISOGNO FISICO (dossier 21): qui la diffusione dell'O₂ decide quanti capillari e quanti
// mitocondri ha un muscolo, e i capillari limitano quanto può essere grossa una fibra. Niente è disegnato: la vista
// (strumenti/vista_istologia.mjs) è funzione pura di questi conti.
//
// TRE LIVELLI (regola 2: il figlio è il padre più una correzione a media nulla; sopra il pixel discreto, sotto continuo):
//  1. PROGETTO del tessuto, forma chiusa (regime A): domanda di O₂ di picco → raggio di Krogh → densità dei capillari,
//     volume dei mitocondri (simmorfosi), area per fibra (≤ 2 aree di Krogh: in un mosaico piano i vertici sono il doppio
//     delle facce, e i capillari stanno ai vertici).
//  2. SEZIONE: mosaico di Voronoi rilassato (Lloyd) da una griglia con scarto, per indirizzo; la stessa fibra, chiesta da
//     qualunque finestra, è identica bit per bit (si calcola con un margine che copre la dipendenza dei giri di Lloyd).
//     Capillari ai vertici del mosaico, ognuno presente con probabilità p = densità di Krogh / densità dei vertici.
//     Fascicoli: un secondo mosaico più largo; il perimisio è il confine fra fibre di fascicoli diversi.
//  3. FIBRA: miofibrille su reticolo triangolare, linee Z ogni sarcomero, mitocondri fra le miofibrille vicino alle linee Z
//     e sotto il sarcolemma vicino ai capillari, nuclei alla periferia uno per dominio mionucleare. Frazioni di volume dal
//     progetto (attese esatte; le realizzate sono contate e restituite).
// Nessun Math.random. Le posizioni usano solo + − × ÷ e √ (esatte in IEEE: stessi bit ovunque); i logaritmi logEsatto.
import { serie } from '../camera/eredita.js';
import { logEsatto } from '../camera/eventi.js';
import { D_O2, KJ_PER_O2 } from './profili.js';
import { HENRY_O2, HENRY_DT } from './ecosistemi.js';
import { ECTOTERMO } from './scambio.js';
import { LEGGI as FAUNA } from './fauna.js';
import { expEsatto } from './gillespie.js';
// le stesse leggi di ecosistemi.ossigenoSciolto e scambio.metabolismo, scritte con expEsatto/logEsatto: le posizioni ne dipendono
const ossigenoSciolto = (pO2bar, T) => HENRY_O2 * expEsatto(HENRY_DT * (1 / T - 1 / 298.15)) * pO2bar * 1e5;
const metabolismo = (M, termia) => FAUNA.kleiber * expEsatto(0.75 * logEsatto(M)) * (termia === 'ectotermo' ? ECTOTERMO : 1);
const ipot = (...v) => Math.sqrt(v.reduce((t, x) => t + x * x, 0));
import { LEGGI as CORPI } from './corpi.js';

// ---------------------------------------------------------------- catalogo dei tipi cellulari
// [R] = valore ricordato, da rileggere sulla primaria prima di toglierne il segno; «usato» = entra nei conti di questo file.
export const CATALOGO = Object.freeze({
  fibraScheletrica: { forma: 'cilindro poligonale, plurinucleato', diametro: [10e-6, 100e-6], usato: true,
    nota: 'diametro dal mosaico (vincolo dei capillari); lunghezza = il fascio intero (fibre da tendine a tendine) [R]' },
  miofibrilla: { diametro: 1e-6, usato: true, nota: '≈1 µm (Huxley e Hanson 1954; manuali) [R]' },
  sarcomero: { riposo: 2.2e-6, filamentoSpesso: 1.6e-6, filamentoSottile: 1.0e-6, usato: true,
    nota: 'lunghezza ottimale 2,0–2,25 µm nella rana (Gordon, Huxley e Julian 1966); spesso 1,6 µm, sottile ≈1,0 µm per lato [R]' },
  mitocondrio: { semiassi: [0.2e-6, 0.2e-6, 0.3e-6], usato: true, nota: 'intermiofibrillari, piccoli e allungati; volume tipico 0,05–0,3 µm³ [R]' },
  mionucleo: { semiassi: [5e-6, 1.5e-6, 1.5e-6], dominio: 3e-14, usato: true,
    nota: 'nucleo appiattito sotto il sarcolemma; dominio mionucleare 2–4·10⁴ µm³ di fibra per nucleo [R]' },
  capillare: { raggio: 2.5e-6, usato: true, nota: 'diametro del lume 4–6 µm [R]; endotelio a cellula unica' },
  globuloRosso: { diametro: 7.8e-6, spessore: 2.0e-6, nota: 'disco biconcavo (mammiferi) [R]; solo dove c\'è un pigmento' },
  adipocita: { diametro: [50e-6, 150e-6], tipico: 100e-6, usato: true, nota: 'gocciola lipidica unica, nucleo schiacciato al bordo [R]' },
  fibroblasto: { forma: 'fuso', lunghezza: [20e-6, 60e-6], nota: 'endomisio e perimisio [R]' },
  osteocita: { lacuna: [10e-6, 5e-6], nota: 'osteone ≈200 µm, canale ≈50 µm, lamelle 3–7 µm (22c) [R]' },
  enterocita: { altezza: [20e-6, 30e-6], larghezza: [5e-6, 10e-6], nota: 'orletto a spazzola: microvilli ≈1 µm × 0,1 µm (22d) [R]' },
  cheratinocita: { nota: 'epidermide pluristratificata; corneocito ≈30–40 µm × 0,5 µm (22d) [R]' },
  neurone: { nota: 'assone 0,2–20 µm; mielina e nodi ogni ≈100 diametri (22e) [R]' },
});
// Parametri dei conti, con il loro stato.
// 4,5 mL O₂ min⁻¹ per mL di mitocondri al massimo (Hoppeler e Weibel; Schwerzmann et al. 1989, PNAS 86, 1583) [R]:
// 4,5 mL/min = 4,5e-3 L/min → /22,414 L/mol (STPD) → /60 s = 3,35·10⁻⁶ mol/s per 10⁻⁶ m³ = 3,35 mol s⁻¹ m⁻³.
export const K_MITO_SI = 4.5e-3 / 22.414 / 60 / 1e-6; // 3,346 mol O₂ s⁻¹ m⁻³ di mitocondri
export const F_INTERSTIZIO = 0.1; // endomisio + perimisio + capillari, frazione dell'area [R: 5–10% (Purslow); LIBERO nella banda]
export const F_SARCOPLASMA = 0.05; // citosol libero fuori da miofibrille e mitocondri [LIBERO]
export const F_SUBSARCOLEMMA = 0.15; // frazione dei mitocondri sotto il sarcolemma [R: 10–20% nel muscolo umano]
export const LLOYD = 3; // giri di rilassamento del mosaico [LIBERO: decide la regolarità, non la densità]
export const FIBRE_PER_FASCICOLO = 60; // [LIBERO: decine–centinaia nei vertebrati, R]
export const PERIMISIO_SU_ENDOMISIO = 3; // spessore del perimisio / endomisio [LIBERO: il perimisio è di alcuni µm, l'endomisio sotto il µm–2 µm, R]
/** Spessore dell'endomisio (m) perché l'interstizio sia in media F_INTERSTIZIO dell'area: al primo ordine la frazione è
 *  (P/A)·w/2 sui lati, con P/A = 2√(2√3)/h (esagono di area h²: 3,72/h) e una frazione 1/√n dei lati sul perimisio. */
export const endomisio = (h) => (2 * F_INTERSTIZIO * h) / (2 * Math.sqrt(2 * Math.sqrt(3)) * (1 + (PERIMISIO_SU_ENDOMISIO - 1) / Math.sqrt(FIBRE_PER_FASCICOLO)));
// Tipi di fibra: le lente (tipo I) hanno più mitocondri delle rapide (tipo II). Quota di tipo I e rapporto dei volumi
// mitocondriali [R: vasto laterale umano ≈50% tipo I; Vv tipo I / tipo II ≈ 2 (Howald et al. 1985)]. La media sulle fibre
// resta il Vv del progetto (correzione a media nulla): mII = 1/(fI·R + 1 − fI), mI = R·mII.
export const F_TIPO_I = 0.5, MITO_I_SU_II = 2;
export const mitoDelTipo = (tipo) => { const mII = 1 / (F_TIPO_I * MITO_I_SU_II + 1 - F_TIPO_I); return tipo === 'I' ? MITO_I_SU_II * mII : mII; };
// Contorno organico: il sarcolemma non è un poligono smussato. Deformazione radiale a più scale (armoniche k = 3…12 del
// perimetro, ampiezza ∝ 1/k, scarto quadratico ONDA_SARCOLEMMA), a media nulla, area restituita [LIBERO: ampiezza; forma
// dichiarata, non calcolata].
export const ONDA_SARCOLEMMA = 0.7e-6;
export const VV_MITO_MAX = 0.45; // oltre non resta posto per le miofibrille (colibrì ≈35% [R]): segnalato, non nascosto

// ---------------------------------------------------------------- 1. il progetto (forma chiusa)
/** Domanda di O₂ di picco del muscolo (mol m⁻³ s⁻¹): basale del corpo (Kleiber) + costo isometrico × attivazione
 *  + potenza meccanica / rendimento. M (kg) massa del corpo, potenza (W per kg di muscolo). Una fonte per grandezza: corpi.js, scambio.js. */
export function domandaMuscolo({ M, termia = 'endotermo', attivazione = 0, potenza = 0 }) {
  const Wkg = metabolismo(M, termia) / M + attivazione * CORPI.costoIsometrico + potenza / CORPI.rendimentoMuscolo;
  return (Wkg * CORPI.rhoMuscolo) / (KJ_PER_O2 * 1e3);
}
/** Krogh (1919), O₂ sciolto: tessuto cilindrico di raggio R attorno a un capillare di raggio rc con C = Cc alla parete,
 *  consumo uniforme M, flusso nullo in R. C(r) = Cc + (M/4D)[(r² − rc²) − 2R²·ln(r/rc)]. Il minimo è C(R).
 *  Restituisce C(R) (mol/m³). */
export const kroghMinimo = (R, { M, Cc, rc, D = D_O2 }) => Cc + (M / (4 * D)) * (R * R - rc * rc - 2 * R * R * logEsatto(R / rc));
/** Il raggio di Krogh: il più grande R con C(R) ≥ 0 (bisezione; C(R) decresce in R). Infinity se M = 0. */
export function raggioKrogh({ M, Cc, rc = CATALOGO.capillare.raggio, D = D_O2 }) {
  if (!(M > 0)) return Infinity; if (!(Cc > 0)) return rc;
  let lo = rc, hi = rc * 2; while (kroghMinimo(hi, { M, Cc, rc, D }) > 0) { lo = hi; hi *= 2; }
  for (let k = 0; k < 200 && hi - lo > 1e-15 * hi; k++) { const m = (lo + hi) / 2; if (kroghMinimo(m, { M, Cc, rc, D }) > 0) lo = m; else hi = m; }
  return lo;
}
/** Raggio di diffusione dalla superficie di un cilindro pieno (nessun capillare): rd² = 4·D·Cs/M (come frazioneAnossica). */
export const raggioDiffusione = ({ M, Cs, D = D_O2 }) => (M > 0 ? Math.sqrt((4 * D * Cs) / M) : Infinity);

/**
 * Progetto del muscolo. domanda: mol O₂ m⁻³ s⁻¹ di picco; pO2c: bar, O₂ alla parete dei capillari (di norma quella del
 * mezzo: limite superiore senza pigmento e senza caduta lungo il vaso, dichiarato); T in K.
 */
export function progettoMuscolo({ domanda, pO2c = 0.21, T = 298.15, rc = CATALOGO.capillare.raggio, dTipica = 50e-6, D = D_O2 }) {
  const Cc = ossigenoSciolto(pO2c, T), R = raggioKrogh({ M: domanda, Cc, rc, D });
  const areaCap = R === Infinity ? Infinity : (3 * Math.sqrt(3) / 2) * R * R; // esagono inscritto nel cerchio di Krogh: nessun punto oltre R
  const h2tip = (Math.PI * dTipica * dTipica) / 4 / (1 - F_INTERSTIZIO), h2 = Math.min(h2tip, 2 * areaCap); // area di una cella del mosaico
  const Vv = domanda / K_MITO_SI;
  return {
    domanda, Cc, T, rc, D, R, rd: raggioDiffusione({ M: domanda, Cs: Cc, D }),
    densitaCapillari: 1 / areaCap, // m⁻²
    h: Math.sqrt(h2), dFibra: Math.sqrt((4 * (1 - F_INTERSTIZIO) * h2) / Math.PI), fibreLimitateDaiCapillari: h2 < h2tip,
    pVertice: Math.min(1, h2 / (2 * areaCap)), capillariPerFibra: h2 / areaCap,
    VvMito: Math.min(Vv, VV_MITO_MAX), mitoAlLimite: Vv > VV_MITO_MAX,
    frazioneCapillari: (Math.PI * rc * rc) / areaCap,
  };
}

// ---------------------------------------------------------------- 2. il mosaico (sezione)
const mix = (a) => { a = Math.imul(a ^ (a >>> 16), 0x7feb352d); a = Math.imul(a ^ (a >>> 15), 0x846ca68b); return (a ^ (a >>> 16)) >>> 0; };
/** Uniforme in [0,1) da un seme e fino a tre interi (hash, stessi bit ovunque). */
export const hashU = (seme, i, j = 0, k = 0) => mix(mix(mix(seme ^ Math.imul(i | 0, 0x9e3779b1)) ^ Math.imul(j | 0, 0x85ebca77)) ^ Math.imul(k | 0, 0xc2b2ae3d)) / 4294967296;
export const seme = (indirizzo, nome) => (serie(indirizzo, `vita/istologia/${nome}`)(0) * 4294967296) >>> 0;

const RAGGIO = 3; // vicini fino a 3 celle: in una griglia con scarto la cella di Voronoi sta nel disco √2·h dal sito
/** Clip di Sutherland–Hodgman con etichette: il poligono è [[x, y, etichetta del lato che parte da qui]]. */
function taglia(P, mx, my, nx, ny, lab) {
  const out = [], n = P.length;
  for (let k = 0; k < n; k++) {
    const a = P[k], b = P[(k + 1) % n], da = (a[0] - mx) * nx + (a[1] - my) * ny, db = (b[0] - mx) * nx + (b[1] - my) * ny;
    if (da <= 0) out.push(a);
    if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), da <= 0 ? lab : a[2]]); }
  }
  return out;
}
function cellaVoronoi(x, y, vicini, L) {
  let P = [[x - L, y - L, null], [x + L, y - L, null], [x + L, y + L, null], [x - L, y + L, null]]; // null: lato del riquadro (gli id possono essere negativi)
  for (const [qx, qy, id] of vicini) { if (qx === x && qy === y) continue; P = taglia(P, (x + qx) / 2, (y + qy) / 2, qx - x, qy - y, id); if (!P.length) break; }
  return P;
}
export function areaCentro(P) {
  let A = 0, cx = 0, cy = 0;
  for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], c = a[0] * b[1] - b[0] * a[1]; A += c; cx += (a[0] + b[0]) * c; cy += (a[1] + b[1]) * c; }
  return { A: A / 2, cx: cx / (3 * A), cy: cy / (3 * A) };
}
/**
 * Siti del mosaico di passo h, rilassati con `giri` giri di Lloyd sul piano infinito, per le celle di griglia [i0,i1]×[j0,j1].
 * Restituisce { get(i, j) → [x, y], poligono(i, j) → [[x, y, idVicino]] }. id di una cella = i·2²⁰ + j (interi < 2¹⁹ in modulo).
 */
export function mosaico(s, h, giri, i0, i1, j0, j1) {
  const M = RAGGIO * (giri + 1), I0 = i0 - M, J0 = j0 - M, NI = i1 - i0 + 1 + 2 * M, NJ = j1 - j0 + 1 + 2 * M;
  let X = new Float64Array(NI * NJ), Y = new Float64Array(NI * NJ);
  for (let a = 0; a < NI; a++) for (let b = 0; b < NJ; b++) { const i = I0 + a, j = J0 + b; X[a * NJ + b] = (i + hashU(s, i, j, 1)) * h; Y[a * NJ + b] = (j + hashU(s, i, j, 2)) * h; }
  const vicini = (X, Y, a, b) => { const v = []; for (let da = -RAGGIO; da <= RAGGIO; da++) for (let db = -RAGGIO; db <= RAGGIO; db++) { const p = (a + da) * NJ + b + db; v.push([X[p], Y[p], (I0 + a + da) * 1048576 + (J0 + b + db)]); } return v; };
  for (let g = 1; g <= giri; g++) {
    const m = RAGGIO * g, X2 = X.slice(), Y2 = Y.slice();
    for (let a = m; a < NI - m; a++) for (let b = m; b < NJ - m; b++) { const p = a * NJ + b, c = areaCentro(cellaVoronoi(X[p], Y[p], vicini(X, Y, a, b), 3 * h)); X2[p] = c.cx; Y2[p] = c.cy; }
    X = X2; Y = Y2;
  }
  const idx = (i, j) => (i - I0) * NJ + (j - J0);
  return {
    h, I0, J0,
    get: (i, j) => [X[idx(i, j)], Y[idx(i, j)]],
    poligono: (i, j) => cellaVoronoi(X[idx(i, j)], Y[idx(i, j)], vicini(X, Y, i - I0, j - J0), 3 * h),
  };
}
const circocentro = ([ax, ay], [bx, by], [cx, cy]) => { const bx_ = bx - ax, by_ = by - ay, cx_ = cx - ax, cy_ = cy - ay, d = 2 * (bx_ * cy_ - by_ * cx_), b2 = bx_ * bx_ + by_ * by_, c2 = cx_ * cx_ + cy_ * cy_;
  return [ax + (cy_ * b2 - by_ * c2) / d, ay + (bx_ * c2 - cx_ * b2) / d]; };
const idDi = (id) => { const j = ((id % 1048576) + 1048576 + 524288) % 1048576 - 524288; return [(id - j) / 1048576, j]; };

/**
 * Sezione del muscolo nella finestra [x0,x1]×[y0,y1] (m, nel piano della sezione, origine al centro dell'ellisse a×b).
 * Fibre: { id, sito, poligono (sarcolemma: cella ridotta di √(1 − F_INTERSTIZIO) attorno al baricentro), area, fascicolo,
 * perimisio: [lati con un vicino di un altro fascicolo] }. Capillari: { p, chiave } ai vertici scelti.
 * Le fibre sono quelle col sito dentro l'ellisse (il bordo è l'epimisio, dichiarato: le celle non si tagliano sull'ellisse).
 */
export function sezioneMuscolo({ indirizzo, progetto, a, b, finestra, lambda = 1 }) {
  const h = progetto.h * lambda, s = seme(indirizzo, 'fibre'), sf = seme(indirizzo, 'fascicoli'), sc = seme(indirizzo, 'capillari');
  const [x0, y0, x1, y1] = finestra, i0 = Math.floor(x0 / h), i1 = Math.floor(x1 / h), j0 = Math.floor(y0 / h), j1 = Math.floor(y1 / h);
  const Mo = mosaico(s, h, LLOYD, i0, i1, j0, j1);
  const H = h * Math.sqrt(FIBRE_PER_FASCICOLO), R3 = RAGGIO + 1;
  const F = mosaico(sf, H, LLOYD, Math.floor((x0 - 4 * h) / H) - R3, Math.floor((x1 + 4 * h) / H) + R3, Math.floor((y0 - 4 * h) / H) - R3, Math.floor((y1 + 4 * h) / H) + R3);
  const fascicolo = ([x, y]) => { const fi = Math.floor(x / H), fj = Math.floor(y / H); let best = Infinity, id = 0;
    for (let di = -RAGGIO; di <= RAGGIO; di++) for (let dj = -RAGGIO; dj <= RAGGIO; dj++) { const q = F.get(fi + di, fj + dj), d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < best || (d === best && (fi + di) * 1048576 + fj + dj < id)) { best = d; id = (fi + di) * 1048576 + fj + dj; } }
    return id; };
  const dentro = (x, y) => (x * x) / (a * a) + (y * y) / (b * b) <= 1;
  const fibre = [], capillari = new Map(), wE = endomisio(h), pv = progetto.pVertice * (progetto.densitaCapillari === 0 ? 0 : 1);
  const diffusivo = Math.min(a, b) <= progetto.rd; // il muscolo intero sta nel raggio di diffusione dalla superficie: nessun capillare
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const p = Mo.get(i, j); if (p[0] < x0 || p[0] >= x1 || p[1] < y0 || p[1] >= y1 || !dentro(p[0], p[1])) continue;
    const P = Mo.poligono(i, j), c = areaCentro(P), id = i * 1048576 + j, fa = fascicolo(p), perimisio = [];
    for (let q = 0; q < P.length; q++) { const lab = P[q][2]; if (lab === null) continue; const [vi, vj] = idDi(lab); if (fascicolo(Mo.get(vi, vj)) !== fa) perimisio.push(q); }
    // sarcolemma: la cella ristretta lato per lato di metà dello spessore dell'interstizio (endomisio, o perimisio fra fascicoli)
    let Q = P.map(([x, y, l]) => [x, y, l]);
    for (let q = 0; q < P.length; q++) { const lab = P[q][2]; if (lab === null) continue; const [vi, vj] = idDi(lab), r = Mo.get(vi, vj), nx = r[0] - p[0], ny = r[1] - p[1], nn = Math.sqrt(nx * nx + ny * ny), w = (perimisio.includes(q) ? PERIMISIO_SU_ENDOMISIO : 1) * wE / 2;
      Q = taglia(Q, (p[0] + r[0]) / 2 - (nx / nn) * w, (p[1] + r[1]) / 2 - (ny / nn) * w, nx, ny, lab); }
    const A0 = areaCentro(Q).A;
    for (let g = 0; g < 2; g++) Q = Q.flatMap((v, k) => { const w = Q[(k + 1) % Q.length], e = g ? 0.25 : 0.12; return [[(1 - e) * v[0] + e * w[0], (1 - e) * v[1] + e * w[1], v[2]], [e * v[0] + (1 - e) * w[0], e * v[1] + (1 - e) * w[1], v[2]]]; }); // primo giro con tagli corti: angoli appena smussati, come nelle sezioni vere
    // angoli smussati (Chaikin, 2 giri): la membrana in tensione non fa spigoli vivi [forma dichiarata, non calcolata]
    Q = ondula(Q, seme(indirizzo, `vita/sarcolemma/${id}`));
    { const m = areaCentro(Q), k = Math.sqrt(A0 / m.A); Q = Q.map(([x, y, l]) => [m.cx + k * (x - m.cx), m.cy + k * (y - m.cy), l]); } // area restituita: l'interstizio resta quello del progetto
    const tipo = hashU(seme(indirizzo, 'vita/tipo di fibra'), i, j) < F_TIPO_I ? 'I' : 'II';
    fibre.push({ id, sito: p, poligono: Q, cella: P, area: areaCentro(Q).A, areaCella: c.A, fascicolo: fa, perimisio, tipo, mito: mitoDelTipo(tipo) });
    if (diffusivo) continue;
    for (let q = 0; q < P.length; q++) { // il vertice q sta fra il lato q−1 (etichetta P[q−1][2]) e il lato q (P[q][2])
      const l1 = P[(q + P.length - 1) % P.length][2], l2 = P[q][2]; if (l1 === null || l2 === null) continue;
      const t = [id, l1, l2].sort((u, v) => u - v), chiave = t.join(','); if (capillari.has(chiave)) continue;
      const [ai, aj] = idDi(t[0]), [bi, bj] = idDi(t[1]), [ci, cj] = idDi(t[2]);
      const u = hashU(sc ^ mix(Math.imul(ai, 73856093) ^ Math.imul(aj, 19349663)), Math.imul(bi, 83492791) ^ bj, Math.imul(ci, 2654435761 | 0) ^ cj);
      const v = circocentro(Mo.get(ai, aj), Mo.get(bi, bj), Mo.get(ci, cj)); // il vertice di Voronoi, dai tre siti in ordine: stessi bit da ogni cella
      capillari.set(chiave, u < pv && dentro(v[0], v[1]) ? { p: v, chiave } : null);
    }
  }
  return { fibre, capillari: [...capillari.values()].filter(Boolean), h, diffusivo };
}

/** Ricampiona il contorno a 96 punti per lunghezza d'arco e lo deforma radialmente (armoniche 3…12, ampiezza ∝ 1/k). */
function ondula(Q, s) {
  const n = Q.length, L = []; let tot = 0; for (let k = 0; k < n; k++) { const a = Q[k], b = Q[(k + 1) % n]; L.push(ipot(b[0] - a[0], b[1] - a[1])); tot += L[k]; }
  const m = areaCentro(Q), M = 96, out = []; let k = 0, acc = 0;
  const amp = []; let w2 = 0; for (let h = 3; h <= 12; h++) { amp.push([h, 1 / h, 2 * Math.PI * hashU(s, h, 1), 1 + 0.6 * (hashU(s, h, 2) - 0.5)]); w2 += 0.5 / (h * h); }
  const norma = ONDA_SARCOLEMMA / Math.sqrt(w2);
  for (let i = 0; i < M; i++) {
    const sv = (i / M) * tot; while (acc + L[k] < sv && k < n - 1) { acc += L[k]; k++; }
    const a = Q[k], b = Q[(k + 1) % n], t = L[k] > 0 ? (sv - acc) / L[k] : 0, x = a[0] + t * (b[0] - a[0]), y = a[1] + t * (b[1] - a[1]);
    let d = 0; for (const [h, A, ph, f] of amp) d += A * f * Math.sin((2 * Math.PI * h * i) / M + ph); d *= norma;
    const rx = x - m.cx, ry = y - m.cy, r = ipot(rx, ry); out.push([x + (rx / r) * d, y + (ry / r) * d, a[2]]);
  }
  return out;
}

// ---------------------------------------------------------------- 3. dentro la fibra
const dentroPoligono = (P, x, y) => { let s = false; for (let k = 0, n = P.length; k < n; k++) { const a = P[k], b = P[(k + 1) % n]; if ((a[1] > y) !== (b[1] > y) && x < a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) s = !s; } return s; };
const distBordo = (P, x, y) => { let d = Infinity; for (let k = 0, n = P.length; k < n; k++) { const a = P[k], b = P[(k + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey))); d = Math.min(d, ipot(x - a[0] - t * ex, y - a[1] - t * ey)); } return d; };

/**
 * Il contenuto di un tratto [z0, z1) di una fibra (m). fibra: un elemento di sezioneMuscolo().fibre; capillari: quelli vicini
 * (per i mitocondri sotto il sarcolemma). deformazione: allungamento del muscolo (sarcomero = riposo·(1 + deformazione)).
 * Le posizioni lungo z sono assolute: due finestre in z danno gli stessi oggetti dove si sovrappongono.
 */
export function internoFibra({ indirizzo, fibra, progetto, capillari = [], z0, z1, deformazione = 0, soloNuclei = false, senzaMitocondri = false }) {
  const s = seme(indirizzo, `fibra/${fibra.id}`), P = fibra.poligono, A = fibra.area, c = areaCentro(P);
  const C = CATALOGO, dmf = C.miofibrilla.diametro, banda = 0.4e-6; // banda sotto il sarcolemma (nuclei e mitocondri subsarcolemmali)
  const Vv = Math.min(VV_MITO_MAX, progetto.VvMito * (fibra.mito ?? 1)), vNuc = (4 / 3) * Math.PI * C.mionucleo.semiassi.reduce((p, x) => p * x, 1), fNuc = vNuc / C.mionucleo.dominio;
  const fMf = 1 - Vv - F_SARCOPLASMA - fNuc;
  // reticolo triangolare delle miofibrille nell'interno (fuori dalla banda), con passo tale che l'area attesa sia fMf·A
  let interno = 0; const N = soloNuclei ? 0 : 96; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const x = c.cx + (a + 0.5 - N / 2) * Math.sqrt(A) * 3 / N, y = c.cy + (b + 0.5 - N / 2) * Math.sqrt(A) * 3 / N; if (dentroPoligono(P, x, y) && distBordo(P, x, y) > banda + dmf / 2) interno++; }
  interno *= (9 * A) / (N * N);
  const p = Math.sqrt((Math.PI * dmf * dmf * interno) / (2 * Math.sqrt(3) * fMf * A)), miofibrille = [], vuoti = [];
  const r0 = Math.sqrt(A) * 1.5, na = soloNuclei ? -1 : Math.ceil(r0 / p) + 1, nb = soloNuclei ? -1 : Math.ceil(r0 / (p * Math.sqrt(3) / 2)) + 1;
  for (let jb = -nb; jb <= nb; jb++) for (let ia = -na; ia <= na; ia++) {
    const x = c.cx + (ia + (jb & 1) / 2) * p, y = c.cy + jb * p * (Math.sqrt(3) / 2);
    if (dentroPoligono(P, x, y) && distBordo(P, x, y) > banda + dmf / 2) miofibrille.push([x, y]);
    for (const dy of [1, -1]) { const gx = x + p / 2, gy = y + dy * p / (2 * Math.sqrt(3)); // centri dei triangoli: i vuoti fra tre miofibrille
      if (dentroPoligono(P, gx, gy) && distBordo(P, gx, gy) > banda + dmf / 2) vuoti.push([gx, gy, ia, jb, dy]); }
  }
  const sarc = C.sarcomero.riposo * (1 + deformazione), kz0 = Math.ceil(z0 / sarc), kz1 = Math.ceil(z1 / sarc), Z = [];
  for (let k = kz0; k < kz1; k++) Z.push(k * sarc);
  // mitocondri intermiofibrillari: due posti per vuoto e per linea Z (nella banda I, a ±sarc/4), occupati con probabilità q
  const [ma, mb, mc] = C.mitocondrio.semiassi, Lz = z1 - z0; let vm = (4 / 3) * Math.PI * ma * mb * mc;
  const posti = (vuoti.length * 2) / sarc; // posti per metro di fibra
  let q = (Vv * (1 - F_SUBSARCOLEMMA) * A) / (vm * posti), scala = 1; if (q > 1) { scala = expEsatto(logEsatto(q) / 3); vm *= q; q = 1; } // pieni: crescono
  const mitocondri = [];
  if (!senzaMitocondri) for (let k = kz0 - 1; k <= kz1; k++) for (const v of vuoti) for (const sgn of [-1, 1]) {
    const z = k * sarc + sgn * sarc / 4; if (z < z0 || z >= z1) continue;
    if (hashU(s, Math.imul(v[2], 4099) ^ v[3], k, sgn * v[4] * 3 + 7) < q) mitocondri.push({ p: [v[0], v[1], z], semiassi: [ma * scala, mb * scala, mc * scala], tipo: 'intermiofibrillare' });
  }
  // mitocondri sotto il sarcolemma: nella banda, più fitti vicino ai capillari (peso e^(−d/ℓ), ℓ = 10 µm [LIBERO])
  const ell = 10e-6, passo = 0.6e-6, perim = [], vicinoCap = (x, y) => capillari.reduce((m, k) => Math.min(m, ipot(k.p[0] - x, k.p[1] - y)), Infinity);
  for (let e = 0, n = P.length; e < n; e++) { const a = P[e], b = P[(e + 1) % n], L = ipot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.floor(L / passo));
    for (let t = 0; t < m; t++) { const x = a[0] + ((t + 0.5) / m) * (b[0] - a[0]), y = a[1] + ((t + 0.5) / m) * (b[1] - a[1]), dx = c.cx - x, dy = c.cy - y, dd = ipot(dx, dy);
      perim.push([x + (dx / dd) * banda * 0.5, y + (dy / dd) * banda * 0.5, e, t, expEsatto(-vicinoCap(x, y) / ell)]); } }
  const W = perim.reduce((t, x) => t + x[4], 0), vss = (4 / 3) * Math.PI * ma * mb * mc, nss = (Vv * F_SUBSARCOLEMMA * A * passo) / vss; // attesi per fetta di spessore passo (prima: per metro, e tutti i siti risultavano pieni)
  // riempimento ad acqua: i siti vicini ai capillari si saturano (probabilità 1) e il resto va agli altri, finché la somma
  // è quella attesa (bisezione sul fattore; se tutti i siti sono pieni, la banda è piena e lo scarto resta nelle realizzate)
  let fs = nss / W, scalaSS = 1; { const obiettivo = nss, som = (k) => perim.reduce((t, x) => t + Math.min(1, k * x[4]), 0);
    if (perim.length > 0 && perim.length < obiettivo) { scalaSS = expEsatto(logEsatto(obiettivo / perim.length) / 3); fs = Infinity; } // banda piena: crescono, come gli intermiofibrillari
    else if (som(fs) < obiettivo) { let lo = fs, hi = fs; while (som(hi) < obiettivo && hi < fs * 1e6) hi *= 2; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (som(m) < obiettivo) lo = m; else hi = m; } fs = hi; } }
  if (!soloNuclei && !senzaMitocondri) for (let k = Math.floor(z0 / passo); k * passo < z1; k++) { const z = (k + 0.5) * passo; if (z < z0 || z >= z1) continue;
    for (const x of perim) if (hashU(s ^ 0x5bd1e995, Math.imul(x[2], 7919) ^ x[3], k, 11) < Math.min(1, fs * x[4])) mitocondri.push({ p: [x[0], x[1], z], semiassi: [ma * scalaSS, mb * scalaSS, mc * scalaSS], tipo: 'subsarcolemmale', sito: [x[2], x[3], k] }); }
  // nuclei: uno per dominio mionucleare, in fette lunghe dominio/A, alla periferia
  const Ls = C.mionucleo.dominio / A, nuclei = [], Lp = P.reduce((t, a, e) => t + ipot(P[(e + 1) % P.length][0] - a[0], P[(e + 1) % P.length][1] - a[1]), 0);
  for (let k = Math.floor(z0 / Ls) - 1; k * Ls < z1; k++) { const z = (k + hashU(s, k, 0, 21)) * Ls; if (z < z0 || z >= z1) continue;
    let t = hashU(s, k, 0, 22) * Lp; for (let e = 0; e < P.length; e++) { const a = P[e], b = P[(e + 1) % P.length], L = ipot(b[0] - a[0], b[1] - a[1]);
      if (t <= L) { const x = a[0] + (t / L) * (b[0] - a[0]), y = a[1] + (t / L) * (b[1] - a[1]), dx = c.cx - x, dy = c.cy - y, dd = ipot(dx, dy), rn = C.mionucleo.semiassi[1];
        nuclei.push({ p: [x + (dx / dd) * rn, y + (dy / dd) * rn, z], semiassi: C.mionucleo.semiassi, tangente: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }); break; } t -= L; } }
  const vMito = mitocondri.reduce((t, m) => t + (4 / 3) * Math.PI * m.semiassi[0] * m.semiassi[1] * m.semiassi[2], 0);
  return {
    miofibrille, raggioMiofibrilla: dmf / 2, passo: p, centro: [c.cx, c.cy], vuoti, occupazione: q, scalaMito: scala, perimetro: perim.map((x) => [x[0], x[1], x[2], x[3]]), passoPerimetro: passo, banda, Z, sarcomero: sarc, bande: bande(sarc), mitocondri, nuclei,
    attese: { miofibrille: fMf, mitocondri: Vv, nuclei: fNuc },
    realizzate: { miofibrille: (miofibrille.length * Math.PI * dmf * dmf) / 4 / A, mitocondri: vMito / (A * Lz), nuclei: (nuclei.length * vNuc) / (A * Lz) },
  };
}
/** Le bande del sarcomero di lunghezza s (m): A = filamento spesso, I = s − A, H = zona senza sottili (se positiva). */
export function bande(s) {
  const C = CATALOGO.sarcomero, A = C.filamentoSpesso, L = C.filamentoSottile;
  // sovrapposizione per mezzo sarcomero: il sottile parte dalla Z e va fino a L; lo spesso occupa [(s − A)/2, (s + A)/2]
  return { A, I: Math.max(0, s - A), H: Math.max(0, s - 2 * L), sovrapposizione: Math.max(0, Math.min(A / 2, L - (s - A) / 2)) };
}

// ---------------------------------------------------------------- 22a: dal tubo dell'anatomia ai tessuti
/** Sezione ellittica di un tubo di anatomia.js al parametro t ∈ [0, 1] lungo l'asse (lineare fra le stazioni). */
export function sezioneTubo(T, t) {
  const L = [0]; for (let i = 1; i < T.st.length; i++) L.push(L[i - 1] + ipot(...[0, 1, 2].map((d) => T.st[i].c[d] - T.st[i - 1].c[d])));
  const x = t * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < x) i++;
  const f = L[i] > L[i - 1] ? (x - L[i - 1]) / (L[i] - L[i - 1]) : 0, A = T.st[i - 1], B = T.st[i];
  return { a: A.a + f * (B.a - A.a), b: A.b + f * (B.b - A.b), lunghezza: L[L.length - 1] };
}
/**
 * Il muscolo di un tubo: numero di fibre (corrono da un capo all'altro, quindi lo stesso in ogni sezione: le fibre si
 * assottigliano col tubo, λ = √(A(t)/Ā)), capillari e mitocondri dal progetto. Ā = volume / lunghezza (esatto).
 */
export function muscoloDelTubo(T, progetto, volume) {
  const { lunghezza } = sezioneTubo(T, 0), Am = volume / lunghezza, N = Math.max(1, Math.round(Am / (progetto.h * progetto.h)));
  const ab = sezioneTubo(T, 0.5), diffusivo = Math.min(ab.a, ab.b) <= progetto.rd;
  return { fibre: N, areaMedia: Am, lunghezza, diffusivo, capillari: diffusivo ? 0 : Am * progetto.densitaCapillari,
    lambda: (t) => { const s = sezioneTubo(T, t); return Math.sqrt((Math.PI * s.a * s.b) / Am); } };
}
/** Tessuto adiposo di un tubo di grasso: adipociti come celle del mosaico (stessa costruzione, diametro tipico del catalogo). */
export function sezioneAdiposa({ indirizzo, a, b, finestra, d = CATALOGO.adipocita.tipico }) {
  const h = Math.sqrt((Math.PI * d * d) / 4), [x0, y0, x1, y1] = finestra, s = seme(indirizzo, 'adipociti');
  const i0 = Math.floor(x0 / h), i1 = Math.floor(x1 / h), j0 = Math.floor(y0 / h), j1 = Math.floor(y1 / h), Mo = mosaico(s, h, LLOYD, i0, i1, j0, j1), out = [];
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const p = Mo.get(i, j); if (p[0] < x0 || p[0] >= x1 || p[1] < y0 || p[1] >= y1 || (p[0] * p[0]) / (a * a) + (p[1] * p[1]) / (b * b) > 1) continue;
    const P = Mo.poligono(i, j), c = areaCentro(P); out.push({ id: i * 1048576 + j, sito: p, poligono: P, area: c.A, nucleo: hashU(s, i, j, 5) }); }
  return out;
}

// ---------------------------------------------------------------- verso le molecole (ramo «biochimica terrestre», dichiarato)
// Che cosa c'è in ogni comparto e quale struttura dell'atlante (molecole_pdb) la mostra. Sono misure sulla Terra, NON nate
// dalla chimica di questo universo: la vista deve dirlo (come l'atlante). Codici PDB [R]: da aprire con l'atlante per verifica.
export const MOLECOLE = Object.freeze({
  'miofibrilla/filamento sottile': [{ nome: 'actina', pdb: '1J6Z' }, { nome: 'tropomiosina' }, { nome: 'troponina' }],
  'miofibrilla/filamento spesso': [{ nome: 'miosina II (S1)', pdb: '2MYS' }],
  'miofibrilla/linea Z': [{ nome: 'α-actinina' }],
  mitocondrio: [{ nome: 'ATP sintasi', pdb: '5ARA' }, { nome: 'citocromo c ossidasi' }],
  sarcoplasma: [{ nome: 'mioglobina', pdb: '1MBN' }, { nome: 'ATP' }, { nome: 'creatina fosfato' }],
  capillare: [{ nome: 'emoglobina (se c\'è un pigmento)', pdb: '1HHO' }],
});

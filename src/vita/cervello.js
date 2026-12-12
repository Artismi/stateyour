// cervello.js — PERCHÉ NERVI, MIELINA E CERVELLO: la fisica del bisogno di portare un segnale. Dossier: research_notes/Vita/27_cervello.md.
//
// Non si costruisce nessun cervello. Si scrive la legge LOCALE che un ottimizzatore del corpo a celle (come creatura.js) può usare:
//  · ogni cella ha, fra i suoi tipi, una quota di NEUROPILO q (dove i segnali si combinano), un DIAMETRO d delle fibre che la attraversano,
//    una quota μ della loro lunghezza avvolta di MIELINA (scelta continua) e, se si vuole, una quota n di tessuto nervoso presente;
//  · i sensi (celle-sorgente) parlano con b bit/s, i muscoli (celle-bersaglio) ricevono comandi che dipendono da certi sensi e
//    devono arrivare entro una frazione del periodo del moto;
//  · la legge restituisce la spesa (ATP/s: potenziali d'azione, pompe a riposo, tessuto da mantenere, sinapsi), la penalità dei
//    ritardi e le DERIVATE ESATTE rispetto a tutti i campi (differenziazione automatica all'indietro su un nastro: esatta fino all'arrotondamento).
// Se il neuropilo si raccoglie in un punto (ganglio, cervello) o resta sparso (rete diffusa) lo decide la minimizzazione:
// la legge non sceglie né il posto né la forma. Weiszfeld (mediana di Weber) e Cherniak (C. elegans) sono CONTROLLI, nella prova.
//
// FONTI. [Va] letto, [R] ricordato e da verificare. Ogni costante ha la sua banda; il valore centrale non è tarato su nessuna prova.
import { mantenimento } from './organismi.js';

const NA = 6.02214076e23, QE = 1.602176634e-19, PI = Math.PI, UM = 1e-6;
export const NERVO = Object.freeze({
  // ---- CONDUZIONE
  // Senza mielina v = kU·√d (Hodgkin 1954, J. Physiol. 125, 221 [R]: cavo con la stessa membrana, v ∝ √d). Costante dall'assone gigante del calamaro:
  // d = 476 µm, 21,2 m/s misurati a 18,5 °C (Hodgkin e Huxley 1952, J. Physiol. 117, 500, p. 541 [R]) → 0,97 m/s per √µm. Banda: ±15% (calamari diversi).
  kU: 21.2 / Math.sqrt(476), TU: 291.65, kUbanda: [0.83, 1.12],
  // Con mielina v = kM·D, D diametro ESTERNO (Hursh 1939, Am. J. Physiol. 127, 131 [R]: ~6 m/s per µm, gatto, 37 °C; Rushton 1951, J. Physiol. 115, 101 [R]: v ∝ D
  // se tutte le misure scalano insieme). Banda 4,6–6: Boyd e Kalu 1979, J. Physiol. 289, 277 [R] (5,7 fibre grandi, 4,6 piccole).
  kM: 6, TM: 310.15, kMbanda: [4.6, 6],
  Q10: 1.8, Q10banda: [1.6, 2.1], // velocità di conduzione per 10 °C [R: valori tipici 1,6–2,1 nei nervi di calamaro, rana e mammifero]
  g: 0.6, gBanda: [0.6, 0.7], // rapporto d/D: ottimo di Rushton 1951 e^(−1/2) = 0,61; misurato 0,6–0,7 nei nervi periferici (Chomiak e Hu 2009, PLoS ONE 4, e7754 [R])
  // ---- ENERGIA DEL POTENZIALE D'AZIONE (Attwell e Laughlin 2001, J. Cereb. Blood Flow Metab. 21, 1133 [R]): carica C·ΔV per area, moltiplicata per il fattore
  // di sovrapposizione delle correnti Na⁺/K⁺, 3 Na⁺ per ATP (pompa Na/K).
  Cm: 0.01, CmBanda: [0.009, 0.01], // F/m² = 1 µF/cm² (Gentet, Stuart e Clements 2000, Biophys. J. 79, 314: 0,9 [R])
  dV: 0.1, // V, ampiezza del picco [R, 90–110 mV]
  sovrap: 2.3, sovrapBanda: [1.3, 4], // Na⁺ entrato / minimo capacitivo: 4 nel calamaro (Hodgkin 1975, usato da Attwell e Laughlin), 1,3 nelle fibre muschiose (Alle, Roth e Geiger 2009, Science 325, 1405 [R]); media geometrica
  naATP: 3,
  // ---- RIPOSO: perdita di Na⁺ che la pompa deve restituire. Rm resistenza specifica della membrana (Koch 1999, Biophysics of Computation, cap. 1 [R]: 10⁴–10⁵ Ω·cm²);
  // potenziali a riposo, K e Na come in Attwell e Laughlin 2001 [R]. Nei nodi di Ranvier si usa la stessa Rm (SCELTA: la perdita vera dei nodi è più alta, banda aperta).
  Rm: 2, RmBanda: [1, 10], Vr: -0.07, EK: -0.09, ENa: 0.05, // Ω·m² (2·10⁴ Ω·cm²); V
  // ---- MIELINA
  lamella: 17e-9, // m, periodo della mielina compatta: due membrane per periodo (diffrazione dei raggi X sul nervo periferico, Kirschner e Caspar [R], 16–18 nm)
  internodo: 150, internodoBanda: [100, 200], // lunghezza dell'internodo / D (Vizoso e Young 1948, J. Anat. 82, 110 [R])
  nodo: 1e-6, // m, lunghezza del nodo (Arancibia-Cárcamo et al. 2017, eLife 6, e23329 [R]: 0,8–1,5 µm)
  // Ogni internodo è fatto da una cellula di glia: un oligodendrocito (corpo ~10 µm, ~520 µm³ [R]) serve 20–60 internodi (Chong et al. 2012, PNAS 109, 1299 [R]);
  // nel nervo periferico una cellula di Schwann per internodo, quindi di più. Volume di glia per internodo: 520/40 µm³, banda 520/60–520/20 (SNC).
  gliaInternodo: 13e-18, gliaBanda: [8.7e-18, 26e-18],
  // ---- CODICE
  bitSpike: 2, bitSpikeBanda: [1, 3], // bit per potenziale d'azione (Borst e Theunissen 1999, Nat. Neurosci. 2, 947 [R])
  freq: 20, freqBanda: [4, 100], // Hz di un assone che trasmette: 4 Hz è la media corticale di Attwell e Laughlin; SCELTA, media geometrica della banda
  impacco: 0.6, impaccoBanda: [0.4, 0.8], // quota del nervo occupata da assoni e mielina [R, sostanza bianca]
  dMin: 1e-7, // m: sotto ~0,1 µm il rumore dei canali rende la scarica spontanea (Faisal, White e Laughlin 2005, Curr. Biol. 15, 1143 [R])
  dMax: 1e-3,
  // ---- SENZA NERVI: conduzione del tessuto (sincizio di una spugna vitrea, Rhabdocalyptus: 0,27 cm/s, Leys e Mackie 1997, Nature 387, 29 [R]).
  // Il suo costo non è contato (SCELTA dichiarata: favorisce chi non ha nervi).
  v0: 2.7e-3,
  // ---- SINAPSI E NEUROPILO
  ritSinapsi: 1e-3, ritSinapsiBanda: [3e-4, 2e-3], // s (Katz e Miledi 1965 [R]: 0,5–1 ms a temperatura ambiente)
  atpBitSinapsi: 1e5, atpBitSinapsiBanda: [1e4, 1e5], // ATP per bit trasmesso da una sinapsi chimica (Laughlin, de Ruyter van Steveninck e Anderson 1998, Nat. Neurosci. 1, 36; Schreiber et al. 2002 [R, secondarie])
  volSinapsi: 1e-18, // m³: ~10⁹ sinapsi per mm³ di corteccia (Braitenberg e Schüz 1998 [R])
  dNeuropilo: 5e-7, // m: il neuropilo costa come fibre senza mielina di 0,5 µm (SCELTA, dendriti e terminali sottili)
  // ---- TESSUTO: lo stesso mantenimento di ogni tessuto (organismi.js, Tijhuis 1993), 10⁴ mol C/m³ (creatura.js), 478 kJ per mol C, 5 ATP per C (occhio.js).
  carbonio: 1e4, kJperC: 478, atpPerC: 5,
  // ---- SCELTE NUMERICHE (non leggi): frazione del periodo concessa al ritardo, morbidezza della scelta del sito, massimo morbido, pesi dei vincoli.
  fase: 0.1, faseBanda: [0.05, 0.25], theta: 0.02, pMax: 8, prezzoRitardo: 100, prezzoAffollato: 10, dRif: 3e-7,
});
const N0 = NERVO;
export const fattoreT = (T, Tr, Q10 = N0.Q10) => Q10 ** ((T - Tr) / 10);
/** ATP per m² di membrana a ogni potenziale d'azione. */
export const atpPicco = (K = N0) => ((K.Cm * K.dV) / QE) * (K.sovrap / K.naATP);
/** ATP/s per m² di membrana a riposo: gNa/g = (V − EK)/(ENa − EK), INa = gNa (ENa − V). */
export const atpRiposo = (K = N0) => ((1 / K.Rm) * ((K.Vr - K.EK) / (K.ENa - K.EK)) * (K.ENa - K.Vr)) / QE / K.naATP;
/** ATP/s per m³ di tessuto mantenuto. */
export const atpTessuto = (T = 298.15, K = N0) => (mantenimento(T) / 3600) * (K.carbonio / K.kJperC) * K.atpPerC * NA;

/** Velocità (m/s) di una fibra di diametro d (m, l'assone); mielina: vero/falso. */
export function velocita(d, mielina, T = 298.15, K = N0) {
  return mielina ? K.kM * fattoreT(T, K.TM, K.Q10) * (d / K.g / UM) : K.kU * fattoreT(T, K.TU, K.Q10) * Math.sqrt(d / UM);
}

/**
 * Una fibra di diametro d (m) con la quota μ della lunghezza avvolta di mielina, per ASSONE e per METRO, con le derivate rispetto a d e μ.
 * → { E: ATP per picco, P: ATP/s a riposo, A: sezione di nervo occupata (m², mielina e glia comprese, diviso l'impacco), t: s di viaggio, e i d…/dd, d…/dμ }
 */
export function fibra(d, mu, T = 298.15, K = N0) {
  const s = atpPicco(K), r = atpRiposo(K), g = K.g, lam = K.internodo, ln = K.nodo, p = K.lamella, f = K.impacco;
  const fu = fattoreT(T, K.TU, K.Q10), fm = fattoreT(T, K.TM, K.Q10), vu = K.kU * fu * Math.sqrt(d / UM), vm = K.kM * fm * (d / g / UM);
  // senza mielina: tutta la membrana si carica
  const Eu = s * PI * d, dEu = s * PI, Pu = r * PI * d, dPu = r * PI, Au = (PI * d * d) / (4 * f), dAu = (PI * d) / (2 * f), tu = 1 / vu, dtu = -0.5 / (vu * d);
  // con mielina: il nodo (π d ℓn ogni λD) e l'internodo attraverso 2N membrane in serie, N = spessore/periodo = d(1/g − 1)/(2p): πD/(2N) = πp/(1 − g), non dipende da d
  const nod = (ln * g) / (lam * d), cint = (PI * p) / (1 - g);
  const Em = s * ((PI * ln * g) / lam + cint * (1 - nod)), dEm = s * cint * (nod / d), Pm = (r * PI * ln * g) / lam, dPm = 0;
  const Am = (PI * d * d) / (4 * g * g * f) + (K.gliaInternodo * g) / (lam * d), dAm = (PI * d) / (2 * g * g * f) - (K.gliaInternodo * g) / (lam * d * d), tm = 1 / vm, dtm = -1 / (vm * d);
  const mix = (a, b) => (1 - mu) * a + mu * b;
  return { E: mix(Eu, Em), dE: mix(dEu, dEm), mE: Em - Eu, P: mix(Pu, Pm), dP: mix(dPu, dPm), mP: Pm - Pu, A: mix(Au, Am), dA: mix(dAu, dAm), mA: Am - Au,
    t: mix(tu, tm), dt: mix(dtu, dtm), mt: tm - tu };
}
/** Per BIT e per metro: spesa (ATP/bit/m) di picchi, riposo e tessuto; volume di nervo per bit/s e per metro (m³·s/bit/m). */
export function perBit(d, mu, T = 298.15, K = N0) {
  const F = fibra(d, mu, T, K), br = K.bitSpike * K.freq, rt = atpTessuto(T, K);
  return { spike: F.E / K.bitSpike, riposo: (F.P + rt * F.A) / br, tot: F.E / K.bitSpike + (F.P + rt * F.A) / br, vol: F.A / br, t: F.t, F };
}
/** ATP per bit portato a distanza L (m) da una fibra (d, mielina), picchi + riposo + tessuto. */
export const costoBit = (L, d, mielina, T = 298.15, K = N0) => perBit(d, mielina ? 1 : 0, T, K).tot * L;

/** La fibra più economica che porta un segnale per L metri entro tau secondi: per ognuno dei due tipi il diametro minimo, poi il più economico. */
export function filoMinimo(L, tau, T = 298.15, K = N0) {
  const v = L / tau, du = Math.max(K.dMin, (v / (K.kU * fattoreT(T, K.TU, K.Q10))) ** 2 * UM), dm = Math.max(K.dMin, ((K.g * v) / (K.kM * fattoreT(T, K.TM, K.Q10))) * UM);
  const nuda = du <= K.dMax ? { d: du, mielina: false, costo: costoBit(L, du, false, T, K) } : null, avvolta = { d: dm, mielina: true, costo: costoBit(L, dm, true, T, K) };
  const b = !nuda || avvolta.costo < nuda.costo ? avvolta : nuda; return { ...b, v, nuda, avvolta };
}
/** Dove conviene la mielina. velocita: diametro dell'assone sopra il quale la fibra avvolta è più veloce (Rushton); costo: alla stessa velocità, sopra quale diametro
 *  dell'assone avvolto la mielina costa meno (bisezione in log v). */
export function incrocio(T = 298.15, K = N0) {
  const fu = fattoreT(T, K.TU, K.Q10), fm = fattoreT(T, K.TM, K.Q10), dv = ((K.g * K.kU * fu) / (K.kM * fm)) ** 2 * UM;
  const diff = (v) => { const du = (v / (K.kU * fu)) ** 2 * UM, dm = ((K.g * v) / (K.kM * fm)) * UM; return { r: costoBit(1, dm, true, T, K) - costoBit(1, du, false, T, K), du, dm }; };
  let lo = Math.log(1e-4), hi = Math.log(1e3); if (diff(Math.exp(lo)).r < 0 || diff(Math.exp(hi)).r > 0) return { velocita: dv, costo: null };
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (diff(Math.exp(m)).r > 0) lo = m; else hi = m; }
  const q = diff(Math.exp(lo)); return { velocita: dv, costo: { v: Math.exp(lo), dm: q.dm, du: q.du } };
}
/** Rushton 1951: v ∝ D·g·√(−ln g) a D fissato; il massimo è g = e^(−1/2). Restituisce il g migliore per bisezione aurea (controllo della formula). */
export function gOttimo() { let a = 0.05, b = 0.99; const f = (g) => -g * Math.sqrt(-Math.log(g)); for (let i = 0; i < 100; i++) { const c = b - (b - a) * 0.618, e = a + (b - a) * 0.618; if (f(c) < f(e)) b = e; else a = c; } return (a + b) / 2; }

/** Mediana geometrica (punto di Weber) con l'algoritmo di Weiszfeld, deterministico; correzione di Vardi e Zhang 2000 quando cade su un punto. */
export function weber(P, w, iter = 2000) {
  const n = P.length, k = P[0].length, W = w.reduce((a, b) => a + b, 0); let x = Array.from({ length: k }, (_, j) => P.reduce((a, p, i) => a + w[i] * p[j], 0) / W);
  for (let it = 0; it < iter; it++) { const num = new Array(k).fill(0); let den = 0, su = -1; const R = new Array(k).fill(0);
    for (let i = 0; i < n; i++) { const r = Math.hypot(...P[i].map((v, j) => v - x[j])); if (r < 1e-15) { su = i; continue; } den += w[i] / r; for (let j = 0; j < k; j++) { num[j] += (w[i] * P[i][j]) / r; R[j] += (w[i] * (P[i][j] - x[j])) / r; } }
    let y = num.map((v) => v / den); if (su >= 0) { const rn = Math.hypot(...R); if (rn <= w[su]) return x; const t = Math.min(1, w[su] / rn); y = y.map((v, j) => (1 - t) * v + t * x[j]); }
    const dx = Math.hypot(...y.map((v, j) => v - x[j])); x = y; if (dx < 1e-13 * (1 + Math.hypot(...x))) break; }
  return x;
}

/**
 * CONTROLLO (non costruisce il corpo): dato dove stanno sensi e muscoli, quanto costerebbe un centro solo nel punto di Weber contro un'integrazione
 * per ogni muscolo nel suo punto migliore (nessuna condivisione). sensi/muscoli: [{ p: [x,y,z] m, bit: bit/s }], muscolo.usa: indici dei sensi che gli servono (di suo tutti).
 * → { p, d, mielina, v, costo (ATP/s), diffuso (ATP/s), conviene, ritardo }
 */
export function centro({ sensi, muscoli, ritardoMax, T = 298.15 }, K = N0) {
  const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), usa = (m) => m.usa ?? sensi.map((_, i) => i), usati = [...new Set(muscoli.flatMap(usa))];
  const p = weber([...usati.map((i) => sensi[i].p), ...muscoli.map((m) => m.p)], [...usati.map((i) => sensi[i].bit), ...muscoli.map((m) => m.bit)]);
  let Lmax = 0; for (const m of muscoli) for (const i of usa(m)) Lmax = Math.max(Lmax, dist(sensi[i].p, p) + dist(p, m.p));
  const f = filoMinimo(Math.max(Lmax, 1e-9), ritardoMax - K.ritSinapsi, T, K), e = costoBit(1, f.d, f.mielina, T, K);
  const costo = e * (usati.reduce((a, i) => a + sensi[i].bit * dist(sensi[i].p, p), 0) + muscoli.reduce((a, m) => a + m.bit * dist(p, m.p), 0));
  let diffuso = 0; for (const m of muscoli) { const u = usa(m), x = weber([...u.map((i) => sensi[i].p), m.p], [...u.map((i) => sensi[i].bit), m.bit]); diffuso += e * (u.reduce((a, i) => a + sensi[i].bit * dist(sensi[i].p, x), 0) + m.bit * dist(x, m.p)); }
  return { p, d: f.d, mielina: f.mielina, v: f.v, costo, diffuso, conviene: costo < diffuso, ritardo: Lmax / velocita(f.d, f.mielina, T, K) + K.ritSinapsi };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// NASTRO: differenziazione automatica all'indietro. Ogni nodo ha al più due genitori con le loro derivate locali; il gradiente è esatto.
class Nastro {
  constructor() { this.n = 0; this.cap = 1 << 16; this.v = new Float64Array(this.cap); this.a = new Int32Array(this.cap); this.b = new Int32Array(this.cap); this.da = new Float64Array(this.cap); this.db = new Float64Array(this.cap); }
  nodo(v, a = -1, da = 0, b = -1, db = 0) {
    if (this.n === this.cap) { this.cap *= 2; for (const k of ['v', 'a', 'b', 'da', 'db']) { const o = this[k], z = new o.constructor(this.cap); z.set(o); this[k] = z; } }
    const i = this.n++; this.v[i] = v; this.a[i] = a; this.da[i] = da; this.b[i] = b; this.db[i] = db; return i;
  }
  k(x) { return this.nodo(x); }
  add(i, j) { return this.nodo(this.v[i] + this.v[j], i, 1, j, 1); }
  sub(i, j) { return this.nodo(this.v[i] - this.v[j], i, 1, j, -1); }
  mul(i, j) { const x = this.v[i], y = this.v[j]; return this.nodo(x * y, i, y, j, x); }
  div(i, j) { const y = this.v[j], q = this.v[i] / y; return this.nodo(q, i, 1 / y, j, -q / y); }
  axpy(i, j, c) { return this.nodo(this.v[i] + c * this.v[j], i, 1, j, c); } // i + c·j
  sc(i, c) { return this.nodo(c * this.v[i], i, c); }
  exp(i) { const e = Math.exp(this.v[i]); return this.nodo(e, i, e); }
  pow(i, p) { const x = this.v[i], y = x ** p; return this.nodo(y, i, x > 0 ? (p * y) / x : 0); }
  piu(i) { return this.v[i] > 0 ? this.nodo(this.v[i], i, 1) : this.nodo(0); } // (x)₊
  indietro(o) { const g = new Float64Array(this.n), A = this.a, B = this.b, DA = this.da, DB = this.db; g[o] = 1; for (let i = o; i >= 0; i--) { const gi = g[i]; if (gi === 0) continue; if (A[i] >= 0) g[A[i]] += gi * DA[i]; if (B[i] >= 0) g[B[i]] += gi * DB[i]; } return g; }
}

/** Percorso di una fibra da una cella a un'altra: il segmento fra i centri, diviso fra le celle che attraversa. Nella stessa cella: mezzo lato (SCELTA). */
function percorso(cel, trova, h, a, b) {
  if (a === b) return [[a], [h / 2]]; const pa = cel[a], pb = cel[b], L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]), M = Math.max(2, Math.ceil((4 * L) / h)), C = [], ell = [];
  for (let m = 0; m < M; m++) { const t = (m + 0.5) / M; let c = trova([0, 1, 2].map((j) => pa[j] + t * (pb[j] - pa[j]))); if (c < 0) c = t < 0.5 ? a : b; // fuori dal corpo (corpo non convesso): resta alla cella più vicina dei due capi (SCELTA)
    if (C.length && C[C.length - 1] === c) ell[ell.length - 1] += L / M; else { C.push(c); ell.push(L / M); } }
  return [C, ell];
}

/**
 * LA LEGGE. corpo: { h (m), celle: [[i, j, k]] interi, centro della cella = (i + ½)h }. segnali: { sensi: [{ c: cella, bit }], muscoli: [{ c, bit, periodo (s), usa?: pesi 0–1 per senso }] }.
 * → { N, rotte, valuta(campi, grad = true) } con campi = { q, d, mu, n? } Float64Array lunghi N:
 *   q quota di neuropilo della cella, d diametro delle fibre (m), mu quota di lunghezza avvolta di mielina, n quota di tessuto nervoso presente (se manca: quello che serve).
 *   valuta → { J (ATP/s), parti, nervo (quota richiesta per cella), ritardi, pi (sito di ogni muscolo), g: { q, d, mu, n } derivate esatte di J }.
 */
export function legge(corpo, segnali, o = {}) {
  const K = { ...N0, ...(o.K ?? {}) }, T = o.T ?? 298.15, h = corpo.h, V = h ** 3, cel = corpo.celle.map((c) => c.map((x) => (x + 0.5) * h)), N = cel.length, mappa = new Map();
  corpo.celle.forEach((c, i) => mappa.set(c.join(), i)); const trova = (p) => mappa.get(p.map((x) => Math.floor(x / h)).join()) ?? -1;
  const S = segnali.sensi, M = segnali.muscoli, nS = S.length, nM = M.length, W = M.map((m) => Float64Array.from(S, (_, s) => (m.usa ? m.usa[s] ?? 0 : 1)));
  const RS = [], RM = []; for (let s = 0; s < nS; s++) for (let c = 0; c < N; c++) RS.push(percorso(cel, trova, h, S[s].c, c)); for (let t = 0; t < nM; t++) for (let c = 0; c < N; c++) RM.push(percorso(cel, trova, h, M[t].c, c));
  const br = K.bitSpike * K.freq, rt = atpTessuto(T, K), dn = K.dNeuropilo, rNp = (atpRiposo(K) * PI * dn) / ((PI * dn * dn) / (4 * K.impacco)) + rt; // neuropilo: ATP/s per m³
  // sinapsi del comando di ogni muscolo: ogni suo assone riceve da ogni assone dei sensi che usa (volume) e ogni bit dei sensi passa una sinapsi (energia)
  const u = M.map((m, t) => (K.volSinapsi * (m.bit / br) * S.reduce((a, x, s) => a + (W[t][s] * x.bit) / br, 0))), uRif = Math.max(...u, 1e-30), Esin = K.atpBitSinapsi * M.reduce((a, m, t) => a + S.reduce((b, x, s) => b + W[t][s] * x.bit, 0), 0);
  // morbidezza della scelta del sito e prezzo del ritardo: costanti, dalla fibra di riferimento (dRif, senza mielina), uguali per ogni valutazione
  const eRif = perBit(K.dRif, 0, T, K).tot, lungo = (R) => R[1].reduce((a, x) => a + x, 0), Cr = M.map((m, t) => Float64Array.from({ length: N }, (_, c) => eRif * (m.bit * lungo(RM[t * N + c]) + S.reduce((a, x, s) => a + W[t][s] * x.bit * lungo(RS[s * N + c]), 0))));
  const Cmin = Cr.map((r) => Math.min(...r)), Th = Cr.map((r, t) => K.theta * (r.reduce((a, x) => a + x, 0) / N - Cmin[t]) || 1), Kt = Cmin.map((c) => K.prezzoRitardo * c), tmax = M.map((m) => K.fase * m.periodo);
  function valuta(campi, conGrad = true) {
    const Z = new Nastro(), Q = new Int32Array(N), D = new Int32Array(N), MU = new Int32Array(N), NN = campi.n ? new Int32Array(N) : null;
    for (let c = 0; c < N; c++) { Q[c] = Z.k(campi.q[c]); D[c] = Z.k(campi.d[c]); MU[c] = Z.k(campi.mu[c]); if (NN) NN[c] = Z.k(campi.n[c]); }
    // coefficienti locali di ogni cella con le loro derivate esatte rispetto a d e μ
    const e = new Int32Array(N), sp = new Int32Array(N), a = new Int32Array(N), rho = new Int32Array(N), tt = new Int32Array(N);
    for (let c = 0; c < N; c++) { const F = fibra(campi.d[c], campi.mu[c], T, K), Pt = F.P + rt * F.A, dPt = F.dP + rt * F.dA, mPt = F.mP + rt * F.mA;
      sp[c] = Z.nodo(F.E / K.bitSpike, D[c], F.dE / K.bitSpike, MU[c], F.mE / K.bitSpike); e[c] = Z.nodo(F.E / K.bitSpike + Pt / br, D[c], F.dE / K.bitSpike + dPt / br, MU[c], F.mE / K.bitSpike + mPt / br);
      a[c] = Z.nodo(F.A / br, D[c], F.dA / br, MU[c], F.mA / br); rho[c] = Z.nodo(Pt / F.A, D[c], (dPt * F.A - Pt * F.dA) / F.A ** 2, MU[c], (mPt * F.A - Pt * F.mA) / F.A ** 2); tt[c] = Z.nodo(F.t, D[c], F.dt, MU[c], F.mt); }
    const somma = (R, w) => { let x = Z.k(0); const [C, l] = R; for (let i = 0; i < C.length; i++) x = Z.axpy(x, w[C[i]], l[i]); return x; };
    const ES = RS.map((R) => somma(R, e)), EM = RM.map((R) => somma(R, e));
    // sito del comando di ogni muscolo: dove c'è neuropilo e la spesa del muscolo da solo è minore (morbido, Θ)
    // (si sottrae il minimo del momento come costante: si elide nella normalizzazione, il gradiente resta esatto)
    const PIt = []; for (let t = 0; t < nM; t++) { const w = new Int32Array(N), C = new Int32Array(N); let Zt = Z.k(0), cm = Infinity;
      for (let c = 0; c < N; c++) { let x = Z.sc(EM[t * N + c], M[t].bit); for (let s = 0; s < nS; s++) if (W[t][s]) x = Z.axpy(x, ES[s * N + c], W[t][s] * S[s].bit); C[c] = x; cm = Math.min(cm, Z.v[x]); }
      for (let c = 0; c < N; c++) { w[c] = Z.mul(Q[c], Z.exp(Z.sc(Z.axpy(C[c], Z.k(1), -cm), -1 / Th[t]))); Zt = Z.add(Zt, w[c]); } PIt.push(Array.from(w, (x) => Z.div(x, Zt))); }
    // ogni senso deve arrivare in ogni sito dove almeno un muscolo lo usa: 1 − Π(1 − π W). Qui si risparmia condividendo un sito.
    const L = Array.from({ length: N }, () => Z.k(0)), flussoS = new Int32Array(nS * N);
    for (let s = 0; s < nS; s++) for (let c = 0; c < N; c++) { let P = Z.k(1); for (let t = 0; t < nM; t++) if (W[t][s]) P = Z.mul(P, Z.axpy(Z.k(1), PIt[t][c], -W[t][s])); flussoS[s * N + c] = Z.sc(Z.axpy(Z.k(1), P, -1), S[s].bit); }
    const acc = (R, f) => { const [C, l] = R; for (let i = 0; i < C.length; i++) L[C[i]] = Z.axpy(L[C[i]], f, l[i]); };
    for (let s = 0; s < nS; s++) for (let c = 0; c < N; c++) acc(RS[s * N + c], flussoS[s * N + c]); for (let t = 0; t < nM; t++) for (let c = 0; c < N; c++) acc(RM[t * N + c], Z.sc(PIt[t][c], M[t].bit));
    // nervo richiesto in ogni cella (m³) e, se c'è un tessuto nervoso dato, quanta parte delle fibre vi trova posto (f); il resto viaggia nel tessuto a v0
    const vol = L.map((l, c) => Z.mul(a[c], l)), fit = new Int32Array(N); let Jsp = Z.k(0), Jri = Z.k(0), Jnp = Z.k(0), Jaf = Z.k(0);
    for (let c = 0; c < N; c++) { if (NN) { const x = Z.v[vol[c]] > 0 ? Z.div(Z.sc(NN[c], V), vol[c]) : Z.k(1); fit[c] = Z.v[x] >= 1 ? Z.k(1) : x; Jri = Z.add(Jri, Z.mul(rho[c], Z.sc(NN[c], V))); } else { fit[c] = Z.k(1); Jri = Z.add(Jri, Z.mul(rho[c], vol[c])); }
      Jsp = Z.add(Jsp, Z.mul(Z.mul(sp[c], L[c]), fit[c])); }
    const tq = Array.from({ length: N }, (_, c) => (NN ? Z.axpy(Z.mul(fit[c], Z.axpy(tt[c], Z.k(1), -1 / K.v0)), Z.k(1), 1 / K.v0) : tt[c]));
    for (let c = 0; c < N; c++) { let U = Z.k(0); for (let t = 0; t < nM; t++) U = Z.axpy(U, PIt[t][c], u[t]); Jnp = Z.axpy(Jnp, Q[c], rNp * V); const x = Z.piu(Z.axpy(U, Q[c], -V)); Jaf = Z.axpy(Jaf, Z.mul(x, x), (K.prezzoAffollato * rNp) / uRif); }
    // ritardi: il senso più lento (massimo morbido, p) fino al sito, una sinapsi, poi il comando fino al muscolo; media sui siti con π
    const TS = RS.map((R) => somma(R, tq)), TM = RM.map((R) => somma(R, tq)), rit = []; let Jt = Z.k(0);
    for (let t = 0; t < nM; t++) { let tau = Z.k(0); const sw = W[t].reduce((x, y) => x + y, 0);
      for (let c = 0; c < N; c++) { let m = Z.k(0); for (let s = 0; s < nS; s++) if (W[t][s]) m = Z.axpy(m, Z.pow(TS[s * N + c], K.pMax), W[t][s] / sw); const tc = Z.add(Z.axpy(Z.pow(m, 1 / K.pMax), Z.k(1), K.ritSinapsi), TM[t * N + c]); tau = Z.add(tau, Z.mul(PIt[t][c], tc)); }
      rit.push(tau); const x = Z.piu(Z.axpy(Z.sc(tau, 1 / tmax[t]), Z.k(1), -1)); Jt = Z.axpy(Jt, Z.mul(x, x), Kt[t]); }
    const J = Z.add(Z.add(Z.add(Jsp, Jri), Z.add(Jnp, Jaf)), Jt), out = { J: Z.v[J] + Esin, parti: { picchi: Z.v[Jsp], riposo: Z.v[Jri], neuropilo: Z.v[Jnp], affollato: Z.v[Jaf], sinapsi: Esin, ritardo: Z.v[Jt] },
      nervo: Float64Array.from(vol, (x) => Z.v[x] / V), filo: Float64Array.from(L, (x) => Z.v[x]), ritardi: rit.map((x) => Z.v[x]), ritardoMax: tmax, pi: PIt.map((r) => Float64Array.from(r, (x) => Z.v[x])), nodi: Z.n };
    if (conGrad) { const G = Z.indietro(J), pr = (I) => Float64Array.from(I, (i) => G[i]); out.g = { q: pr(Q), d: pr(D), mu: pr(MU), n: NN ? pr(NN) : null }; }
    return out;
  }
  return { N, celle: cel, rotte: { RS, RM }, valuta, K };
}

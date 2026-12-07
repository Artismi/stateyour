// genoma.js — IL GENOMA EMERGENTE DELLE SPECIE DI UN LUOGO, sull'albero della vita (dossier 17, passo 4).
// Nessun «gene della massa» e nessuna distribuzione di taglie scritta: il genoma di una specie è quello del nodo dell'albero
// da cui si stacca più una correzione a media nulla che cresce col tempo del ramo (la regola del progetto, figlio = padre +
// correzione), il fenotipo è una lettura poligenica del genoma fissata una volta per pianeta (la «mappa dello sviluppo»), e
// la fisica seleziona: una stirpe fuori dai limiti del luogo (pavimento termico, tetto di Burness) non è vitale.
//
// ALBERO: il processo puntuale coalescente di albero_vita.js (Lambert e Stadler 2013). Le specie stanno in fila; la
// profondità H_j del nodo fra j−1 e j ha la legge del processo (quantile dell'albero, per indirizzo). La stirpe di j si
// stacca alla profondità H_j da quella della specie i* = max{ i < j : H_i ≥ H_j } (con H_0 = T, la radice): è la stirpe
// che esiste ancora a quella profondità. Costruzione sequenziale, O(S²) al più: S sono le specie del luogo (decine–centinaia).
// GENOMA: moto browniano in G dimensioni lungo i rami (varianza σ²·tempo per gene). Il valore in un punto interno di una
// stirpe già costruita è il PONTE browniano fra i due punti noti più vicini (esatto e deterministico, dalla serie del punto).
// FENOTIPO: log10 M = log10 M_fondatore + w·(G − G_radice), con w un vettore unitario estratto per pianeta (la mappa).
// Con |w| = 1 la varianza di log10 M lungo l'albero è σ²·t: è il modello cladogenetico di Clauset ed Erwin 2008 (Science
// 321, 399 [R]) — fondatore piccolo vicino al muro inferiore, diffusione del log-massa, selezione ai limiti.
// PARAMETRI DA LEGGERE (Clauset ed Erwin 2008 e Alroy 1998 per la diffusione della massa nei mammiferi): σ, il passo del
// log10-massa per √Ma, e la massa del fondatore; qui dichiarati come SCELTI.
import { serie } from '../camera/eredita.js';
import { logEsatto, cosGiro } from '../camera/eventi.js';
import { alberoVita } from '../camera/albero_vita.js';

// MODELLO CLADOGENETICO MISURATO (Clauset ed Erwin 2008, Science 321, 399; arXiv:0901.0251, testo e codice dell'appendice
// [V]): a ogni speciazione la massa del discendente è x_D = λ·x_A, ln λ ~ N(μ(x_A), σ²), σ = 0,63; μ = δ = 0,04 (regola di
// Cope: +4,1% per speciazione, stimata su 1106 coppie antenato–discendente di mammiferi nordamericani) sopra 10^1,30 g, e
// sotto μ = −(c₁/c₂)·log₁₀x + c₁ + δ con c₁ = 0,33, c₂ = 1,30 (la spinta più forte dei piccoli); muro inferiore x_min ≈ 2 g
// (qui: il pavimento termico del luogo, che sulla Terra dà 1,3 g); rischio d'estinzione per evento β·x^ρ, β = 1/5000,
// ρ = 0,025; fondatore x₀ = 40 g; vita media di una specie ν = 1,6 Ma. La massa cambia SOLO alle speciazioni.
// SUL NOSTRO ALBERO: lungo un ramo le speciazioni (comprese quelle i cui fratelli si sono estinti) sono un processo di Poisson
// di ritmo 1/ν; a ognuna il genoma fa un passo: lungo la direzione w della mappa dello sviluppo di (μ + σ·z)/ln 10, cioè la
// massa letta dal genoma cambia esattamente come nel modello, e nelle direzioni ortogonali con lo stesso σ (gli altri
// tratti). Il valore di una stirpe a una profondità interna è quello dopo l'ultima speciazione sopra di essa (esatto: a
// gradini). Approssimazione dichiarata: le speciazioni sui rami ricostruiti seguono il ritmo 1/ν.
export const CLAUSET = Object.freeze({ sigma: 0.63, delta: 0.04, c1: 0.33, c2: 1.30, beta: 1 / 5000, rho: 0.025, fondatore: 0.040, vita: 1.6 });
export const SCELTI = Object.freeze({ geni: 8 });

const normale = (u, k) => Math.sqrt(-2 * logEsatto(1 - u(2 * k))) * cosGiro(u(2 * k + 1));
const vettore = (indirizzo, nome, G) => { const u = serie(indirizzo, `vita/genoma/${nome}`); return Float64Array.from({ length: G }, (_, i) => normale(u, i)); };

/** La mappa dello sviluppo del pianeta: un vettore unitario w (per la lettura poligenica del log-massa). */
export function mappaSviluppo(pianeta, G = SCELTI.geni) {
  const v = vettore(pianeta, 'mappa massa', G); let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n); return v.map((x) => x / n);
}

/**
 * Le stirpi di un gruppo nel luogo: genomi e masse di S0 specie candidate sull'albero, poi la selezione fisica.
 * o = { indirizzo, pianeta, T (Ma, età della radice del gruppo), Mmin, Mmax (kg, limiti fisici del luogo), S0 (candidate) }
 * → { specie: [{ j, H, genoma, massa, vitale }], vitali: [indici] }
 */
export function stirpi({ indirizzo, pianeta, T, Mmin, Mmax, S0, G = SCELTI.geni, modello = CLAUSET }) {
  const albero = alberoVita(`${indirizzo}/albero`, { T }), uH = serie(indirizzo, 'vita/genoma/profondita');
  const H = [T]; for (let j = 1; j < S0; j++) H.push(albero.quantile(Math.min(1 - 1e-12, uH(j))));
  const w = mappaSviluppo(pianeta, G), g0 = new Float64Array(G), C = modello, LN10 = Math.LN10;
  const x0 = Math.max(C.fondatore, Mmin); // il fondatore (40 g) non sotto il muro del luogo
  const lw = (g) => { let s = 0; for (let k = 0; k < G; k++) s += w[k] * g[k]; return s; }, massaDi = (g) => x0 * Math.pow(10, lw(g));
  const mu = (x) => { const lg = Math.log10(x * 1000); return lg < C.c2 ? (-C.c1 / C.c2) * lg + C.c1 + C.delta : C.delta; }; // x in kg, formula in g
  // ogni stirpe: gradini [{ h, g }] dall'attacco (h grande) alla foglia (h = 0), h decrescente; viva fino alla foglia?
  const linee = [], specie = [];
  const valoreIn = (i, h) => { const L = linee[i]; let g = L[0].g; for (const p of L) { if (p.h >= h) g = p.g; else break; } return g; };
  for (let j = 0; j < S0; j++) {
    const nome = `${indirizzo}/stirpe ${j}`, u = serie(nome, 'vita/genoma/speciazioni');
    let hA, g;
    if (j === 0) { hA = T; g = g0; } else { let i = j - 1; while (i > 0 && H[i] < H[j]) i--; hA = H[j]; g = valoreIn(i, hA); }
    const L = [{ h: hA, g }]; let h = hA, k = 0, vitale = true;
    for (;;) { // prossima speciazione: tempo esponenziale di media ν (Ma)
      h -= -C.vita * logEsatto(1 - u(k++)); if (h <= 0) break;
      const x = massaDi(g), z = Math.sqrt(-2 * logEsatto(1 - u(k++))) * cosGiro(u(k++)), passo = (mu(x) + C.sigma * z) / LN10;
      const g2 = Float64Array.from(g); for (let q = 0; q < G; q++) g2[q] += w[q] * passo; // la massa: esattamente il passo del modello
      // tratti ortogonali: rumore isotropo proiettato fuori da w, stesso σ
      const zo = Float64Array.from({ length: G }, () => Math.sqrt(-2 * logEsatto(1 - u(k++))) * cosGiro(u(k++))); let pz = 0; for (let q = 0; q < G; q++) pz += zo[q] * w[q];
      for (let q = 0; q < G; q++) g2[q] += (C.sigma / LN10) * (zo[q] - pz * w[q]);
      g = g2; L.push({ h, g });
      const x2 = massaDi(g); if (x2 < Mmin || x2 > Mmax || u(k++) < C.beta * Math.pow(x2 * 1000, C.rho)) { vitale = false; break; } // muro, tetto, estinzione
    }
    linee.push(L); const massa = massaDi(g);
    specie.push({ j, H: H[j], genoma: g, massa, vitale: vitale && massa >= Mmin && massa <= Mmax });
  }
  return { specie, vitali: specie.filter((s) => s.vitale).map((s) => s.j), albero: { T, attese: albero.attese } };
}

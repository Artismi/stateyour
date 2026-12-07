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

export const SCELTI = Object.freeze({
  geni: 8, // dimensione del genoma ridotto (la lettura poligenica rende il risultato indipendente da G per |w| = 1)
  sigma: 0.08, // log10(M) per √Ma [SCELTO: da Clauset ed Erwin 2008 / Alroy 1998, da leggere]
  fondatore: 3, // il fondatore pesa 3 volte la massa minima (vicino al muro, come in Clauset ed Erwin) [SCELTO]
});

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
export function stirpi({ indirizzo, pianeta, T, Mmin, Mmax, S0, sigma = SCELTI.sigma, G = SCELTI.geni }) {
  const albero = alberoVita(`${indirizzo}/albero`, { T }), uH = serie(indirizzo, 'vita/genoma/profondita');
  const H = [T]; for (let j = 1; j < S0; j++) H.push(albero.quantile(Math.min(1 - 1e-12, uH(j))));
  const w = mappaSviluppo(pianeta, G), g0 = new Float64Array(G), M0 = SCELTI.fondatore * Mmin;
  // ogni stirpe: punti noti [{ h (profondità), g }] ordinati per h crescente (h = 0 la foglia, h = H_j il punto d'attacco)
  const linee = [], specie = [];
  const valoreIn = (i, h, nome) => { // ponte browniano sulla stirpe i alla profondità h (inserisce il punto)
    const L = linee[i]; let a = 0; while (a + 1 < L.length && L[a + 1].h <= h) a++;
    if (L[a].h === h) return L[a].g;
    const b = a + 1, lo = L[a], hi = L[b], f = (h - lo.h) / (hi.h - lo.h), var_ = sigma * sigma * (h - lo.h) * (hi.h - h) / (hi.h - lo.h), z = vettore(nome, 'ponte', G);
    const g = lo.g.map((x, k) => x + f * (hi.g[k] - x) + Math.sqrt(var_) * z[k]); L.splice(b, 0, { h, g }); return g;
  };
  for (let j = 0; j < S0; j++) {
    const nome = `${indirizzo}/stirpe ${j}`;
    let attacco, hA;
    if (j === 0) { attacco = g0; hA = T; }
    else { let i = j - 1; while (i > 0 && H[i] < H[j]) i--; hA = H[j]; attacco = valoreIn(i, hA, `${nome}/attacco`); } // la stirpe che esiste ancora a quella profondità
    const z = vettore(nome, 'ramo', G), foglia = attacco.map((x, k) => x + sigma * Math.sqrt(hA) * z[k]);
    linee.push([{ h: 0, g: foglia }, { h: hA, g: attacco }]);
    let lw = 0; for (let k = 0; k < G; k++) lw += w[k] * (foglia[k] - g0[k]);
    const massa = M0 * Math.pow(10, lw), vitale = massa >= Mmin && massa <= Mmax;
    specie.push({ j, H: H[j], genoma: foglia, massa, vitale });
  }
  return { specie, vitali: specie.filter((s) => s.vitale).map((s) => s.j), albero: { T, attese: albero.attese } };
}

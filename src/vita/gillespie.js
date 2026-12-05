// gillespie.js — LA CHIMICA A POCHI ESEMPLARI, deterministica per indirizzo. Dossier: research_notes/Vita/1_rete_raf_gillespie.md.
//
// REGIME C (a finestre). Algoritmo diretto di Gillespie (1977, J. Phys. Chem. 81, 2340): con le propensioni a_j(x) e
// a₀ = Σ a_j, il prossimo evento arriva dopo τ = ln(1/u₁)/a₀ ed è la reazione μ con Σ_{j<μ} a_j < u₂·a₀ ≤ Σ_{j≤μ} a_j.
// È esatto per la master equation chimica. PROPENSIONI (Gillespie 1976, J. Comput. Phys. 22, 403; azione di massa nel
// volume V): ∅ → … : k·N_A·V; A → … : k·x_A; A + B → … : k·x_A·x_B/(N_A·V); A + A → … : k·x_A·(x_A − 1)/(N_A·V);
// con k in 1/s o L/(mol·s) e V in litri. Ordine superiore: non serve (la rete ha solo reazioni d'ordine ≤ 2).
// DETERMINISMO: l'evento e-esimo della finestra usa le estrazioni 2e e 2e+1 di serie(indirizzo, 'vita/gillespie/' + nome):
// un contatore (Threefry), senza stato. Le propensioni si sommano in ordine d'indice; il logaritmo è logEsatto di
// eventi.js (solo somme, prodotti e divisioni: gli stessi bit ovunque). Lo stesso indirizzo dà la stessa traiettoria.
// REGIME B. Una rete lineare aperta (ordini 0 e 1) e più in generale una rete bilanciata nei complessi ha come
// distribuzione stazionaria il prodotto di Poisson delle concentrazioni d'equilibrio (Anderson, Craciun e Kurtz 2010,
// Bull. Math. Biol. 72, 1947; per le lineari Jahnke e Huisinga 2007, J. Math. Biol. 54, 1). Lì lo stato all'inizio di una
// finestra non si simula: si estrae (poisson, qui sotto).
import { serie } from '../camera/eredita.js';
import { logEsatto } from '../camera/eventi.js';

export const N_A = 6.02214076e23; // mol⁻¹, esatto (SI 2019)
const LN2 = 0.6931471805599453, LN2_ALTO = 6.93147180369123816490e-01, LN2_BASSO = 1.90821492927058770002e-10; // (le due parti di fdlibm)
/** e^x con le sole operazioni esatte di IEEE 754: x = m·ln2 + r (riduzione di Cody e Waite), |r| ≤ ln2/2, serie di Taylor fino a r¹⁸ (resto < 10⁻¹⁹). */
export function expEsatto(x) {
  if (x !== x) return NaN; if (x > 709.7) return Infinity; if (x < -745.2) return 0;
  const m = Math.round(x / LN2), r = (x - m * LN2_ALTO) - m * LN2_BASSO; let s = 1; // (Cody e Waite 1980: m·LN2_ALTO è esatto)
  for (let k = 18; k >= 1; k--) s = 1 + (s * r) / k;
  let p = s, e = m; while (e > 0) { const q = Math.min(e, 1000); p *= 2 ** q; e -= q; } while (e < 0) { const q = Math.min(-e, 1000); p /= 2 ** q; e += q; }
  return p;
}

/** Propensione della reazione { reagenti: [indici], k } nello stato x (esemplari) e nel volume V (L). */
export function propensione(r, x, V) {
  const NV = N_A * V, a = r.reagenti;
  if (a.length === 0) return r.k * NV;
  if (a.length === 1) return r.k * x[a[0]];
  if (a.length === 2) return a[0] === a[1] ? (r.k * x[a[0]] * (x[a[0]] - 1)) / NV : (r.k * x[a[0]] * x[a[1]]) / NV;
  throw new RangeError('gillespie: ordine > 2');
}

/**
 * Una finestra di Gillespie. rete = { reazioni: [{ reagenti: [indici], prodotti: [indici], k }] }, x0: esemplari iniziali,
 * V (L), durata (s), indirizzo e nome della serie. → { x (alla fine), eventi, t (= durata), traccia? }
 * opzioni.istanti: tempi (crescenti, in [0, durata]) a cui fotografare lo stato → traccia: [x a ciascun istante].
 */
export function finestra(rete, x0, { V, durata, indirizzo, nome = '', istanti = null, massimoEventi = 1e8 } = {}) {
  const u = serie(indirizzo, 'vita/gillespie/' + nome), R_ = rete.reazioni, x = Int32Array.from(x0), a = new Float64Array(R_.length), traccia = istanti ? [] : null;
  let t = 0, e = 0, q = 0;
  for (;;) {
    let a0 = 0; for (let j = 0; j < R_.length; j++) { a[j] = propensione(R_[j], x, V); a0 += a[j]; }
    const tau = a0 > 0 ? -logEsatto(1 - u(2 * e)) / a0 : Infinity;
    while (istanti && q < istanti.length && istanti[q] < t + tau) { traccia.push(Array.from(x)); q++; }
    if (t + tau > durata || e >= massimoEventi) break;
    t += tau; const soglia = u(2 * e + 1) * a0; let mu = 0, s = a[0]; while (s <= soglia && mu < R_.length - 1) s += a[++mu];
    for (const i of R_[mu].reagenti) x[i]--; for (const i of R_[mu].prodotti) x[i]++; e++;
  }
  while (istanti && q < istanti.length) { traccia.push(Array.from(x)); q++; }
  return { x: Array.from(x), eventi: e, t: durata, traccia };
}

// ---------- estrazione di Poisson deterministica (regime B)
// λ < 10: inversione della cumulata (Knuth, TAOCP 2, §3.4.1). λ ≥ 10: PTRS, rigetto trasformato di Hörmann (1993,
// Insurance Math. Econ. 12, 39), esatto, con la sua accettazione veloce; ln k! con la serie di Stirling (k ≥ 10, errore
// < 10⁻¹²) o la tavola. Le estrazioni sono la serie (indirizzo, 'vita/poisson/' + nome) da k0 in avanti, due per tentativo.
const LNFATT = (() => { const v = [0]; for (let k = 1; k < 10; k++) v.push(v[k - 1] + logEsatto(k)); return v; })();
const lnFatt = (k) => k < 10 ? LNFATT[k] : (k + 0.5) * logEsatto(k + 1) - (k + 1) + 0.9189385332046728 + 1 / (12 * (k + 1)) - 1 / (360 * (k + 1) ** 3) + 1 / (1260 * (k + 1) ** 5);
export function poisson(lambda, indirizzo, nome = '') {
  const u = serie(indirizzo, 'vita/poisson/' + nome);
  if (!(lambda > 0)) return 0;
  if (lambda < 10) { let k = 0, p = expEsatto(-lambda), s = p; const v = u(0); while (v >= s && k < 1000) { k++; p *= lambda / k; s += p; } return k; }
  const sl = Math.sqrt(lambda), ll = logEsatto(lambda), b = 0.931 + 2.53 * sl, a = -0.059 + 0.02483 * b, ia = 1.1239 + 1.1328 / (b - 3.4), vr = 0.9277 - 3.6224 / (b - 2);
  for (let i = 0; ; i += 2) {
    const U = u(i) - 0.5, V = u(i + 1), us = 0.5 - Math.abs(U), k = Math.floor((2 * a / us + b) * U + lambda + 0.43);
    if (us >= 0.07 && V <= vr) return k;
    if (k < 0 || (us < 0.013 && V > us)) continue;
    if (logEsatto(V) + logEsatto(ia) - logEsatto(a / (us * us) + b) <= -lambda + k * ll - lnFatt(k)) return k;
  }
}

/** Lo stato stazionario di una rete bilanciata nei complessi: esemplari ~ Poisson(c_i·N_A·V) indipendenti. */
export function campioneStazionario(cEq, V, indirizzo, nome = '') {
  return cEq.map((c, i) => poisson(c * N_A * V, indirizzo, `${nome}/${i}`));
}

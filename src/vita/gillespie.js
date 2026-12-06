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

// ---------- il volume: l'acqua del luogo che si guarda
// Il volume della master equation non è un numero scelto: è l'acqua dentro il cubo di lato «lato» (m) che bagno_luogo.js
// mette in scena all'indirizzo (luogoDelModello: le fasi con la loro frazione di volume; in roccia, porosità × saturazione).
// Cambia con lo zoom come deve (regola 4): a 1 µm di lato e porosità 0,1 sono 10⁻¹⁶ L, e 1 nmol/L vi fa 0,06 esemplari.
/** Litri di liquido nel luogo { lato (m), fasi: [{ stato, volume }] } di luogoDelModello. */
export const volumeLiquido = (luogo) => luogo.fasi.reduce((s, f) => s + (f.stato === 'liquido' ? f.volume : 0), 0) * luogo.lato ** 3 * 1000;

// ---------- l'ibrido: le specie abbondanti continue, le rare discrete (Haseltine e Rawlings 2002, J. Chem. Phys. 117, 6959)
// È la regola 2 portata nella chimica: sotto la soglia di esemplari ogni molecola conta da sola, sopra resta il continuo.
// PARTIZIONE (lo spirito di Haseltine e Rawlings: è veloce una reazione che nella finestra scatta moltissime volte, e le
// sue fluttuazioni relative, 1/√N, sono trascurabili): su uno «stato di scala» in cui ogni specie continua conta
// max(x0, soglia) esemplari, una reazione è VELOCE se tutti i suoi reagenti sono continui e a_j·durata ≥ soglia; i suoi
// prodotti diventano continui; si ripete fino al punto fisso. Le veloci sono un'equazione differenziale (azione di
// massa nelle stesse propensioni); le altre sono LENTE e restano eventi di Gillespie, con le propensioni che cambiano col
// continuo: il prossimo evento scatta quando ∫a₀ dt raggiunge −ln(1 − u) (Haseltine e Rawlings, eq. 13), con
// l'integrale ai trapezi sul passo. Senza reazioni veloci si torna a finestra() (Gillespie esatto).
// La soglia NON è una legge: è una scelta di precisione, come il pixel (la prova controlla che il risultato coincida con
// Gillespie esatto entro l'errore statistico).
// PASSO: RK4 con h tale che k_eff·h ≤ 0,05 per la reazione veloce più rapida (errore locale ~ (k·h)⁵/120 < 3·10⁻⁹) e
// a₀(lente)·h ≤ 0,05 sullo stato di scala; un evento lento scatta alla fine del passo in cui cade (errore O(h) sul suo istante).
// DETERMINISMO: solo somme, prodotti e divisioni, in ordine fisso; le estrazioni dalla stessa serie di finestra().
export function finestraIbrida(rete, x0, { V, durata, indirizzo, nome = '', soglia = 1e4, istanti = null, kh = 0.05 } = {}) {
  const u = serie(indirizzo, 'vita/gillespie ibrido/' + nome), R_ = rete.reazioni, n = x0.length, x = Float64Array.from(x0), traccia = istanti ? [] : null;
  const continua = Array.from(x0, (v) => v >= soglia), veloce = R_.map(() => false), scala = () => Float64Array.from(x0, (v, i) => (continua[i] ? Math.max(v, soglia) : v));
  for (let cambia = true; cambia; ) { cambia = false; const xs = scala();
    R_.forEach((r, j) => { if (veloce[j] || !r.reagenti.length || !r.reagenti.every((i) => continua[i]) || propensione(r, xs, V) * durata < soglia) return;
      veloce[j] = true; cambia = true; for (const i of r.prodotti) continua[i] = true; }); }
  const F = [], L = []; R_.forEach((r, j) => (veloce[j] ? F : L).push(r));
  if (!F.length) return { ...finestra(rete, x0, { V, durata, indirizzo, nome, istanti }), passi: 0, continue: continua };
  const deriva = (y, d) => { d.fill(0); for (const r of F) { const a = propensione(r, y, V); for (const i of r.reagenti) d[i] -= a; for (const i of r.prodotti) d[i] += a; } };
  const a0lente = (y) => { let s = 0; for (const r of L) s += propensione(r, y, V); return s; };
  // il passo: dalla velocità relativa più alta delle veloci (k_eff = a/x del reagente più scarso) e dalle lente, sullo stato di scala
  const xs = scala(); let keff = 0; for (const r of F) { const a = propensione(r, xs, V), m = Math.min(...r.reagenti.map((i) => xs[i])); if (m > 0) keff = Math.max(keff, a / m); }
  let aL = 0; for (const r of L) aL += propensione(r, xs, V);
  const passi = Math.max(1, Math.ceil((durata * Math.max(keff, aL)) / kh)), h = durata / passi;
  const k1 = new Float64Array(n), k2 = new Float64Array(n), k3 = new Float64Array(n), k4 = new Float64Array(n), y = new Float64Array(n);
  let e = 0, bersaglio = -logEsatto(1 - u(0)), acc = 0, q = 0;
  for (let p = 0; p < passi; p++) {
    const t = p * h, s0 = a0lente(x);
    while (istanti && q < istanti.length && istanti[q] < t + h) { traccia.push(Array.from(x)); q++; }
    if (F.length) { deriva(x, k1); for (let i = 0; i < n; i++) y[i] = x[i] + 0.5 * h * k1[i]; deriva(y, k2); for (let i = 0; i < n; i++) y[i] = x[i] + 0.5 * h * k2[i]; deriva(y, k3);
      for (let i = 0; i < n; i++) y[i] = x[i] + h * k3[i]; deriva(y, k4); for (let i = 0; i < n; i++) x[i] += (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]); }
    acc += 0.5 * h * (s0 + a0lente(x));
    while (L.length && acc >= bersaglio) { // un evento lento: quale, con le propensioni a fine passo
      acc -= bersaglio; const a = L.map((r) => propensione(r, x, V)), a0 = a.reduce((s, v) => s + v, 0); if (!(a0 > 0)) break;
      const soglia_ = u(2 * e + 1) * a0; let mu = 0, s = a[0]; while (s <= soglia_ && mu < L.length - 1) s += a[++mu];
      for (const i of L[mu].reagenti) x[i]--; for (const i of L[mu].prodotti) x[i]++; e++; bersaglio = -logEsatto(1 - u(2 * e));
    }
  }
  while (istanti && q < istanti.length) { traccia.push(Array.from(x)); q++; }
  return { x: Array.from(x), eventi: e, passi, t: durata, traccia, continue: continua };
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

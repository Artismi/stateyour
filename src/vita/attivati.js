// attivati.js — POLIMERIZZAZIONE DA MONOMERI ATTIVATI (via lontano dall'equilibrio). Dossier: research_notes/Vita/3b_polimeri_attivati.md.
//
// Lotto chiuso di monomero attivato (fosfoimidazolide, 2-MeImpG) M₀: idrolisi k_h, dimerizzazione k₂, elongazione k_n:
//   dM/dt = −k_h·M − 2k₂·M² − k_n·M·C,  dC/dt = k₂·M²  (campo medio; k₃, k₄ presi = k_n: semplificazione dichiarata).
// Adimensionale: s = k_h·t, m = M/M₀, u = k₂M₀/k_h, r = k_n/k₂ → la distribuzione finale dipende solo da (u, r).
// Ogni catena nata in s riceve Poisson(τ_∞ − τ(s)) aggiunte, τ = r·u∫m: c_{2+j}/M₀ = ∫ u·m²·Pois(j; Λ(s)) ds (esatto nel campo medio).
// Parametri misurati (Kanavarioti, Chang, Alberas 1990, J. Mol. Evol. 31, 470; Kanavarioti, Bernasconi, Alberas 1992, NASA N92-13667):
//   r = 200 su stampo/superficie, costante fra 6 e 37 °C; concentrazione limite c_lim = 1,7 mM (37 °C), 0,36 mM (1 °C).
//   c_lim = u*/(k₂/k_h) con u* dal modello ⇒ u(T) = M₀·u*/c_lim(T), c_lim con Arrhenius sui due punti (ΔE ≈ 30 kJ/mol).
// Funzione pura di (u, r): nessun numero casuale (regime B, prodotto finale del lotto).
import { N_A } from './gillespie.js';
import { R, L_REPLICATORE } from './polimeri.js';

export const R_STAMPO = 200; // k_n/k₂ su stampo (Kanavarioti et al. 1992)
export const C_LIM = [[274.15, 0.36e-3], [310.15, 1.7e-3]]; // [K, M] (Kanavarioti et al. 1990)
export const DE_LIM = (R * Math.log(C_LIM[1][1] / C_LIM[0][1])) / (1 / C_LIM[0][0] - 1 / C_LIM[1][0]); // J/mol, E_h − E₂

/** Concentrazione limite misurata, Arrhenius sui due punti (estrapolazione fuori da 1–37 °C). */
export const concentrazioneLimite = (T) => C_LIM[1][1] * Math.exp((-DE_LIM / R) * (1 / T - 1 / C_LIM[1][0]));

const logFatt = [0];
const lf = (j) => { while (logFatt.length <= j) logFatt.push(logFatt[logFatt.length - 1] + Math.log(logFatt.length)); return logFatt[j]; };
const pois = (j, L) => (L <= 0 ? (j === 0 ? 1 : 0) : Math.exp(j * Math.log(L) - L - lf(j)));

/**
 * Distribuzione finale del lotto. → { c: Float64Array (c[n]/M₀, n ≥ 2), idrolizzato (frazione di M₀), tauInf }
 * passo: scala del passo in s (si divide per la velocità locale).
 */
export function lotto(u, r, passo = 2e-3) {
  // passata 1: traiettoria (s, m, τ) con RK4 a passo deterministico
  const S = [0], Mv = [1], Tv = [0];
  let m = 1, C = 0, tau = 0, s = 0, idr = 0;
  const f = (m, C) => [-m - 2 * u * m * m - r * u * m * C, u * m * m, r * u * m];
  while (m > 1e-14) {
    const h = passo / (1 + 2 * u * m + r * u * (C + m));
    const k1 = f(m, C), k2 = f(m + (h / 2) * k1[0], C + (h / 2) * k1[1]), k3 = f(m + (h / 2) * k2[0], C + (h / 2) * k2[1]), k4 = f(m + h * k3[0], C + h * k3[1]);
    const mn = m + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    C += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); tau += (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
    idr += (h / 2) * (m + mn); m = mn; s += h; S.push(s); Mv.push(m); Tv.push(tau);
  }
  // passata 2: lunghezze, trapezi su u·m²·Pois(j; τ_∞ − τ)
  const J = Math.ceil(tau + 12 * Math.sqrt(tau) + 40), c = new Float64Array(J + 3);
  let prec = null;
  for (let i = 0; i < S.length; i++) {
    const L = tau - Tv[i], w = u * Mv[i] * Mv[i], cur = new Float64Array(J + 1);
    for (let j = 0; j <= J; j++) cur[j] = w * pois(j, L);
    if (prec) { const h = S[i] - S[i - 1]; for (let j = 0; j <= J; j++) c[j + 2] += (h / 2) * (cur[j] + prec[j]); }
    prec = cur;
  }
  return { c, idrolizzato: idr, tauInf: tau };
}

/** Forma chiusa nel limite diluito: c_{2+j}/M₀ = (u/Λ²)(j+1)P(j+2, Λ), Λ = r·u. */
export function lottoDiluito(u, r, n) {
  const L = r * u, j = n - 2, k = j + 2;
  let P = 0, t = Math.exp(k * Math.log(L) - L - lf(k)); // serie e^{−L} Σ_{i≥k} L^i/i!
  for (let i = k; i < k + 200 && t > 1e-30 * P; i++) { P += t; t *= L / (i + 1); }
  return (u / (L * L)) * (j + 1) * P;
}

/** u* che pareggia idrolisi e incorporazione (definizione di c_lim), con r = R_STAMPO; bisezione in log u. */
let uStella = null;
export function uPareggio() {
  if (uStella !== null) return uStella;
  let a = Math.log(1e-4), b = Math.log(1e2);
  for (let i = 0; i < 50; i++) { const x = (a + b) / 2; if (lotto(Math.exp(x), R_STAMPO, 1e-2).idrolizzato > 0.5) a = x; else b = x; }
  return (uStella = Math.exp((a + b) / 2));
}

/** u del luogo: M₀ (mol/L di monomero attivato) e T. */
export const uLuogo = (M0, T) => (M0 * uPareggio()) / concentrazioneLimite(T);

/**
 * Ramo dell'abiogenesi per la via attivata (stessa chiave e stesso peso ignoto di polimeri.js).
 * luogo: { indirizzo, V (L), M0 (mol/L di monomero ATTIVATO; 0 se il luogo non ha sorgente d'attivazione), T, stampo (bool) }
 */
export function abiogenesiAttivata(luogo, rami = null) {
  const evento = `${luogo.indirizzo}/vita/abiogenesi`, esito = (rami?.[evento] ?? 0) | 0;
  let catene = 0;
  if (luogo.M0 > 0) {
    const { c } = lotto(uLuogo(luogo.M0, luogo.T), luogo.stampo ? R_STAMPO : 1);
    let f = 0; for (let n = L_REPLICATORE; n < c.length; n++) f += c[n];
    catene = f * luogo.M0 * N_A * luogo.V;
  }
  const possibile = catene >= 1;
  return { evento, esito: possibile ? esito : 0, peso: null, possibile, catene };
}

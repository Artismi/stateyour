// profili.js — PROFILI DI O₂ E H₂S NEL TAPPETO, giorno e notte. Dossier: research_notes/Vita/6b_tappeti_ossigeno_solfuro.md.
//
// Strato di spessore H = X/ρ (X da tappeti.js). Sopra il fronte z*: D_O·O″ = −P(z) + R₀, con
//   P(z) = Σ_λ E₀(λ)·a_λ·e^{−a_λ z}/n_q (fotoni assorbiti per volume / requisito quantico), a_λ = (τ_λ/X)·ρ,
//   R₀ = m(T)·ρ/(3600·478) (mantenimento di P5 in O₂).
// Sotto z*: solfuro lineare da 0 a S_b in H. Fronte a reazione istantanea 2 O₂ + H₂S: O(z*) = 0, −D_O·O′(z*) = 2·D_S·S_b/(H − z*).
// Forma chiusa: O(z) = O₀ + c₁z + R₀z²/(2D_O) + Σ (E₀/(n_q D_O a_λ))(1 − e^{−a_λ z}); z* per bisezione a passi fissi.
// SATURAZIONE (Jassby e Platt 1976): P = P_m·tanh(P_lin/P_m), P_m = (P_lin(0)/E_PAR(0))·E_k, con E_k = 148–185 µmol m⁻² s⁻¹
// misurato a Solar Lake (Wieland e Kühl 2000, Mar. Biol.; abstract), preso come soglia locale (dichiarato). Con E_k finito il
// profilo si integra per quadratura deterministica (trapezi su 2·10⁵ intervalli); con E_k = Infinity resta la forma chiusa.
// Unità SI: mol/m³ (1 µM = 10⁻³), m, s. Funzione pura: nessun numero casuale.
import { fotoni, profonditaOttica } from './tappeti.js';
import { mantenimento } from './organismi.js';

export const D_O2 = 2.1e-9, D_H2S = 1.7e-9; // m²/s, acqua di mare a 25 °C (Boudreau 1997)
export const RHO_TAPPETO = [500, 5000]; // C-mol/m³, banda dichiarata (ignota)
export const N_QUANTI = 10; // fotoni per O₂ (banda 8–12)
export const KJ_PER_O2 = 478; // kJ per mol di O₂ (ossidazione del glucosio)
export const EK_TAPPETO = [148, 185]; // µmol fotoni m⁻² s⁻¹ (Wieland e Kühl 2000)
export const K_PAR_TAPPETO = [4.54e3, 6.3e3]; // 1/m, attenuazione misurata della PAR (Kühl et al. 1996 e 1997, via Dodds et al. 1999)
export const ZONA_FOTICA = 0.6e-3; // m, PAR all'1% (Kühl et al. 1997, tappeto ad Aphanothece; abstract)

/**
 * p: { tipo, X (C-mol/m²), rho, T, Tstella, I (W/m² istantanea; 0 di notte), O0 (mol/m³ in cima), Sb (mol/m³ di H₂S al fondo) }
 * → { zf (fronte, m), H, O(z), Omax, zOmax, flussoSu (mol/m²/s di O₂ in uscita), flussoSolfuro, R0, a, E }
 */
export function profilo({ tipo, X, rho, T, Tstella, I, O0, Sb, nq = N_QUANTI, Ek = (EK_TAPPETO[0] + EK_TAPPETO[1]) / 2, Kpar = null }) {
  const H = X / rho, E = I > 0 ? fotoni(Tstella, I) : fotoni(Tstella, 1).map(() => 0), a = profonditaOttica(tipo, 1).map((t) => t * rho);
  // attenuazione di fondo K_bg ≥ 0 (non pigmentaria) tale che la PAR cali di 1/e a z = 1/K_PAR misurato; b = a + K_bg
  const Kbg = Kpar ? fondoDaKpar(a, Tstella, Kpar) : 0, b = a.map((x) => x + Kbg);
  const R0 = (mantenimento(T) * rho) / (3600 * KJ_PER_O2), D = D_O2;
  let G = (z) => E.reduce((s, e, i) => s + ((e * a[i]) / (nq * D * b[i] * b[i])) * -Math.expm1(-b[i] * z), 0);
  let dG = (z) => E.reduce((s, e, i) => s + ((e * a[i]) / (nq * D * b[i])) * Math.exp(-b[i] * z), 0);
  const Plin = (z) => E.reduce((s, e, i) => s + (e * a[i] * Math.exp(-b[i] * z)) / nq, 0);
  let Pm = Infinity;
  if (Number.isFinite(Ek) && I > 0) {
    // G″ = −P/D: I1 = ∫P, I2 = ∫I1 (trapezi); G(z) = (P_tot·z − I2)/D, G′ = (P_tot − I1)/D
    Pm = (Plin(0) / (E.reduce((s, e) => s + e, 0) * 1e6)) * Ek;
    const N = 200000, h = H / N, I1 = new Float64Array(N + 1), I2 = new Float64Array(N + 1);
    let prec = Pm * Math.tanh(Plin(0) / Pm);
    for (let k = 1; k <= N; k++) { const v = Pm * Math.tanh(Plin(k * h) / Pm); I1[k] = I1[k - 1] + (h / 2) * (prec + v); I2[k] = I2[k - 1] + (h / 2) * (I1[k - 1] + I1[k]); prec = v; }
    const Ptot = I1[N], tab = (A, z) => { const x = Math.min(N, Math.max(0, z / h)), k = Math.min(N - 1, Math.floor(x)), u = x - k; return A[k] * (1 - u) + A[k + 1] * u; };
    G = (z) => (Ptot * z - tab(I2, z)) / D; dG = (z) => (Ptot - tab(I1, z)) / D;
  }
  const c1 = (zf) => -(O0 + (R0 * zf * zf) / (2 * D) + G(zf)) / zf;
  const giu = (zf) => (Sb > 0 ? (2 * D_H2S * Sb) / (H - zf) : 0);
  const f = (zf) => -D * (c1(zf) + (R0 * zf) / D + dG(zf)) - giu(zf);
  let lo = 0, hi = H;
  if (f(H * (1 - 1e-12)) > 0) lo = hi = H; // l'O₂ arriva al fondo (solo senza solfuro)
  else for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
  const zf = (lo + hi) / 2, C1 = c1(zf);
  const O = (z) => (z >= zf ? 0 : Math.max(0, O0 + C1 * z + (R0 * z * z) / (2 * D) + G(z)));
  let Omax = O0, zOmax = 0; for (let k = 1; k <= 4000; k++) { const z = (zf * k) / 4000, v = O(z); if (v > Omax) { Omax = v; zOmax = z; } }
  return { zf, H, O, Omax, zOmax, flussoSu: D * (C1 + dG(0)), flussoSolfuro: giu(zf), R0, a, b, Kbg, E, nq, C1, G, dG, Pm };
}

/** ρ (C-mol/m³) per cui la PAR scende a una frazione f alla profondità z (vincolo misurato al posto della banda). */
export function rhoDaZonaFotica(tipo, Tstella, z = ZONA_FOTICA, f = 0.01) {
  const E = fotoni(Tstella, 1), a1 = profonditaOttica(tipo, 1), tot = E.reduce((s, e) => s + e, 0);
  const frazione = (rho) => E.reduce((s, e, i) => s + e * Math.exp(-a1[i] * rho * z), 0) / tot;
  let lo = 1, hi = 1e7; for (let k = 0; k < 200; k++) { const m = Math.sqrt(lo * hi); if (frazione(m) > f) lo = m; else hi = m; }
  return Math.sqrt(lo * hi);
}

/** K_bg ≥ 0 per cui Σ E·e^{−(a+K_bg)/K} = e^{−1}·Σ E (PAR a una profondità 1/K); 0 se i pigmenti bastano già. */
export function fondoDaKpar(a, Tstella, K) {
  const E = fotoni(Tstella, 1), tot = E.reduce((s, e) => s + e, 0), z = 1 / K;
  const fr = (kb) => E.reduce((s, e, i) => s + e * Math.exp(-(a[i] + kb) * z), 0) / tot;
  if (fr(0) <= Math.exp(-1)) return 0;
  let lo = 0, hi = 50 * K; for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (fr(m) > Math.exp(-1)) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

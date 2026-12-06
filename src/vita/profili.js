// profili.js — PROFILI DI O₂ E H₂S NEL TAPPETO, giorno e notte. Dossier: research_notes/Vita/6b_tappeti_ossigeno_solfuro.md.
//
// Strato di spessore H = X/ρ (X da tappeti.js). Sopra il fronte z*: D_O·O″ = −P(z) + R₀, con
//   P(z) = Σ_λ E₀(λ)·a_λ·e^{−a_λ z}/n_q (fotoni assorbiti per volume / requisito quantico), a_λ = (τ_λ/X)·ρ,
//   R₀ = m(T)·ρ/(3600·478) (mantenimento di P5 in O₂).
// Sotto z*: solfuro lineare da 0 a S_b in H. Fronte a reazione istantanea 2 O₂ + H₂S: O(z*) = 0, −D_O·O′(z*) = 2·D_S·S_b/(H − z*).
// Forma chiusa: O(z) = O₀ + c₁z + R₀z²/(2D_O) + Σ (E₀/(n_q D_O a_λ))(1 − e^{−a_λ z}); z* per bisezione a passi fissi.
// Unità SI: mol/m³ (1 µM = 10⁻³), m, s. Funzione pura: nessun numero casuale.
import { fotoni, profonditaOttica } from './tappeti.js';
import { mantenimento } from './organismi.js';

export const D_O2 = 2.1e-9, D_H2S = 1.7e-9; // m²/s, acqua di mare a 25 °C (Boudreau 1997)
export const RHO_TAPPETO = [500, 5000]; // C-mol/m³, banda dichiarata (ignota)
export const N_QUANTI = 10; // fotoni per O₂ (banda 8–12)
export const KJ_PER_O2 = 478; // kJ per mol di O₂ (ossidazione del glucosio)

/**
 * p: { tipo, X (C-mol/m²), rho, T, Tstella, I (W/m² istantanea; 0 di notte), O0 (mol/m³ in cima), Sb (mol/m³ di H₂S al fondo) }
 * → { zf (fronte, m), H, O(z), Omax, zOmax, flussoSu (mol/m²/s di O₂ in uscita), flussoSolfuro, R0, a, E }
 */
export function profilo({ tipo, X, rho, T, Tstella, I, O0, Sb, nq = N_QUANTI }) {
  const H = X / rho, E = I > 0 ? fotoni(Tstella, I) : fotoni(Tstella, 1).map(() => 0), a = profonditaOttica(tipo, 1).map((t) => t * rho);
  const R0 = (mantenimento(T) * rho) / (3600 * KJ_PER_O2), D = D_O2;
  const G = (z) => E.reduce((s, e, i) => s + (e / (nq * D * a[i])) * -Math.expm1(-a[i] * z), 0);
  const dG = (z) => E.reduce((s, e, i) => s + (e / (nq * D)) * Math.exp(-a[i] * z), 0);
  const c1 = (zf) => -(O0 + (R0 * zf * zf) / (2 * D) + G(zf)) / zf;
  const giu = (zf) => (Sb > 0 ? (2 * D_H2S * Sb) / (H - zf) : 0);
  const f = (zf) => -D * (c1(zf) + (R0 * zf) / D + dG(zf)) - giu(zf);
  let lo = 0, hi = H;
  if (f(H * (1 - 1e-12)) > 0) lo = hi = H; // l'O₂ arriva al fondo (solo senza solfuro)
  else for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
  const zf = (lo + hi) / 2, C1 = c1(zf);
  const O = (z) => (z >= zf ? 0 : Math.max(0, O0 + C1 * z + (R0 * z * z) / (2 * D) + G(z)));
  let Omax = O0, zOmax = 0; for (let k = 1; k <= 4000; k++) { const z = (zf * k) / 4000, v = O(z); if (v > Omax) { Omax = v; zOmax = z; } }
  return { zf, H, O, Omax, zOmax, flussoSu: D * (C1 + dG(0)), flussoSolfuro: giu(zf), R0, a, E, nq, C1, G };
}

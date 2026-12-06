// ecosistemi.js — TAGLIA LIMITE DALL'OSSIGENO E PIRAMIDE TROFICA. Dossier: research_notes/Vita/8_organismi_ecosistemi.md.
//
// Sfera con consumo uniforme M (mol m⁻³ s⁻¹) e superficie a C_s: C(r) = C_s − M(R² − r²)/(6D) ⇒ r_max = √(6·D·C_s/M).
// C_s = H(T)·pO₂ (Henry, Sander 2015), pO₂ = O₂(Tmol)/1,8·10⁸ (Claire et al. 2006, eq. 11). M = m(T)·ρ_C/(478·3600) è il consumo
// minimo (mantenimento di P5): r_max è un limite superiore. Piramide: P_n = NPP·TE^{n−1}, TE = 0,10 (Pauly e Christensen 1995);
// il livello n c'è se P_n·A mantiene un individuo di taglia r_max. Formule chiuse, nessun numero casuale.
import { mantenimento } from './organismi.js';
import { D_O2, KJ_PER_O2 } from './profili.js';
import { TMOL_PER_BAR } from './atmosfera.js';

export const HENRY_O2 = 1.2e-5, HENRY_DT = 1500; // mol m⁻³ Pa⁻¹ a 298,15 K; K (Sander 2015)
export const RHO_C_TESSUTO = [4200, 15000]; // C-mol/m³ (5–18% di C nella massa umida), banda dichiarata
export const TE = 0.1; // Pauly e Christensen 1995

export const pO2DaInventario = (Tmol) => Tmol / TMOL_PER_BAR; // bar
export const ossigenoSciolto = (pO2bar, T) => HENRY_O2 * Math.exp(HENRY_DT * (1 / T - 1 / 298.15)) * pO2bar * 1e5; // mol/m³
export const consumoMinimo = (T, rhoC) => (mantenimento(T) * rhoC) / (KJ_PER_O2 * 3600); // mol O₂ m⁻³ s⁻¹

/** Raggio massimo (m) di un organismo senza circolazione. */
export const raggioMassimo = ({ pO2, T, rhoC = Math.sqrt(RHO_C_TESSUTO[0] * RHO_C_TESSUTO[1]) }) => Math.sqrt((6 * D_O2 * ossigenoSciolto(pO2, T)) / consumoMinimo(T, rhoC));

/** Piramide: NPP (C-mol m⁻² s⁻¹), A (m²), individuo di raggio r → { livelli: [P_n], nMax, fabbisogno }. */
export function piramide({ NPP, A, T, r, rhoC = Math.sqrt(RHO_C_TESSUTO[0] * RHO_C_TESSUTO[1]), te = TE }) {
  if (!(NPP > 0) || !(A > 0)) return { livelli: [], nMax: 0, fabbisogno: Infinity };
  const q = (mantenimento(T) * rhoC * (4 / 3) * Math.PI * r ** 3) / (KJ_PER_O2 * 3600); // C-mol/s per un individuo
  const nMax = Math.max(1, 1 + Math.floor(Math.log(q / (NPP * A)) / Math.log(te)));
  return { livelli: Array.from({ length: nMax }, (_, i) => NPP * te ** i), nMax, fabbisogno: q };
}

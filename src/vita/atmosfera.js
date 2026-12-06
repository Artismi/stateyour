// atmosfera.js — L'OSSIGENO ATMOSFERICO COME SERBATOIO (regime A). Dossier: research_notes/Vita/7a_ossigeno_atmosfera.md.
//
// dO/dt = F_B − F_R − k_W·O^β (Tmol, anni), F_R = F_V + F_M; K_oxy = F_B/F_R (Catling e Claire 2005, eq. 11).
// Stazionario per K_oxy > 1: O* = ((F_B − F_R)/k_W)^{1/β} (Claire, Catling e Zahnle 2006, eq. 16); per K_oxy ≤ 1 anossico (O* = 0
// a questo livello: le tracce fotochimiche non sono modellate). β = 1/3: t(x), x = O^{1/3}, in forma chiusa e invertita per
// bisezione: O all'istante t senza passi d'integrazione. F_B = 0 se il ramo vita/fotosintesi_ossigenica è 0.

export const NOMINALI = Object.freeze({ FB: 10, FV: 1.5, FM: 1.5, beta: 1 / 3 }); // Tmol/anno (Claire et al. 2006)
export const O2_MODERNO = 3.7e7; // Tmol nell'atmosfera
export const kW = (p = NOMINALI, O = O2_MODERNO) => (p.FB - p.FV - p.FM) / Math.pow(O, p.beta); // eq. 16 rovesciata

export const Koxy = ({ FB, FV, FM }) => FB / (FV + FM);
export function stazionario(p = NOMINALI, k = kW()) { const S = p.FB - p.FV - p.FM; return S > 0 ? Math.pow(S / k, 1 / p.beta) : 0; }

/** t(x) per β = 1/3 (anni), a meno di una costante: x = O^{1/3}, S = F_B − F_R > 0. */
const tempoDi = (x, S, k) => -(3 / k) * ((x * x) / 2 + (S / k) * x + ((S * S) / (k * k)) * Math.log(S - k * x));

/** O(t) partendo da O0 (Tmol), β = 1/3, K_oxy > 1 e O0 < O*. Bisezione su x in [x0, x*). */
export function ossigenoAlTempo(t, O0 = 0, p = NOMINALI, k = kW()) {
  const S = p.FB - p.FV - p.FM; if (!(S > 0)) return 0;
  const x0 = Math.cbrt(O0), xs = S / k, t0 = tempoDi(x0, S, k);
  let a = x0, b = xs; for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (tempoDi(m, S, k) - t0 < t) a = m; else b = m; }
  const x = (a + b) / 2; return x * x * x;
}

/** Il pianeta: rami del luogo e flussi → { Koxy, ossico, Ostar, O(t) }. */
export function ossigenoDelPianeta(indirizzo, flussi, rami = null) {
  const oss = (rami?.[`${indirizzo}/vita/fotosintesi_ossigenica`] ?? 0) | 0, p = { ...NOMINALI, ...flussi, FB: oss ? flussi.FB : 0 };
  const K = Koxy(p), k = kW(); return { Koxy: K, ossico: K > 1, Ostar: stazionario(p, k), O: (t, O0 = 0) => (K > 1 ? ossigenoAlTempo(t, O0, p, k) : 0), evento: `${indirizzo}/vita/fotosintesi_ossigenica`, peso: null };
}

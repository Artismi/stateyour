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
  const K = Koxy(p), k = kW();
  return { Koxy: K, ossico: K > 1, Ostar: stazionario(p, k), anossico: K > 1 ? null : anossico(p, flussi.phiCH4 ?? PHI_CH4), O: (t, O0 = 0) => (K > 1 ? ossigenoAlTempo(t, O0, p, k) : 0), evento: `${indirizzo}/vita/fotosintesi_ossigenica`, peso: null };
}

// STATO ANOSSICO (K_oxy ≤ 1; Claire et al. 2006, § 3.3–3.4): F_W = 0, fuga d'idrogeno limitata dalla diffusione
// F_E = k_esc·[CH4], k_esc = 3,7·10⁻⁵ /anno (eq. 12); [CH4] = (F_V + F_M − F_B)/k_esc (eq. 18);
// [O2] = (φ_CH4 + F_B − F_V − F_M)/(k_eff·[CH4]) (eq. 22), con k_eff = 10⁻³ /(Tmol·anno) «rappresentativo» a O₂ basso e CH₄ alto
// (fig. 3, dal modello fotochimico di Zahnle et al. 2006) e φ_CH4 = 400 Tmol/anno (produzione di metano, come nel testo).
// Conversione: 1,8·10⁸ Tmol per bar (eq. 11).
export const K_ESC = 3.7e-5, K_EFF_ANOSSICO = 1e-3, PHI_CH4 = 400, TMOL_PER_BAR = 1.8e8;
export function anossico(p = NOMINALI, phi = PHI_CH4, keff = K_EFF_ANOSSICO) {
  const R = p.FV + p.FM - p.FB; if (!(R > 0)) return null;
  const CH4 = R / K_ESC, O2 = Math.max(0, phi - R) / (keff * CH4);
  return { CH4, O2, CH4bar: CH4 / TMOL_PER_BAR, O2bar: O2 / TMOL_PER_BAR };
}

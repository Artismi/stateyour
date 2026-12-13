// IL VENTO CHE MUOVE LA SABBIA (saltazione; Kok, Parteli, Michaels e Bou Karam 2012, Rep. Prog. Phys. 75:106901, letto:
// dossier 15 §10).
// Soglia di distacco (eq. 2.8, forma di Shao e Lu 2000): u*_ft = A_N·√((ρp − ρa)/ρa·g·D + γ/(ρa·D)), A_N = 0,111;
//   γ = 2,9·10⁻⁴ N/m (Kok e Renno 2006; Shao e Lu raccomandano 1,65–5·10⁻⁴). Valida per D ≈ 30–1300 µm.
// Portata di massa (eq. 2.34, Kok e Renno 2007; Durán e altri 2011): Q = C_DK·(ρa/g)·u*_it·(u*² − u*_it²), C_DK ≈ 5 per
//   sabbia di ~250 µm; u*_it la soglia d'impatto (più bassa di quella di distacco: qui un ingresso di chi chiama).
export const KOK = { AN: 0.111, gamma: 2.9e-4, CDK: 5 };
export const sogliaVento = ({ rhoP, rhoA, g, D }, k = KOK) => k.AN * Math.sqrt(((rhoP - rhoA) / rhoA) * g * D + k.gamma / (rhoA * D));
export const portataSabbia = ({ rhoA, g, uStar, uIt }, k = KOK) => (uStar <= uIt ? 0 : k.CDK * (rhoA / g) * uIt * (uStar * uStar - uIt * uIt));
// il granello più facile da sollevare: minimo della soglia in D, D* = √(γ/((ρp − ρa)·g)) (derivata qui)
export const granelloFacile = ({ rhoP, rhoA, g }, k = KOK) => Math.sqrt(k.gamma / ((rhoP - rhoA) * g));

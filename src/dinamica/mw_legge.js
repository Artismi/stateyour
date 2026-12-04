// mw_legge.js — i parametri del potenziale mW (Molinero e Moore 2009, J. Phys. Chem. B 113, 4008), gli stessi di
// strumenti/acqua_mw.mjs, e degli IONI SENZA CARICA di DeMille e Molinero 2009 (J. Chem. Phys. 131, 034107: «mW-ion»),
// letti nella Tabella 1 di Fatemi e Foroutan 2016 (Iran. J. Chem. Chem. Eng. 35(1), che la riporta da DeMille e Molinero).
// La forma è quella di Stillinger e Weber (1985): A, B, p = 4, q = 0, a = 1,8, γ = 1,2 uguali per tutte le coppie;
// ε e σ per coppia; ε, λ e cos θ₀ per tripletta (centro, gamba, gamba; jk e kj uguali). Fra ioni dello stesso segno,
// al posto di Stillinger–Weber, una repulsione schermata (Yukawa): E = A·e^(−κr)/r per r < rc.
// LETTURA DICHIARATA della tabella: (1) nella tabella delle triplette il primo elemento è il centro (come nei file .sw di
// LAMMPS, che gli autori usano); (2) le triplette con una gamba fra due ioni dello stesso segno (Na–Na, Cl–Cl: senza
// parametri di Stillinger–Weber) non si contano; (3) A della Yukawa è in kcal/mol·Å (perché E sia in kcal/mol).
export const MW = { eps: 6.189, sigma: 2.3925, a: 1.8, lambda: 23.15, gamma: 1.2, cos0: -1 / 3, A: 7.049556277, B: 0.6022245584 };
export const SPECIE = ['W', 'NA', 'CL'];                        // i tipi: 0 acqua (un sito), 1 Na⁺, 2 Cl⁻
export const MASSE = [18.015, 22.98977, 35.453];               // g/mol (IUPAC)
const W = 0, NA = 1, CL = 2, coppia = (eps, sigma) => ({ eps, sigma });
export const COPPIE = [
  [coppia(6.189, 2.3925), coppia(16.0, 1.85), coppia(15.0, 2.6)],
  [coppia(16.0, 1.85), null, coppia(10.2, 2.0)],
  [coppia(15.0, 2.6), coppia(10.2, 2.0), null],
];
export const YUKAWA = [[null, null, null], [null, { A: 1107, k: 1.8, rc: 7.0 }, null], [null, null, { A: 1107, k: 1.8, rc: 7.0 }]];
// TRIPLETTE[centro][j][k] (simmetrica in j, k)
export const TRIPLETTE = [0, 1, 2].map(() => [0, 1, 2].map(() => [null, null, null]));
const tre = (c, j, k, eps, lambda, cos0) => { TRIPLETTE[c][j][k] = TRIPLETTE[c][k][j] = { eps, lambda, cos0 }; };
tre(W, W, W, 6.189, 23.15, -1 / 3); tre(W, W, NA, 16, 7, -1 / 3); tre(W, W, CL, 15, 16, -1 / 3); tre(W, NA, NA, 16, 7, -1 / 3);
tre(W, NA, CL, 18.2, 1, -1 / 3); tre(W, CL, CL, 15, 16, -1 / 3); tre(NA, W, W, 16, 7, -1 / 3); tre(NA, W, NA, 16, 7, -1 / 3);
tre(NA, W, CL, 18.2, 1, 0.74606); tre(CL, W, W, 15, 16, -1 / 3); tre(CL, W, NA, 18.2, 1, 0.87648); tre(CL, W, CL, 15, 16, -1 / 3);
export const RC_SW = Math.max(...COPPIE.flat().filter(Boolean).map((p) => MW.a * p.sigma)); // il raggio più lungo (Cl–acqua, 4,68 Å)

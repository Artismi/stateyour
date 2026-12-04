// moto_acqua.js — GENERATO da strumenti/moto_acqua.mjs (non si scrive a mano): la gabbia e l'attrito di una molecola
// d'acqua liquida misurati dalla dinamica di mW a 298.15 K (1000 molecole, 10 ps).
//   Ω₀ = √(⟨F²⟩/(3mkT)) = 2.4073e-2 1/fs (128 cm⁻¹), la frequenza di Einstein del liquido;
//   D = 5.862e-5 cm²/s dallo spostamento quadratico medio (Molinero e Moore 2009: 6,5·10⁻⁵ cm²/s);
//   γ = kT/(mD) = 2.3475e-2 1/fs (1/42.6 fs); σ = v_termica/Ω₀ = 0.1541 Å per asse.
export const MOTO_ACQUA = { T: 298.15, Omega0: 0.024073210426799076, D: 0.0005861860527037271, gamma: 0.023474654913407212, sigma: 0.15409315126119527 };

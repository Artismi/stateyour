// sforzi_mw.js — IL TENSORE DEGLI SFORZI DELL'ACQUA mW (compito 4; dossier research_notes/Ricerca e sviluppo/
// 4_trasporto_mw.md): P = (1/V)[Σ m v⊗v + W], W il viriale. Per le coppie W += r_ij⊗F_j; per le triplette di Stillinger e
// Weber, con a = r_j − r_i e b = r_k − r_i, W += a⊗F_j + b⊗F_k (invariante per traslazione: vale con l'immagine minima nella
// scatola periodica). Le derivate sono quelle di forze() in mw_reversibile.js, rifatte qui sulle stesse cache (S._att, S._off,
// S._gj, S._gv, S._ok): va chiamato subito dopo forze(S) con il nucleo JS. Solo acqua e ioni senza Yukawa (la Yukawa manca:
// dichiarato; nella scatola d'acqua non c'è).
import { MW, COPPIE, TRIPLETTE } from './mw_legge.js';
import { esp } from './mate.js';
import { DT } from './mw_reversibile.js';
const CONV = 4.184e-4; // (kcal/mol/Å)/(g/mol) → Å/fs²
/** Il viriale W (kcal/mol, 9 componenti per righe) dopo forze(S). */
export function viriale(S) {
  const W = new Float64Array(9), { A, B, a: aSW } = MW, att = S._att, off = S._off, gj = S._gj, gv = S._gv, ok = S._ok, tipo = S.tipo, mob = S.mob;
  for (let ii = 0; ii < att.length; ii++) { const i = att[ii];
    for (let k = off[ii]; k < off[ii + 1]; k++) { const j = gj[k]; if (!ok[k] || j <= i || (!mob[i] && !mob[j])) continue;
      const P = COPPIE[tipo[i]][tipo[j]], x = gv[6 * k], y = gv[6 * k + 1], z = gv[6 * k + 2], r = gv[6 * k + 3], d = r - aSW * P.sigma, ex = esp(P.sigma / d);
      const s2 = (P.sigma / r) * (P.sigma / r), s4 = s2 * s2, phi = A * P.eps * (B * s4 - 1) * ex, dphi = A * P.eps * ((-4 * B * s4) / r) * ex + phi * (-P.sigma / (d * d)), f = -dphi / r;
      const v = [x, y, z], Fj = [f * x, f * y, f * z]; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) W[3 * a + b] += v[a] * Fj[b]; } }
  for (let ii = 0; ii < att.length; ii++) { const i = att[ii], Ti = TRIPLETTE[tipo[i]], k0 = off[ii], k1 = off[ii + 1];
    for (let ka = k0; ka < k1; ka++) { if (!ok[ka]) continue; for (let kb = ka + 1; kb < k1; kb++) { if (!ok[kb]) continue;
      const aj = gj[ka], bj = gj[kb]; if (!mob[i] && !mob[aj] && !mob[bj]) continue; const P3 = Ti[tipo[aj]][tipo[bj]]; if (!P3) continue;
      const a0 = [gv[6 * ka], gv[6 * ka + 1], gv[6 * ka + 2]], ar = gv[6 * ka + 3], ae3 = gv[6 * ka + 4], ade3 = gv[6 * ka + 5];
      const b0 = [gv[6 * kb], gv[6 * kb + 1], gv[6 * kb + 2]], br = gv[6 * kb + 3], be3 = gv[6 * kb + 4], bde3 = gv[6 * kb + 5];
      const le = P3.lambda * P3.eps, ab = ar * br, c = (a0[0] * b0[0] + a0[1] * b0[1] + a0[2] * b0[2]) / ab, dc = c - P3.cos0, g = 2 * le * dc * ae3 * be3;
      const ga = (le * dc * dc * ade3 * be3) / ar, gb = (le * dc * dc * ae3 * bde3) / br;
      for (let a = 0; a < 3; a++) { const da = g * (b0[a] / ab - (c * a0[a]) / (ar * ar)) + ga * a0[a], db = g * (a0[a] / ab - (c * b0[a]) / (br * br)) + gb * b0[a]; // ∂h/∂a_α, ∂h/∂b_α
        for (let e = 0; e < 3; e++) W[3 * e + a] -= a0[e] * da + b0[e] * db; } // (F_j = −∂h/∂a, F_k = −∂h/∂b)
    } } }
  return W;
}
/** Il tensore degli sforzi (kcal/mol/Å³, 9 componenti) con le velocità a metà passo; V il volume (Å³). Dopo forze(S). */
export function sforzi(S, V) {
  const W = viriale(S), P = new Float64Array(9);
  for (let i = 0; i < S.N; i++) { if (!S.mob[i]) continue; const v = [0, 1, 2].map((e) => (S.V[3 * i + e] * S.u) / DT);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) P[3 * a + b] += (S.massa[i] * v[a] * v[b]) / CONV; }
  for (let q = 0; q < 9; q++) P[q] = (P[q] + W[q]) / V;
  return P;
}
export const KCAL_MOL_A3_PA = (4184 / 6.02214076e23) * 1e30; // 1 kcal/mol/Å³ in Pa

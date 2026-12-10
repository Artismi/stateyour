// gradini.js — dossier 17 §14.4: resa delle pareti in roccia a banchi. A 3 m di cella una parete di 70–85° è un pendio liscio
// e ogni banco di 10 m è largo una cella: i gradini (cengia + parete) non si vedono. Qui il campo si ricampiona di r
// (Catmull–Rom) e, dove la roccia è a blocchi (blocchi.js, bancoDi), scoperta (ghiaione < 0,5 m) e ripida, la quota dentro
// ogni banco diventa base + tb·g(f), f = frazione del banco: g(f) = f^k, cengia quasi piana poi parete. Il gradino sta
// dove dice la stratigrafia del modello (stesse basi dei banchi che crollano in blocchi.js); il volume non si conserva
// (resa, non dinamica: dichiarato). Peso w = clamp((S − S0)/(S1 − S0)) sulla pendenza S del campo liscio.
import { bancoDi } from './blocchi.js';
export const GRADINI = { k: 6, S0: 0.8, S1: 1.6 };
const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
export function gradini(Z, d, n, dx, r, strati, sol, opz = {}) {
  const { k, S0, S1 } = { ...GRADINI, ...opz }, m = n * r, F = new Float64Array(m * m), G = new Float32Array(m * m), q = (i, j) => Z[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))];
  for (let J = 0; J < m; J++) for (let I = 0; I < m; I++) {
    const u = (I + 0.5) / r - 0.5, v = (J + 0.5) / r - 0.5, i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, rr = [];
    for (let b = -1; b <= 2; b++) rr.push(cr(q(i - 1, j + b), q(i, j + b), q(i + 1, j + b), q(i + 2, j + b), fx));
    // limitato tra i 4 valori vicini: senza, sulle pareti Catmull–Rom sfora e fa punte (da 114 a 600 sopra 3 m: §14.6)
    const lo = Math.min(q(i, j), q(i + 1, j), q(i, j + 1), q(i + 1, j + 1)), hi = Math.max(q(i, j), q(i + 1, j), q(i, j + 1), q(i + 1, j + 1));
    F[J * m + I] = Math.min(hi, Math.max(lo, cr(rr[0], rr[1], rr[2], rr[3], fy)));
    const kc = Math.min(n - 1, Math.max(0, Math.round(v))) * n + Math.min(n - 1, Math.max(0, Math.round(u))); G[J * m + I] = d[kc];
  }
  const dxf = dx / r, out = Float64Array.from(F), fase = new Float32Array(m * m); // fase: base del banco modulo tb (m), −1 fuori dai blocchi
  fase.fill(-1);
  for (let J = 1; J < m - 1; J++) for (let I = 1; I < m - 1; I++) {
    const K = J * m + I; if (G[K] > 0.5) continue;
    { const kc0 = Math.min(n - 1, Math.floor(J / r)) * n + Math.min(n - 1, Math.floor(I / r)), B0 = bancoDi(F[K], (I + 0.5) * dxf, strati, sol[kc0], (J + 0.5) * dxf); if (B0.blocchi) fase[K] = ((B0.base % B0.tb) + B0.tb) % B0.tb + 100 * B0.tb; }
    const S = Math.hypot(F[K + 1] - F[K - 1], F[K + m] - F[K - m]) / (2 * dxf), w = Math.min(1, Math.max(0, (S - S0) / (S1 - S0))); if (w === 0) continue;
    const x = (I + 0.5) * dxf, y = (J + 0.5) * dxf, kc = Math.min(n - 1, Math.floor(J / r)) * n + Math.min(n - 1, Math.floor(I / r));
    const B = bancoDi(F[K], x, strati, sol[kc], y); if (!B.blocchi) continue;
    const f = (F[K] - B.base) / B.tb; out[K] = (1 - w) * F[K] + w * (B.base + B.tb * Math.pow(f, k));
  }
  return { Z: out, d: G, n: m, dx: dxf, fase };
}

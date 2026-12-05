// ljapunov_mw.mjs — L'ESPONENTE DI LJAPUNOV MASSIMO DELL'ACQUA mW (compito 1, dossier 1_tempo_coordinata.md): quanto in fretta
// due stati quasi uguali si separano. Metodo di Benettin e altri (1980, Meccanica 15, 9): due copie della scatola
// d'equilibrio (acqua_mw.js, 298 K, periodica, 1000 molecole), la seconda con UNA coordinata spostata di un'unità intera
// (2⁻³²·L ≈ 7·10⁻⁹ Å); la distanza nello spazio delle fasi d(t) = √Σ(Δx² + (Δv·τ₀)²), τ₀ = 1 ps, cresce come e^(λt) finché
// è piccola. Si adatta ln d(t) fra 10⁻⁶ e 10⁻² Å (lontano dal rumore dell'arrotondamento e dalla saturazione) e si ripete
// con P perturbazioni diverse (particelle scelte da una serie) per la barra d'errore (errore standard della media).
// Lanciare: node strumenti/nodo.cjs strumenti/ljapunov_mw.mjs [P=5] [passi=1500]
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, scatolaMW, DT } from '../src/dinamica/mw_reversibile.js';
import { serie } from '../src/camera/eredita.js';
const P = Number(process.argv[2] || 5), PASSI = Number(process.argv[3] || 1500), T = 298.15, { pos, L } = scatolaMW(TEMPLATE_MW), N = pos.length / 3;
const r = (nome) => { const s = serie('ljapunov mW', nome); let q = 0; return () => Math.min(1 - 1e-12, Math.max(1e-12, s(q++))); };
const base = creaStato(pos, L, T, r('velocità')); for (let k = 0; k < 300; k++) avanti(base); // (mescola: velocità e posizioni d'equilibrio insieme)
const copia = (S) => ({ ...S, X: S.X.slice(), V: S.V.slice(), F: S.F.slice(), liste: null, rif: null, _liste: null, _fisse: null, _ferme: null, _pos: null, _mobIdx: null });
const lambda = [], sp = serie('ljapunov mW', 'perturbazioni');
for (let p = 0; p < P; p++) {
  const A = copia(base), B = copia(base), i = Math.floor(sp(p) * N) * 3 + (p % 3); B.X[i] += 1;
  const tt = [], ld = [];
  for (let n = 1; n <= PASSI; n++) { avanti(A); avanti(B);
    let d2 = 0; for (let k = 0; k < 3 * N; k++) { let dx = (B.X[k] - A.X[k]) * A.u; dx -= L * Math.round(dx / L); const dv = ((B.V[k] - A.V[k]) * A.u / DT) * 1000; d2 += dx * dx + dv * dv; }
    const d = Math.sqrt(d2); if (d > 1e-6 && d < 1e-2) { tt.push(n * DT); ld.push(Math.log(d)); } if (d > 1e-1) break; }
  const m = tt.length, mt = tt.reduce((a, b) => a + b, 0) / m, ml = ld.reduce((a, b) => a + b, 0) / m;
  const l = tt.reduce((a, t, k) => a + (t - mt) * (ld[k] - ml), 0) / tt.reduce((a, t) => a + (t - mt) ** 2, 0); // 1/fs
  lambda.push(l * 1000); console.log(`perturbazione ${p}: λ = ${(l * 1000).toFixed(3)} 1/ps (${m} punti fra ${tt[0]} e ${tt[m - 1]} fs)`);
}
const media = lambda.reduce((a, b) => a + b, 0) / P, es = Math.sqrt(lambda.reduce((a, x) => a + (x - media) ** 2, 0) / (P - 1) / P);
console.log(`λ_max(mW, 298 K) = ${media.toFixed(3)} ± ${es.toFixed(3)} 1/ps; tempo di Ljapunov 1/λ = ${(1000 / media).toFixed(0)} fs`);

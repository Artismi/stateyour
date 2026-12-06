// L0: la soluzione di similitudine derivata (huppertAssiale) conserva il volume (2π∫ηf = 1) entro 1e-4 (passo RK4 e
// taglio a η_N·1e-4) — controllo dell'integratore. Il valore η_N ≈ 0,715 di Huppert 1982 è a memoria: solo confronto.
// L1 (soglia fissata prima della misura, dossier 15 §6): sorgente puntiforme Q su fondo piatto, griglia 128², c = Q = dx = 1,
// fino a t con r_N ≈ 40 celle: il raggio di girazione della lava, √(Σr²h/Σh), dista da girazione·(cQ³)^⅛·t^½ meno di
// dx/R_g relativo (la sorgente spalmata su una cella).
import { passoLava, passoStabileLava, huppertAssiale } from '../src/dinamica/lava.js';
const H = huppertAssiale(), l0 = Math.abs(H.volume - 1);
console.log(`L0 η_N ${H.etaN.toFixed(5)} girazione ${H.girazione.toFixed(5)} volume−1 ${l0.toExponential(2)} ${l0 < 1e-4 ? 'PASSA' : 'FALLISCE'}`);
const N = 128, h = new Float64Array(N * N), b = new Float64Array(N * N), c0 = 64 * N + 64, T = (40 / H.etaN) ** 2;
let t = 0, passi = 0;
while (t < T) { const dt = Math.min(passoStabileLava(h, 1, 1), 0.5, T - t); passoLava(h, b, N, N, 1, dt, 1, [{ cella: c0, Q: 1 }]); t += dt; passi++; }
let V = 0, M2 = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, r2 = (i - 64) ** 2 + (j - 64) ** 2; V += h[k]; M2 += r2 * h[k]; }
const Rg = Math.sqrt(M2 / V), atteso = H.girazione * Math.sqrt(T), e = Math.abs(Rg - atteso) / atteso, s = 1 / Rg;
console.log(`L1 passi ${passi} volume/Qt ${(V / T).toFixed(9)} Rg ${Rg.toFixed(3)} atteso ${atteso.toFixed(3)} errore ${e.toExponential(3)} soglia ${s.toExponential(3)} ${e < s ? 'PASSA' : 'FALLISCE'}`);
if (!(l0 < 1e-4 && e < s)) process.exit(1);

// P1 (soglia fissata prima, dossier 16): con sollevamento uniforme e senza versanti, lo stato stazionario dello schema
// implicito soddisfa su ogni cella di terra la legge S = U/(K·A^m) (n = 1) con residuo relativo sotto 1e-6.
// Arresto: quando nessuna cella cambia più di 1e-9·U·dt in un passo.
import { passoPaesaggio, drenaggio } from '../src/dinamica/paesaggio.js';
const n = 48, dx = 200, K = 2e-5, m = 0.5, U = 1e-3, dt = 2e4, h = new Float64Array(n * n);
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = (i === 0 || j === 0 || i === n - 1 || j === n - 1) ? -10 : 1 + ((i * 7 + j * 13) % 5) * 1e-3;
const Uc = new Float64Array(n * n); for (let k = 0; k < n * n; k++) Uc[k] = h[k] < 0 ? 0 : U;
let passi = 0; for (;;) { const h0 = Float64Array.from(h); passoPaesaggio(h, n, n, dx, dt, { K, m, U: Uc }); passi++; let d = 0; for (let k = 0; k < h.length; k++) d = Math.max(d, Math.abs(h[k] - h0[k])); if (d < 1e-9 * U * dt || passi > 20000) break; }
const { ric, dist, A } = drenaggio(h, n, n, dx); let e = 0, c = 0;
for (let k = 0; k < n * n; k++) { const r = ric[k]; if (r < 0 || h[k] < 0) continue; const S = (h[k] - Math.max(h[r], 0)) / dist[k], at = U / (K * A[k] ** m); e = Math.max(e, Math.abs(S - at) / at); c++; }
console.log(`P1 passi ${passi} celle ${c} quota max ${Math.max(...h).toFixed(1)} m residuo ${e.toExponential(2)} ${e < 1e-6 ? 'PASSA' : 'FALLISCE'}`);
if (!(e < 1e-6)) process.exit(1);

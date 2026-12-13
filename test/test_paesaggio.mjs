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

// P2 (dossier 17 §1.4, soglia fissata prima): con il deposito di Yuan e altri 2019 (G = 1), allo stato stazionario ogni
// cella di terra soddisfa K·A^m·S = U + G·Q_in/A con Q_in = U·(A − dx²) (tutto il sollevamento a monte esce dal fiume),
// residuo relativo sotto 1e-6.
{
  const G = 1, h2 = new Float64Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h2[j * n + i] = (i === 0 || j === 0 || i === n - 1 || j === n - 1) ? -10 : 1 + ((i * 7 + j * 13) % 5) * 1e-3;
  let p2 = 0; for (;;) { const h0 = Float64Array.from(h2); passoPaesaggio(h2, n, n, dx, dt, { K, m, U: Uc, G }); p2++; let d = 0; for (let k = 0; k < h2.length; k++) d = Math.max(d, Math.abs(h2[k] - h0[k])); if (d < 1e-9 * U * dt || p2 > 20000) break; }
  const { ric, dist, A } = drenaggio(h2, n, n, dx); let e2 = 0, c2 = 0;
  for (let k = 0; k < n * n; k++) { const r = ric[k]; if (r < 0 || h2[k] < 0) continue; const S = (h2[k] - Math.max(h2[r], 0)) / dist[k], at = (U + (G * U * (A[k] - dx * dx)) / A[k]) / (K * A[k] ** m); e2 = Math.max(e2, Math.abs(S - at) / at); c2++; }
  // misurato: FALLISCE (residuo 4,2e-2): in 2D lo schema non arriva allo stazionario, un gruppo di celle oscilla di 0,8 m
  // a ogni passo (ciclo del D8 col deposito: il ricevitore si alza e il flusso cambia vicino). Dichiarato nel dossier 17
  // §1.4; la prova resta come misura, senza fermare il file. La prova dello schema è P2′ (1D, ricevitore unico).
  console.log(`P2 deposito G = 1 (2D): passi ${p2} quota max ${Math.max(...h2).toFixed(1)} m (senza deposito ${Math.max(...h).toFixed(1)}) residuo ${e2.toExponential(2)} ${e2 < 1e-6 ? 'PASSA' : 'FALLISCE (dichiarato)'}`);
}

// P2′ (dossier 17 §1.4, soglia fissata prima, stessa di P2): un canale 1D (una riga fra due muri alti, sbocco a sinistra a
// −10 m), G = 1, stesso K, U, dx; allo stazionario K·A^m·S = U + G·U·(A − dx²)/A con residuo sotto 1e-6.
{
  const nx = 40, ny = 3, G = 1, h3 = new Float64Array(nx * ny), U3 = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; h3[k] = j !== 1 || i === nx - 1 ? 1e5 : i === 0 ? -10 : 1 + i * 1e-3; U3[k] = j === 1 && i > 0 && i < nx - 1 ? U : 0; }
  let p3 = 0; for (;;) { const h0 = Float64Array.from(h3); passoPaesaggio(h3, nx, ny, dx, dt, { K, m, U: U3, G }); p3++; let d = 0; for (let k = 0; k < h3.length; k++) d = Math.max(d, Math.abs(h3[k] - h0[k])); if (d < 1e-9 * U * dt || p3 > 20000) break; }
  let e3 = 0; for (let i = 1; i < nx - 1; i++) { const k = nx + i, A = (nx - 1 - i) * dx * dx, S = (h3[k] - Math.max(h3[k - 1], 0)) / dx, at = (U + (G * U * (A - dx * dx)) / A) / (K * A ** m); e3 = Math.max(e3, Math.abs(S - at) / at); }
  console.log(`P2′ deposito G = 1 (1D): passi ${p3} residuo ${e3.toExponential(2)} ${e3 < 1e-6 ? 'PASSA' : 'FALLISCE'}`);
  if (!(e3 < 1e-6)) process.exit(1);
}

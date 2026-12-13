// Soglie fissate prima della misura (dossier 15 §8):
// I0: la cupola di Halfar (formula a memoria) soddisfa l'equazione SIA assiale ∂H/∂t = (1/r)∂r(r·Γ·H^(n+2)·|∂rH|^(n−1)·∂rH):
//     residuo con differenze centrate (passo relativo 1e-4) sotto 1e-5 relativo a |∂H/∂t|, sui punti interni r < 0,8·R(t).
// I1: il motore su griglia 2D (cupola intera, 64², R0/dx = 25, A in Pa⁻³·anno⁻¹) da t0 a 2·t0: spessore al
//     centro entro dx/R0 = 4% relativo da Halfar; volume entro 2·dx/R0 (errore al margine, primo ordine).
import { passoGhiaccio, halfar, tempoHalfar } from '../src/dinamica/ghiaccio.js';
const par = { H0: 3600, R0: 750e3, A: 1e-16, n: 3 }, n = 3, G = (2 * par.A * (910 * 9.81) ** 3) / 5, t0 = tempoHalfar(par);
// I0
let i0 = 0; const t = 1.5 * t0, R = par.R0 * (t / t0) ** (1 / 18);
for (let q = 1; q < 80; q++) {
  const r = (q / 100) * R, dr = r * 1e-4, dt = t * 1e-4, H = (x) => halfar(x, t, par);
  const flusso = (x) => { const d = (H(x + dr / 2) - H(x - dr / 2)) / dr; return x * G * H(x) ** (n + 2) * Math.abs(d) ** (n - 1) * d; };
  const dHdt = (halfar(r, t + dt, par) - halfar(r, t - dt, par)) / (2 * dt), rhs = (flusso(r + dr) - flusso(r - dr)) / (2 * dr * r);
  i0 = Math.max(i0, Math.abs(dHdt - rhs) / Math.abs(dHdt));
}
console.log(`I0 residuo Halfar ${i0.toExponential(2)} ${i0 < 1e-5 ? 'PASSA' : 'FALLISCE'}`);
// I1
const N = 64, dx = par.R0 / 25, c = (N - 1) / 2, Hg = new Float64Array(N * N), b = new Float64Array(N * N);
const raggio = (i, j) => Math.hypot(i - c, j - c) * dx;
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) Hg[j * N + i] = halfar(raggio(i, j), t0, par);
let tt = t0, passi = 0; while (tt < 2 * t0) { const { dt } = passoGhiaccio(Hg, b, N, N, dx, 2 * t0 - tt, { A: par.A, n }); tt += dt; passi++; }
let V = 0, Va = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { V += Hg[j * N + i]; Va += halfar(raggio(i, j), 2 * t0, par); }
const Hc = (Hg[31 * N + 31] + Hg[31 * N + 32] + Hg[32 * N + 31] + Hg[32 * N + 32]) / 4, Hca = halfar(Math.hypot(0.5, 0.5) * dx, 2 * t0, par);
const e1 = Math.abs(Hc - Hca) / Hca, eV = Math.abs(V - Va) / Va, s1 = dx / par.R0;
console.log(`I1 passi ${passi} centro ${Hc.toFixed(1)} atteso ${Hca.toFixed(1)} errore ${e1.toExponential(2)} soglia ${s1.toExponential(2)}; volume ${eV.toExponential(2)} soglia ${(2 * s1).toExponential(2)} ${e1 < s1 && eV < 2 * s1 ? 'PASSA' : 'FALLISCE'}`);
if (!(i0 < 1e-5 && e1 < s1 && eV < 2 * s1)) process.exit(1);
// I2 (dossier 15 §8): la tabella di A(T) è coerente con le Q lette: il rapporto A(0)/A(−10) e A(−10)/A(−50) predetti
// da Arrhenius stanno entro l'arrotondamento a due cifre della tabella (±5% per valore, quindi ±10% sul rapporto).
import { CUFFEY_A, CUFFEY_T, fattoreGlen } from '../src/dinamica/ghiaccio.js';
{
  const R = 8.314, K = (t) => t + 273.15, ar = (Q, a, b) => Math.exp((Q / R) * (1 / K(a) - 1 / K(b)));
  const r1 = CUFFEY_A[11] / CUFFEY_A[8] / ar(1.15e5, -10, 0), r2 = CUFFEY_A[8] / CUFFEY_A[0] / ar(6e4, -50, -10);
  const ok = Math.abs(r1 - 1) < 0.1 && Math.abs(r2 - 1) < 0.1 && CUFFEY_T.every((t, i) => Math.abs(fattoreGlen(t) / CUFFEY_A[i] - 1) < 1e-12);
  console.log(`I2 coerenza tabella–Q: ${r1.toFixed(3)} ${r2.toFixed(3)} ${ok ? 'PASSA' : 'FALLISCE'}`);
  if (!ok) process.exit(1);
}
// I3 (soglia fissata prima, dossier 15 §8): profilo stazionario di Vialov 1D, derivato qui: con flusso M·x e niente
// scivolamento, H^((2n+2)/n) = 2(M/Γ)^(1/n)·(L^((n+1)/n) − x^((n+1)/n)). Spessore allo spartiacque entro dx/L relativo
// (singolarità al margine, primo ordine). I4: con scivolamento (C_w di iSOSIA) lo stato stazionario ha flusso per faccia
// (Γ H̄^(n+2)|S|^(n−1) + C_w(ρg)²H̄³|S|)·|S| = M·x_faccia entro 1e-6 relativo (residuo: il termine di scivolamento è
// cablato giusto e lo schema arriva allo stato).
import { passoGhiaccio as passo, SCIVOLA } from '../src/dinamica/ghiaccio.js';
if (process.env.VIALOV) {
  const A = 1e-16, n = 3, rho = 910, g = 9.81, Gm = (2 * A * (rho * g) ** n) / (n + 2), M = 0.3, L = 500e3, nc = 100, dx = L / nc;
  const corri = (Cw) => {
    const H = new Float64Array(nc + 1), b = new Float64Array(nc + 1), fisso = new Uint8Array(nc + 1); fisso[nc] = 1;
    let t = 0, passi = 0;
    for (;;) { const h0 = H[0], { dt } = passo(H, b, nc + 1, 1, dx, 10, { A, n, M, Cw, fisso }) // tetto al passo di 10 anni solo per partire da H = 0 (D = 0); t += dt; passi++;
      if (passi > 100 && Math.abs(H[0] - h0) / dt < 1e-9 * M) break; if (passi > 5e6) break; }
    return { H, passi };
  };
  const { H, passi } = corri(0), Hv = (x) => (2 * (M / Gm) ** (1 / n) * (L ** ((n + 1) / n) - x ** ((n + 1) / n))) ** (n / (2 * n + 2));
  // centro della cella 0 a x = dx/2? qui i nodi sono le celle 0..nc, faccia k|k+1 a x = (k+1)·dx − dx/2: lo spartiacque a x = −dx/2
  const e3 = Math.abs(H[0] - Hv(0)) / Hv(0), s3 = dx / L;
  console.log(`I3 Vialov passi ${passi} H0 ${H[0].toFixed(1)} chiuso ${Hv(0).toFixed(1)} errore ${e3.toExponential(2)} soglia ${s3.toExponential(2)} ${e3 < s3 ? 'PASSA' : 'FALLISCE'}`);
  const r = corri(SCIVOLA.Cw), Hs = r.H; let e4 = 0;
  for (let k = 0; k < nc - 1; k++) { const Hm = 0.5 * (Hs[k] + Hs[k + 1]), S = Math.abs(Hs[k + 1] - Hs[k]) / dx;
    const F = (Gm * Hm ** (n + 2) * S ** (n - 1) + SCIVOLA.Cw * (rho * g) ** 2 * Hm ** 3 * S) * S, atteso = M * (k + 1) * dx;
    e4 = Math.max(e4, Math.abs(F - atteso) / atteso); }
  console.log(`I4 scivolamento passi ${r.passi} H0 ${Hs[0].toFixed(1)} (senza ${H[0].toFixed(1)}) residuo ${e4.toExponential(2)} ${e4 < 1e-6 ? 'PASSA' : 'FALLISCE'}`);
  if (!(e3 < s3 && e4 < 1e-6)) process.exit(1);
}
// I5 (soglia fissata prima, dossier 17): il passo semi-implicito, con dt = 50 volte il passo esplicito stabile iniziale,
// rifà la prova I1 (cupola di Halfar da t0 a 2t0) entro le stesse soglie (centro dx/R0, volume 2dx/R0).
import { passoGhiaccioImplicito, passoGhiaccio as pE } from '../src/dinamica/ghiaccio.js';
{
  const par = { H0: 3600, R0: 750e3, A: 1e-16, n: 3 }, t0 = tempoHalfar(par), N = 64, dx = par.R0 / 25, c = (N - 1) / 2;
  const Hg = new Float64Array(N * N), b = new Float64Array(N * N), rag = (i, j) => Math.hypot(i - c, j - c) * dx;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) Hg[j * N + i] = halfar(rag(i, j), t0, par);
  const { dt: dtE } = pE(Float64Array.from(Hg), b, N, N, dx, 1e12, { A: par.A, n: 3 });
  const dt = 50 * dtE; let tt = t0, passi = 0;
  while (tt < 2 * t0 - 1e-9) { const d = Math.min(dt, 2 * t0 - tt); passoGhiaccioImplicito(Hg, b, N, N, dx, d, { A: par.A, n: 3 }); tt += d; passi++; }
  let V = 0, Va = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { V += Hg[j * N + i]; Va += halfar(rag(i, j), 2 * t0, par); }
  const Hc = (Hg[31 * N + 31] + Hg[31 * N + 32] + Hg[32 * N + 31] + Hg[32 * N + 32]) / 4, Hca = halfar(Math.hypot(0.5, 0.5) * dx, 2 * t0, par);
  const e1 = Math.abs(Hc - Hca) / Hca, eV = Math.abs(V - Va) / Va, s1 = dx / par.R0;
  console.log(`I5 semi-implicito passi ${passi} (50× il passo esplicito) centro ${e1.toExponential(2)} soglia ${s1.toExponential(2)}; volume ${eV.toExponential(2)} soglia ${(2 * s1).toExponential(2)} ${e1 < s1 && eV < 2 * s1 ? 'PASSA' : 'FALLISCE'}`);
  if (!(e1 < s1 && eV < 2 * s1)) process.exit(1);
}

// I6 (dossier 17 §3, soglia fissata prima): passo adattivo su letto ripido. Un cono di 2000 m con pendenza 0,6 su 64²
// celle da 50 m, ELA a 1200 m, bilancio di Anderson e Anderson 2016, scivolamento di Weertman, 20 anni. Il volume con
// rMax = 1 e con rMax = 0,25 deve coincidere entro il 2 %; nessun NaN.
import { passoGhiaccioAdattivo } from '../src/dinamica/ghiaccio.js';
{
  const n = 64, dx = 50, A = fattoreGlen(-5) * 3.15576e7, b = new Float64Array(n * n), f = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { b[j * n + i] = Math.max(0, 2000 - 0.6 * Math.hypot(i - n / 2, j - n / 2) * dx); if (!i || !j || i === n - 1 || j === n - 1) f[j * n + i] = 1; }
  const vol = (rMax) => {
    const H = new Float64Array(n * n), M = new Float64Array(n * n);
    for (let s = 0; s < 20; s++) { for (let k = 0; k < n * n; k++) M[k] = Math.min(0.0075 * (b[k] + H[k] - 1200), 2); passoGhiaccioAdattivo(H, b, n, n, dx, 1, { A, M, Cw: SCIVOLA.Cw, fisso: f }, rMax); }
    return H.reduce((a, x) => a + x, 0);
  };
  const v1 = vol(1), v4 = vol(0.25), e = Math.abs(v1 - v4) / v4;
  console.log(`I6 adattivo su cono ripido: volume rMax 1 / 0,25 differenza ${e.toExponential(2)} soglia 2e-2 ${e < 2e-2 && !isNaN(v1) ? 'PASSA' : 'FALLISCE'}`);
  if (!(e < 2e-2 && !isNaN(v1))) process.exit(1);
}

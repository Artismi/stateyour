// salto_gas.mjs — LA PROVA DEL SALTO VISIVO DEL GAS (compito 2; criterio del dossier 2_finestre_senza_salti.md §0.1, m1 e m2):
// NM molecole di azoto a 298,15 K, fotogrammi di 60 fs. Riferimento: il volo libero continuo (senza finestre), ripiegato a
// triangolo, per 10 volte tanti fotogrammi. Provati: il volo di prima (dente di sega, ogni finestra riparte da un punto
// uniforme: DEVE FALLIRE) e il nuovo (triangolo + ponte di Lévy) con W = n·τc, n = 4, 16, 64, 256: il primo che passa.
// Pressione: 100 atm (urti fitti, la prova è veloce; la legge è la stessa a ogni densità: conta n = W/τc).
// Lanciare: node strumenti/nodo.cjs strumenti/salto_gas.mjs [NM=400]
import { urtoGas, voloGas, valoreVolo, triangolo } from '../src/dinamica/volo_gas.js';
import { CRITICI } from '../src/molecole_pdb/bagno.js';
import { serie } from '../src/camera/eredita.js';
import { ln, cosen } from '../src/dinamica/mate.js';
const NM = Number(process.argv[2] || 400), T = 298.15, n = ((100 * 101325) / (1.380649e-23 * T)) * 1e-30, FT = 60;
const V0 = voloGas(urtoGas({ specie: [{ nome: 'N2', y: 1, m: 28.014 }] }, CRITICI), 28.014, n, T);
console.log(`τc = ${V0.tc.toFixed(1)} fs, a = ${V0.a.toFixed(2)} Å, σ_v = ${V0.sv.toExponential(3)} Å/fs`);
const misure = (traiettorie, F) => { const m = []; for (let f = 1; f <= F; f++) { let s = 0, mx = 0; for (const X of traiettorie) { let d2 = 0; for (let e = 0; e < 3; e++) { let d = X[3 * f + e] - X[3 * (f - 1) + e]; d2 += d * d; } const d = Math.sqrt(d2); s += d; if (d > mx) mx = d; } m.push([s / traiettorie.length, mx]); } return m; };
// il riferimento: volo libero continuo, a triangolo
const libero = (q, F) => { const s = serie('salto gas', `libero ${q}`); let i = 0; const u = () => Math.min(1 - 1e-12, Math.max(1e-12, s(i++))), g = () => Math.sqrt(-2 * ln(u())) * cosen(2 * Math.PI * u());
  const X = new Float64Array(3 * (F + 1)); let p = [(u() - 0.5) * V0.a, (u() - 0.5) * V0.a, (u() - 0.5) * V0.a], v = [0, 0, 0], resto = 0, t = 0;
  for (let f = 0; f <= F; f++) { const tf = f * FT; while (t < tf) { if (resto <= 0) { v = [V0.sv * g(), V0.sv * g(), V0.sv * g()]; resto = -V0.tc * ln(u()); } const d = Math.min(resto, tf - t); for (let e = 0; e < 3; e++) p[e] += v[e] * d; resto -= d; t += d; }
    for (let e = 0; e < 3; e++) X[3 * f + e] = triangolo(p[e], V0.a); } return X; };
const inviluppo = (m) => [0, 1].map((c) => m.reduce((a, v) => [Math.min(a[0], v[c]), Math.max(a[1], v[c])], [Infinity, -Infinity]));
const giudica = (nome, m, env) => { let ok = true; const r = [0, 1].map((c) => { const [lo, hi] = m.reduce((a, v) => [Math.min(a[0], v[c]), Math.max(a[1], v[c])], [Infinity, -Infinity]), fuori = m.filter((v) => v[c] < env[c][0] || v[c] > env[c][1]).length; if (fuori) ok = false;
  return `${['m1 medio', 'm2 massimo'][c]}: [${lo.toFixed(4)}, ${hi.toFixed(4)}] contro [${env[c][0].toFixed(4)}, ${env[c][1].toFixed(4)}]${fuori ? ` FUORI in ${fuori}` : ''}`; });
  console.log(`${ok ? 'PASSA ' : 'FALLISCE'} ${nome} (${m.length} fotogrammi)\n   ` + r.join('\n   ')); return ok; };
const traiett = (f, F, t0) => { const X = new Float64Array(3 * (F + 1)), o = [0, 0, 0]; for (let k = 0; k <= F; k++) { f(t0 + k * FT, o); X.set(o, 3 * k); } return X; };
// il volo di prima (dente di sega, finestre che ripartono), attorno a un confine di finestra
{ const W = 20000, F = Math.round((2 * W) / FT), t0 = W - F * FT / 2, env = inviluppo(misure(Array.from({ length: NM }, (_, q) => libero(q, 10 * F)), 10 * F));
  const vecchio = (q) => { const sf = (k) => serie('salto gas', `vecchio ${q} finestra ${k}`), V = { ...V0 }; return (tau, out) => { const k = Math.floor(tau / W), t = tau - k * W;
    if (V.k !== k) { const s = sf(k); let i = 0; const u = () => Math.min(1 - 1e-12, Math.max(1e-12, s(i++))), g = () => Math.sqrt(-2 * ln(u())) * cosen(2 * Math.PI * u()); const tr = []; let a = 0, p = [(u() - 0.5) * V.a, (u() - 0.5) * V.a, (u() - 0.5) * V.a];
      while (a < W) { const v = [V.sv * g(), V.sv * g(), V.sv * g()], d = -V.tc * ln(u()); tr.push({ t0: a, p, v }); p = p.map((x, e) => x + v[e] * d); a += d; } V.k = k; V.tr = tr; }
    let j = V.tr.length - 1; while (V.tr[j].t0 > t) j--; const r = V.tr[j]; for (let e = 0; e < 3; e++) { const x = r.p[e] + r.v[e] * (t - r.t0); out[e] = x - V.a * Math.round(x / V.a); } return out; }; };
  giudica('il volo di prima (W = 20 ps, dente di sega)', misure(Array.from({ length: NM }, (_, q) => traiett(vecchio(q), F, t0)), F), env); }
for (const nW of [4, 16, 64, 256]) {
  const W = nW * V0.tc, F = Math.round((2 * W) / FT), t0 = W - F * FT / 2;
  const env = inviluppo(misure(Array.from({ length: NM }, (_, q) => libero(q, 10 * F)), 10 * F));
  const nuovo = (q) => { const V = { ...V0 }, sf = (k) => serie('salto gas', `nuovo ${q} finestra ${k}`); return (tau, out) => valoreVolo(V, sf, 0, W, tau, out); };
  if (giudica(`triangolo + ponte di Lévy, W = ${nW}·τc = ${(W / 1000).toFixed(2)} ps`, misure(Array.from({ length: NM }, (_, q) => traiett(nuovo(q), F, t0)), F), env)) { console.log(`\nn scelto = ${nW} (W = ${nW}·τc)`); break; }
}

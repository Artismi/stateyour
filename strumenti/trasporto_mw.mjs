// trasporto_mw.mjs — η E κ_T DELL'ACQUA mW (compito 4; metodi e finestre fissati prima nel dossier 4_trasporto_mw.md §0).
// Scatola di acqua_mw.js (1000 molecole, 298,15 K, periodica, NVE a interi). Per ogni corsa: 500 passi di riscaldamento, poi
// PASSI passi; ogni 2 passi il tensore degli sforzi (sforzi_mw.js: viriale alle posizioni del passo, velocità a metà passo:
// uno sfasamento di 5 fs, trascurabile per l'autocorrelazione) → le 5 componenti del deviatore; ogni 20 passi S(k) sui
// vettori della scatola con |n|² ≤ 16 (k ≤ 0,81 Å⁻¹).
//   η: V/(kT)·∫⟨P(0)P(t)⟩dt per componente, media delle 5; il valore è la media dell'integrale corrente fra 2 e 4 ps.
//   κ_T: S(k) = S₀ + a·k² adattato sui gusci (media per |n|²) con k < 0,8 Å⁻¹; κ_T = S₀/(ρkT).
// Stampa una riga JSON per corsa (le corse si sommano con: node strumenti/nodo.cjs strumenti/trasporto_mw.mjs somma file…).
// Lanciare: node strumenti/nodo.cjs strumenti/trasporto_mw.mjs corsaDa corsaA [PASSI=10000]
import { readFileSync } from 'node:fs';
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, scatolaMW, usaNucleo, DT } from '../src/dinamica/mw_reversibile.js';
import { viriale, KCAL_MOL_A3_PA } from '../src/dinamica/sforzi_mw.js';
import { serie } from '../src/camera/eredita.js';
const KB = 1.380649e-23, KCAL = 0.0019872041, CONV = 4.184e-4, T = 298.15, ATM = 101325;
if (process.argv[2] === 'somma') {
  const righe = process.argv.slice(3).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)));
  const ms = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return [m, Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1) / a.length)]; };
  const [em, ee] = ms(righe.map((r) => r.eta)), [km, ke] = ms(righe.map((r) => r.kappa)), [sm, se] = ms(righe.map((r) => r.S0));
  console.log(`${righe.length} corse`);
  console.log(`η (GK, plateau 2–4 ps) = ${(em * 1e3).toFixed(3)} ± ${(ee * 1e3).toFixed(3)} mPa·s`);
  console.log(`S(0) = ${sm.toFixed(4)} ± ${se.toFixed(4)};  κ_T = ${(km * ATM * 1e5).toFixed(3)} ± ${(ke * ATM * 1e5).toFixed(3)} ·10⁻⁵ atm⁻¹  (mW pubblicato 1,9; tolleranza 3σ + 0,05 = ±${(3 * ke * ATM * 1e5 + 0.05).toFixed(3)}: ${Math.abs(km * ATM * 1e5 - 1.9) <= 3 * ke * ATM * 1e5 + 0.05 ? 'DENTRO' : 'FUORI'})`);
  const etaT = righe[0].etaT.map((_, l) => righe.reduce((a, r) => a + r.etaT[l], 0) / righe.length);
  console.log('η(t) mPa·s a t (ps): ' + [0.1, 0.2, 0.5, 1, 1.5, 2, 3, 4].map((t) => `${t}:${(etaT[Math.round((t * 1000) / 20)] * 1e3).toFixed(3)}`).join(' '));
  process.exit(0);
}
const da = Number(process.argv[2] || 0), a = Number(process.argv[3] || da), PASSI = Number(process.argv[4] || 10000), { pos, L } = scatolaMW(TEMPLATE_MW), N = pos.length / 3, V = L ** 3, rho = N / V;
usaNucleo(null);
const vettori = []; for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = 0; z <= 4; z++) { const n2 = x * x + y * y + z * z; if (!n2 || n2 > 16 || (z === 0 && (y < 0 || (y === 0 && x < 0)))) continue; vettori.push([x, y, z, n2]); }
for (let c = da; c <= a; c++) {
  const s = serie('trasporto mW', `corsa ${c}`); let q = 0; const S = creaStato(pos, L, T, () => Math.min(1 - 1e-12, Math.max(1e-12, s(q++))));
  for (let k = 0; k < 500; k++) avanti(S);
  const M = PASSI / 2, P5 = Array.from({ length: 5 }, () => new Float64Array(M)), Sk = new Map(); let nS = 0;
  for (let n = 1; n <= PASSI; n++) { avanti(S);
    if (n % 2 === 0) { const W = viriale(S), P = new Float64Array(9);
      for (let i = 0; i < N; i++) { const v = [0, 1, 2].map((e) => (S.V[3 * i + e] * S.u) / DT); for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) P[3 * x + y] += (S.massa[i] * v[x] * v[y]) / CONV; }
      for (let q2 = 0; q2 < 9; q2++) P[q2] = (P[q2] + W[q2]) / V;
      const m = n / 2 - 1; P5[0][m] = P[1]; P5[1][m] = P[2]; P5[2][m] = P[5]; P5[3][m] = (P[0] - P[4]) / 2; P5[4][m] = (P[4] - P[8]) / 2;
    if (n % 20 === 0) { nS++; const X = S.X, u = S.u; for (const [x, y, z, n2] of vettori) { const kx = (2 * Math.PI * x) / L, ky = (2 * Math.PI * y) / L, kz = (2 * Math.PI * z) / L; let re = 0, im = 0;
      for (let i = 0; i < N; i++) { const f = kx * X[3 * i] * u + ky * X[3 * i + 1] * u + kz * X[3 * i + 2] * u; re += Math.cos(f); im += Math.sin(f); }
      const e = Sk.get(n2) || [0, 0]; e[0] += (re * re + im * im) / N; e[1]++; Sk.set(n2, e); } } }
  // η: autocorrelazione fino a 4 ps (200 ritardi da 20 fs), origini a ogni campione
  const LAG = 201, acf = new Float64Array(LAG);
  for (const p of P5) { let m = 0; for (const x of p) m += x / M; for (let l = 0; l < LAG; l++) { let s2 = 0; for (let o = 0; o + l < M; o++) s2 += (p[o] - m) * (p[o + l] - m); acf[l] += s2 / (M - l) / 5; } }
  const kT = KCAL * T, etaT = new Float64Array(LAG); for (let l = 1; l < LAG; l++) etaT[l] = etaT[l - 1] + ((acf[l - 1] + acf[l]) / 2) * 20 * (V / kT); // (kcal/mol/Å³)·fs
  const conv = KCAL_MOL_A3_PA * 1e-15, etaPa = Array.from(etaT, (x) => x * conv); let pl = 0, np = 0; for (let l = 100; l <= 200; l++) { pl += etaPa[l]; np++; }
  // κ_T
  const pk = [...Sk].map(([n2, [s2, c2]]) => [(2 * Math.PI * Math.sqrt(n2)) / L, s2 / c2]).filter(([k]) => k < 0.8).sort((x, y) => x[0] - y[0]);
  const X2 = pk.map(([k]) => k * k), Yv = pk.map(([, v]) => v), mx = X2.reduce((p, x) => p + x, 0) / X2.length, my = Yv.reduce((p, y) => p + y, 0) / Yv.length, sl = X2.reduce((p, x, i) => p + (x - mx) * (Yv[i] - my), 0) / X2.reduce((p, x) => p + (x - mx) ** 2, 0), S0 = my - sl * mx;
  const kappa = S0 / (rho * 1e30 * KB * T); // 1/Pa
  console.log(JSON.stringify({ corsa: c, passi: PASSI, eta: pl / np, S0, kappa, Sk: pk.map(([k, v]) => [+k.toFixed(4), +v.toFixed(4)]), etaT: etaPa.filter((_, l) => l % 1 === 0) }));
}

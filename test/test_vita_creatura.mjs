// La creatura: derivate esatte, cibo conservato, energia del nuoto. Dossier 24.
import { mondo, VITA as V } from '../src/vita/creatura.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
const R0 = 3e-3, nx = 26, ny = 7, nz = 13, h = R0 / 3.5, W = mondo({ nx, ny, nz, h, V, R0 }), N = W.N, n = () => W.f64(), x = { T: n(), Z: n(), M: n(), S: n(), B: n(), ac: [n(), n()], f: 8, ff: 20, qm: 0.7, fame: 50 };
for (let c = 0; c < N; c++) { const X = W.X[c] + 0.5 - nx / 2, Y = W.Y[c] + 0.5, Z = W.Z[c] + 0.5 - nz / 2, r = 0.95 / (1 + Math.exp(5 * (Math.hypot(X / 9, Y / (2.6 - 0.11 * X), Z / (3 + Math.max(0, X) * 0.12)) - 1))); x.T[c] = r * 0.4; x.Z[c] = r * (X < -3 ? 0.3 : 0.1); x.M[c] = r * 0.2; x.B[c] = r * (0.1 + 0.1 * Math.cos(X)); x.S[c] = r - x.T[c] - x.Z[c] - x.M[c] - x.B[c]; x.ac[0][c] = Math.cos(X * 0.35); x.ac[1][c] = -Math.sin(X * 0.35); }
const g = { T: n(), Z: n(), M: n(), S: n(), B: n(), A: [n(), n()] }, r = W.valuta(x, g), J = () => W.valuta(x).J;
ok(r.resa > 0 && r.resa < 1, `non mangia più del cibo che entra (resa ${r.resa.toExponential(2)})`);
ok(r.residuo < 1e-8, 'il cibo converge');
let peggio = 0; for (const c of [W.ix(5, 0, 6), W.ix(9, 2, 6), W.ix(18, 1, 3), W.ix(20, 0, 7)]) for (const [A, G] of [[x.T, g.T], [x.Z, g.Z], [x.M, g.M], [x.S, g.S], [x.B, g.B], [x.ac[0], g.A[0]], [x.ac[1], g.A[1]]]) { const v = A[c], e = 2e-4; A[c] = v + e; const a = J(); A[c] = v - e; const b = J(); A[c] = v; peggio = Math.max(peggio, Math.abs((a - b) / 2 / e - G[c]) / (Math.abs(G[c]) + 0.02)); }
ok(peggio < 0.03, `derivate nei punti (scarto massimo ${peggio.toFixed(4)})`);
for (const [k, d] of [['f', g.f], ['ff', g.ff], ['qm', g.c]]) { const v = x[k], e = 1e-3; x[k] = v * (1 + e); const a = J(); x[k] = v * (1 - e); const b = J(); x[k] = v; ok(Math.abs((a - b) / 2 / e - d) < 0.01 * Math.abs(d) + 1e-4, `derivata di ${k}`); }
const s = r.nuoto, st = s.st, K = (v, i) => (v[i - 1] - 2 * v[i] + v[i + 1]) / h / h; let P = 0; for (let i = 1; i < nx - 1; i++) P -= 0.5 * st.om * (st.Mr[i] * K(s.H[1], i) - st.Mi[i] * K(s.H[0], i)) * h;
ok(P > 0.5 * V.rhoW * s.Cd * Math.PI * R0 * R0 * s.U ** 3, 'i muscoli lavorano più di quanto serve per avanzare');
process.exit(rossi ? 1 : 0);

// Chi sta fermo (passo 7): corpo intero senza specchio, poggia sul fondo, l'acqua arriva con la corrente. Derivate esatte, cibo conservato. Dossier 24.
import { mondo, VITA } from '../src/vita/creatura.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
for (const cibo of ['acqua', 'sciolto', 'luce']) {
const V = { ...VITA, cibo };
const R0 = 3e-3, nx = 14, ny = 14, nz = 14, h = R0 / 3.5, W = mondo({ nx, ny, nz, h, V, R0, fermo: true }), N = W.N, n = () => W.f64(), x = { T: n(), Z: n(), M: n(), S: n(), B: n(), ac: [n(), n()], f: 8, ff: 20, qm: 0.7, fame: 50 };
ok(!W.sp, `${cibo}: corpo intero`);
for (let c = 0; c < N; c++) { const X = W.X[c] + 0.5 - nx / 2, Y = W.Y[c] + 0.5 - ny / 2 - 1.3, Z = W.Z[c] + 0.5 - 4, r = 0.95 / (1 + Math.exp(5 * (Math.hypot(X / 4, Y / (3 + 0.2 * X), Z / 4) - 1))); x.T[c] = r * (0.3 + 0.1 * Math.sin(Y)); x.Z[c] = r * (X < -1 ? 0.3 : 0.1); x.M[c] = r * 0.1; x.B[c] = r * (0.1 + 0.1 * Math.cos(X + Z)); x.S[c] = r - x.T[c] - x.Z[c] - x.M[c] - x.B[c]; x.ac[0][c] = 1; }
const g = { T: n(), Z: n(), M: n(), S: n(), B: n(), A: [n(), n()] }, r = W.valuta(x, g), J = () => W.valuta(x).J;
ok(r.fermo && r.U === 0, `${cibo}: non nuota`);
ok(r.resa > 0 && r.resa < 1, `${cibo}: non mangia più del cibo che entra (resa ${r.resa.toExponential(2)})`);
ok(r.residuo < 1e-8, `${cibo}: il cibo converge`);
let peggio = 0; for (const c of [W.ix(5, 3, 2), W.ix(7, 9, 4), W.ix(9, 6, 0), W.ix(4, 8, 6), W.ix(8, 4, 3)]) for (const [A, G] of [[x.T, g.T], [x.Z, g.Z], [x.M, g.M], [x.S, g.S], [x.B, g.B]]) { const v = A[c], e = 2e-4; A[c] = v + e; const a = J(); A[c] = v - e; const b = J(); A[c] = v; peggio = Math.max(peggio, Math.abs((a - b) / 2 / e - G[c]) / (Math.abs(G[c]) + 0.02)); }
ok(peggio < 0.03, `${cibo}: derivate nei punti (scarto massimo ${peggio.toFixed(4)})`);
{ const v = x.f, e = 1e-3; x.f = v * (1 + e); const a = J(); x.f = v * (1 - e); const b = J(); x.f = v; ok(Math.abs((a - b) / 2 / e - g.f) < 0.01 * Math.abs(g.f) + 1e-4, `${cibo}: derivata di f`); }
}
process.exit(rossi ? 1 : 0);

// Muscoli e ossa crescono insieme: corpo e acqua accoppiati, aggiunti, crescita. Dossier 24, passo 6.
import { denso, accoppia, insieme } from '../src/vita/insieme.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
let w = 7; const caso = () => ((w = (w * 16807) % 2147483647) / 2147483647) * 2 - 1, vett = (n) => Float64Array.from({ length: n }, caso), mat = (n) => Array.from({ length: n }, () => vett(n)); // numeri fissi solo per provare l'algebra
{ const M = [mat(9), mat(9)], x = [vett(9), vett(9)], b = [0, 1].map((z) => Float64Array.from({ length: 9 }, (_, i) => { let t = 0; for (let j = 0; j < 9; j++) t += z ? M[0][i][j] * x[1][j] + M[1][i][j] * x[0][j] : M[0][i][j] * x[0][j] - M[1][i][j] * x[1][j]; return t; })), y = denso(M, b); ok(Math.max(...[0, 1].map((z) => Math.max(...y[z].map((v, i) => Math.abs(v - x[z][i]))))) < 1e-10, 'sistema complesso esatto'); }
{ const n = 12, fette = Array.from({ length: n }, (_, i) => i + 3), Q = mat(n), C = Q.map((a) => Float64Array.from(Q, (c) => a.reduce((t, v, i) => t + v * c[i], 0))), z = () => Array.from({ length: 5 }, () => vett(20)), M = accoppia({ C, fette, h: 1e-3, Z: [z(), z()], delta: 0.3 }), g = [vett(n), vett(n)], v = [vett(n), vett(n)], H = M.onda(g), e = M.aggiunto(v), re = (a, c) => a[0].reduce((t, x, i) => t + x * c[0][i] - a[1][i] * c[1][i], 0), F = M.forza(H);
  ok(Math.abs(re(v, H) / re(e, g) - 1) < 1e-9, 'aggiunto coerente con l’onda'); ok([0, 1].every((k) => Math.abs(F[k].reduce((t, x) => t + x, 0)) < 1e-9 * F[k].reduce((t, x) => t + Math.abs(x), 0)), 'il corpo nell’acqua non ha forza netta'); }
const nx = 26, ny = 7, nz = 13, h = 3e-3 / 3.5, N = nx * ny * nz, A = () => new Array(N).fill(0), b = { n: [nx, ny, nz], h, d: A(), P: [A(), A(), A(), A(), A()], fase: [A(), A()], Hzf: 20, fuga: 100 };
for (let q = 0; q < N; q++) { const X = (q % nx) + 0.5 - nx / 2, Y = (((q / nx) | 0) % ny) + 0.5, Z = ((q / nx / ny) | 0) + 0.5 - nz / 2, r = Math.hypot((X + 5) / 6, Y / 4, Z / 4.5) < 1 || (X > 0 && X < 9 && Y < 3 && Math.abs(Z) < 2.1) || (X > 7 && X < 10 && Y < 1 && Math.abs(Z) < 6) ? 1 : 0, m = X > -3 && X < 7 && Y > 1 ? 0.4 : 0; b.d[q] = 100 * r; [0.3, 0.1, m, 0.5 - m, 0.1].forEach((v, t) => (b.P[t][q] = 100 * r * v)); b.fase[0][q] = 30 * Math.cos(X * 0.25); b.fase[1][q] = 30 * Math.sin(X * 0.25); }
const r = insieme(b, { giri: 40, chiudi: 14 }), V = r.storia.at(-1);
ok(r.storia.every((s) => s.res < 1e-5), 'sforzi risolti a ogni giro');
ok(V.muscolo <= r.prima.muscolo * 1.001, `non usa più muscolo di prima (${(V.muscolo / r.prima.muscolo).toFixed(3)})`);
ok(r.corsa > r.prima.corsa, `a parità di muscolo scatta più veloce (${(r.prima.corsa * 1e3).toFixed(0)} → ${(r.corsa * 1e3).toFixed(0)} mm/s)`);
ok(r.C.indici.every((q, e) => r.C.P[2][q] + r.osso[e] <= (r.dentro[q] ? Math.max(1e-5, b.P[2][q] / 100 + b.P[3][q] / 100 + 1e-5) : 1.00001)), 'muscolo e osso stanno nel posto che c’è');
ok(r.C.indici.every((q) => r.dentro[q] || (r.riempie[q] && r.C.d[q] === 1)), 'lo strato nuovo è corpo pieno');
process.exit(rossi ? 1 : 0);

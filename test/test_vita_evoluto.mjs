// test_vita_evoluto.mjs — il corpo evoluto calcolato: derivate esatte (flusso, cibo, ossigeno, meccanica, nuoto), il calcolo migliora, stesso indirizzo = stesso corpo.
import assert from 'node:assert';
import { evoluto } from '../src/vita/evoluto.js';
for (const cibo of ['particelle', 'sciolto']) { const b = evoluto('prova/evoluto', { celle: 10, giri: 0, U: 1e-3, cibo }), { N, T, Z } = b, gT = new Float64Array(N), gZ = new Float64Array(N); b.valuta(T, Z, { gT, gZ }); const max = Math.max(...gT.map(Math.abs));
  for (const i of [b.ix(6, 5, 5), b.ix(3, 5, 5), b.ix(6, 2, 5), b.ix(9, 5, 6), b.ix(2, 2, 2)]) for (const [A, g] of [[T, gT], [Z, gZ]]) { const v = A[i], e = 1e-3; A[i] = v + e; const p = b.valuta(T, Z).J; A[i] = v - e; const m = b.valuta(T, Z).J; A[i] = v; assert(Math.abs((p - m) / 2 / e - g[i]) < 5e-3 * max, `${cibo} ${i}: ${(p - m) / 2 / e} ${g[i]}`); } }
// meccanica: un corpo snello con fasi opposte ai lati deve nuotare; la velocità ha derivate esatte; senza fase opposta non nuota quasi
{ const b = evoluto('prova/evoluto', { celle: 10, giri: 0, raggio: 3e-3, vita: { tol: 1e-12 } }), { N, n: [nx, ny, nz] } = b, T = new Float64Array(N), M = T.slice(), S = T.slice(), A = [T.slice(), T.slice(), T.slice()];
  for (let c = 0; c < N; c++) { const i = (c % nx) - nx / 2 + 0.5, j = (((c / nx) | 0) % ny) - ny / 2 + 0.5, k = ((c / (nx * ny)) | 0) - nz / 2 + 0.5, r = 0.95 / (1 + Math.exp(6 * (Math.hypot(i / 6, j / 1.6, k / 2.2) - 1))); T[c] = r * 0.4; M[c] = r * (i < 2 ? 0.5 : 0.1); S[c] = r - T[c] - M[c]; A[0][c] = Math.tanh(j); }
  const rho = () => T.map((x, i) => x + M[i] + S[i]), U = () => b.mec.nuoto(rho(), M, S, A, 2).U, v = U(), q = b.mec.derivate(1), i = b.ix(nx >> 1, (ny >> 1) + 1, nz >> 1), e = 1e-2, d = (X) => { const z = X[i]; X[i] = z + e; const p = U(); X[i] = z - e; const m = U(); X[i] = z; return (p - m) / 2 / e; };
  for (const [a, g] of [[d(T), q.r[i]], [d(M), q.r[i] + q.M[i]], [d(S), q.r[i] + q.S[i]], [d(A[0]), q.A[0][i]]]) assert(Math.abs(a / g - 1) < 0.02, `meccanica ${a} ${g}`);
  for (let c = 0; c < N; c++) A[0][c] = 1; assert(U() < 0.01 * v, `fase uguale nuota ${U()} contro ${v}`); }
const a = evoluto('prova/evoluto', { celle: 10, giri: 60, U: 1e-3 }), b = evoluto('prova/evoluto', { celle: 10, giri: 60, U: 1e-3 });
assert.equal(a.R, b.R); assert(a.R < 0.2 * a.primo.R, `${a.primo.R} → ${a.R}`);
for (const q of ['o', 'e', 'p', 's']) { const m = a.campi[q].reduce((t, x) => Math.min(t, x), 0); assert(m > -1e-6, `${q} negativo ${m}`); }
assert(Math.max(...a.campi.o) < 1.0001); // il cibo si addensa contro una parete che lo trattiene, ma non può essere più fitto del tessuto: 10⁴ mol C/m³
assert(Math.max(...a.campi.p) * a.fame < 1e4, `cibo impossibile ${Math.max(...a.campi.p) * a.fame}`);
console.log('ok evoluto');

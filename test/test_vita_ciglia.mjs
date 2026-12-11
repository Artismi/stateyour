// Ciglia che pompano l'acqua (passo 7b, dossier 24): derivate esatte rispetto al tessuto ciliato, la pompa muove l'acqua
// anche a corpo fermo, il costo è quello dichiarato, senza ciglia nulla cambia.
import { mondo, VITA } from '../src/vita/creatura.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
const R0 = 3e-3, nx = 26, ny = 7, nz = 13, h = R0 / 3.5;
const prepara = (V, conC) => { const W = mondo({ nx, ny, nz, h, V, R0 }), N = W.N, n = () => W.f64(), x = { T: n(), Z: n(), M: n(), S: n(), B: n(), C: n(), ac: [n(), n()], f: 8, ff: 20, qm: 0.7, fame: 50 };
  for (let c = 0; c < N; c++) { const X = W.X[c] + 0.5 - nx / 2, Y = W.Y[c] + 0.5, Z = W.Z[c] + 0.5 - nz / 2, r = 0.95 / (1 + Math.exp(5 * (Math.hypot(X / 9, Y / (2.6 - 0.11 * X), Z / (3 + Math.max(0, X) * 0.12)) - 1)));
    // corpo spugnoso: metà del volume, una parte ciliata
    const sp = 0.55 * r; x.T[c] = sp * 0.3; x.Z[c] = sp * 0.15; x.M[c] = sp * 0.15; x.B[c] = sp * 0.1; x.C[c] = conC ? sp * 0.2 : 0; x.S[c] = sp - x.T[c] - x.Z[c] - x.M[c] - x.B[c] - x.C[c]; x.ac[0][c] = Math.cos(X * 0.35); x.ac[1][c] = -Math.sin(X * 0.35); }
  return { W, x }; };
const Vf = { ...VITA, cibo: 'acqua', Vp: 0, ciglia: true };
// 1. senza ciglia (C = 0) il risultato è identico a quello di un corpo senza campo C
{ const a = prepara(Vf, false), b = prepara(Vf, false); delete b.x.C; const ra = a.W.valuta(a.x), rb = b.W.valuta(b.x); ok(ra.J === rb.J && ra.resa === rb.resa, `senza ciglia nulla cambia (J ${ra.J.toFixed(6)})`); }
// 2. derivate rispetto a C (e agli altri tipi) contro differenze centrali
{ const { W, x } = prepara(Vf, true), n = () => W.f64(), g = { T: n(), Z: n(), M: n(), S: n(), B: n(), C: n(), A: [n(), n()] }, r = W.valuta(x, g), J = () => W.valuta(x).J;
  ok(r.residuo < 1e-8, `il cibo converge (residuo ${r.residuo.toExponential(1)})`);
  let peggio = 0; for (const c of [W.ix(5, 0, 6), W.ix(9, 2, 6), W.ix(13, 1, 7), W.ix(18, 1, 3), W.ix(20, 0, 7)]) for (const [A, G] of [[x.C, g.C], [x.T, g.T], [x.S, g.S]]) { const v = A[c], e = 2e-4; A[c] = v + e; const a = J(); A[c] = v - e; const b = J(); A[c] = v; peggio = Math.max(peggio, Math.abs((a - b) / 2 / e - G[c]) / (Math.abs(G[c]) + 0.02)); }
  ok(peggio < 0.03, `derivate nei punti, ciglia comprese (scarto massimo ${peggio.toFixed(4)})`);
  // 3. costo esatto
  let Vc = 0; for (let i = 0; i < W.N; i++) Vc += h ** 3 * x.C[i]; const atteso = (Vc * VITA.Pc) / VITA.eta / 478e3; ok(Math.abs(r.ciglia.costo / atteso - 1) < 1e-12, `costo delle ciglia = volume · Pc / (η · 478 kJ/mol C): quota della spesa ${(100 * r.ciglia.quota).toFixed(2)}%`); }
// 4. a corpo quasi fermo (nuoto spento: f piccolo) l'acqua attraversa il corpo solo con le ciglia
{ const a = prepara(Vf, true), b = prepara(Vf, false); a.x.f = b.x.f = 1e-3; a.x.ff = b.x.ff = 1e-3; const ra = a.W.valuta(a.x), rb = b.W.valuta(b.x);
  ok(ra.attraversa > 10 * Math.abs(rb.attraversa) && ra.attraversa > 0, `la pompa muove l'acqua da ferma: attraversa ${ra.attraversa.toExponential(2)} contro ${rb.attraversa.toExponential(2)}; resa ${ra.resa.toExponential(2)} contro ${rb.resa.toExponential(2)}`); }
process.exit(rossi ? 1 : 0);

// test_volo_gas.mjs — il volo libero dei gas (dinamica/volo_gas.js): la legge di Chapman–Enskog e il volo come funzione pura
// del tempo. Le prove: (1) funzione pura (stesso τ, stesso valore, in qualunque ordine); (2) dentro il cubo della molecola;
// (3) i tratti hanno la velocità di Maxwell–Boltzmann (varianza sv² per asse) e la durata media τc, entro 3 errori standard;
// (4) la diffusione dal volo (spostamento non ripiegato) torna con D della legge, entro 3 errori standard.
import { urtoGas, voloGas, valoreVolo } from '../src/dinamica/volo_gas.js';
import { CRITICI } from '../src/molecole_pdb/bagno.js';
import { serie } from '../src/camera/eredita.js';
let ok = true; const prova = (nome, cond, info = '') => { console.log(`${cond ? 'ok ' : 'NO '} ${nome} ${info}`); if (!cond) ok = false; };
const T = 298.15, P = 100 * 101325, n = (P / (1.380649e-23 * T)) * 1e-30; // azoto a 100 atm: urti fitti, la prova è veloce
const u = urtoGas({ specie: [{ nome: 'N2', y: 1, m: 28.014 }] }, CRITICI), V = voloGas(u, 28.014, n, T), W = 20000;
const sf = (k) => serie('prova/volo', `finestra ${k}`);
const A = { ...V }, B = { ...V }, ts = [0, 5000, 19999, 20000, 47000, 3000, 199999];
prova('funzione pura del tempo', ts.every((t) => valoreVolo(A, sf, 0, W, t).join() === valoreVolo({ ...V }, sf, 0, W, t).join()) && [...ts].reverse().every((t) => valoreVolo(B, sf, 0, W, t).join() === valoreVolo({ ...V }, sf, 0, W, t).join()));
prova('dentro il cubo della molecola', ts.every((t) => valoreVolo(A, sf, 0, W, t).every((x) => Math.abs(x) <= V.a / 2 + 1e-9)), `a = ${V.a.toFixed(2)} Å`);
// i tratti di molte finestre
let nv = 0, sv2 = 0, nd = 0, sd = 0, msd = [], C = { ...V };
for (let k = 0; k < 400; k++) { valoreVolo(C, sf, 0, W, k * W); const tr = C.tratti;
  for (let j = 0; j < tr.length; j++) { for (const v of tr[j].v) { nv++; sv2 += v * v; } } nd += tr.length - 1; sd += W;
  // lo spostamento non ripiegato in W
  const fine = tr[tr.length - 1], p = fine.p.map((x, e) => x + fine.v[e] * (W - fine.t0)); msd.push(p.reduce((a, x, e) => a + (x - tr[0].p[e]) ** 2, 0)); }
const var1 = sv2 / nv, eV = V.sv ** 2 * Math.sqrt(2 / nv);
prova('velocità di Maxwell–Boltzmann', Math.abs(var1 - V.sv ** 2) < 3 * eV, `${var1.toExponential(4)} contro ${(V.sv ** 2).toExponential(4)}`);
// (stima di massima verosimiglianza con i tratti tagliati dalla fine della finestra: tempo osservato / urti avvenuti)
const md = sd / nd, eD = V.tc / Math.sqrt(nd);
prova('durata media dei tratti = τc', Math.abs(md - V.tc) < 3 * eD, `${md.toFixed(1)} contro ${V.tc.toFixed(1)} fs`);
// ⟨r²⟩(W) del processo a urti che dimenticano: 6D·(W − τc(1 − e^(−W/τc)))
const m = msd.reduce((a, x) => a + x, 0) / msd.length, s = Math.sqrt(msd.reduce((a, x) => a + (x - m) ** 2, 0) / (msd.length - 1) / msd.length), atteso = 6 * V.D * (W - V.tc * (1 - Math.exp(-W / V.tc)));
prova('diffusione di Chapman–Enskog', Math.abs(m - atteso) < 3 * s, `⟨r²⟩ ${m.toFixed(0)} contro ${atteso.toFixed(0)} Å² (D = ${(V.D * 0.1).toFixed(4)} cm²/s a 100 atm)`);
// (5) CONTINUO (compito 2): ai confini delle finestre e alle facce del cubo lo spostamento in 1 fs resta sotto la velocità
// massima del volo per 1 fs (prima: salti di ~a); soglia fissata prima: 8σ_v·1 fs (una velocità per asse oltre 8σ ha
// probabilità ~10⁻¹⁵).
{ const D = { ...V }; let peggio = 0; for (let k = 1; k <= 50; k++) { const a = valoreVolo(D, sf, 0, W, k * W - 0.5).slice(), b = valoreVolo(D, sf, 0, W, k * W + 0.5).slice(); peggio = Math.max(peggio, ...a.map((x, q) => Math.abs(b[q] - x))); }
  let pf = 0; const E = { ...V }; let x0 = valoreVolo(E, sf, 0, W, 0).slice(); for (let t = 1; t < 3 * W; t += 1) { const x = valoreVolo(E, sf, 0, W, t).slice(); pf = Math.max(pf, ...x.map((y, q) => Math.abs(y - x0[q]))); x0 = x; }
  prova('continuo ai confini delle finestre e alle facce del cubo', peggio < 8 * V.sv && pf < 8 * V.sv * 1.0001, `salto massimo ${peggio.toExponential(2)} e ${pf.toExponential(2)} Å in 1 fs contro 8σ_v = ${(8 * V.sv).toExponential(2)} Å`); }
console.log(ok ? 'tutte le prove passano' : 'QUALCHE PROVA NON PASSA'); if (!ok) process.exit(1);

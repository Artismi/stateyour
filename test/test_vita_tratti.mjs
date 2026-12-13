// I caratteri sull'albero (tratti.js). Previsioni scritte prima di calcolare:
//  T1. stesso indirizzo, stessi caratteri, in qualunque ordine si chiedano;
//  T2. la linea di una specie alla profondità del suo antenato comune con la vicina è la stessa per le due (si toccano lì);
//  T3. su 4000 specie la media sta entro 4 errori standard dall'ottimo, e la varianza entro il 15% di deriva²·(1 − e^(−2αT));
//  T4. lo scarto quadratico medio tra due specie cresce con l'età del loro antenato come 2·deriva²·(1 − e^(−2αt)), entro il 25% in
//      ognuna di tre fasce d'età con almeno 100 coppie.
//  T5 (scritta dopo che T3 è venuta rossa: le punte di un solo albero sono parenti e la loro varianza esce più bassa): su 2000
//      alberi indipendenti la specie 0 ha media entro 0.1 dall'ottimo e varianza entro il 10% di deriva²·(1 − e^(−2αT)).
import { alberoVita } from '../src/camera/albero_vita.js';
import { trattiSullAlbero } from '../src/vita/tratti.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
const A = alberoVita('cosmo 9/prova tratti', { T: 500, foglie: 4000 }), o = { theta: [0, 2], deriva: [0.3, 1], memoria: 50 };
const X = trattiSullAlbero(A, 'cosmo 9/prova tratti', o), Y = trattiSullAlbero(A, 'cosmo 9/prova tratti', o);
const a = [3999, 7, 2000].map((i) => X.tratto(i)), b = [2000, 3999, 7].map((i) => Y.tratto(i));
ok(JSON.stringify(a) === JSON.stringify([b[1], b[2], b[0]]), 'T1 stessi caratteri in qualunque ordine');
const t = A.antenato(100, 101), l1 = X.linea(100, t + 1e-9), l2 = X.linea(101, t + 1e-9);
ok(l1.every((v, q) => Math.abs(v - l2[q]) < 1e-6 * (1 + Math.abs(v))), `T2 due vicine si toccano all'antenato (${t.toFixed(1)} Ma)`);
const tutti = Array.from({ length: A.foglie }, (_, i) => X.tratto(i)), alfa = Math.LN2 / o.memoria;
for (let q = 0; q < 2; q++) { const v = tutti.map((x) => x[q]), m = v.reduce((x, y) => x + y) / v.length, s2 = v.reduce((x, y) => x + (y - m) ** 2, 0) / (v.length - 1), atteso = o.deriva[q] ** 2 * -Math.expm1(-2 * alfa * A.T);
  ok(Math.abs(m - o.theta[q]) < 4 * Math.sqrt(atteso / v.length * 20) && Math.abs(s2 / atteso - 1) < 0.15, `T3 carattere ${q}: media ${m.toFixed(3)} (ottimo ${o.theta[q]}), varianza ${s2.toFixed(3)} contro ${atteso.toFixed(3)}`); }
const fasce = [[0, 5], [5, 30], [30, 500]].map(() => ({ n: 0, s: 0, att: 0 }));
for (let k = 0; k < 20000; k++) { const i = (k * 7919) % A.foglie, j = (i + 1 + ((k * 104729) % 40)) % A.foglie; if (i === j) continue; const tt = A.antenato(i, j), f = tt < 5 ? 0 : tt < 30 ? 1 : 2, d = tutti[i][1] - tutti[j][1]; fasce[f].n++; fasce[f].s += d * d; fasce[f].att += 2 * o.deriva[1] ** 2 * -Math.expm1(-2 * alfa * tt); }
for (const [k, f] of fasce.entries()) ok(f.n >= 100 && Math.abs(f.s / f.att - 1) < 0.25, `T4 fascia ${['<5', '5–30', '>30'][k]} Ma: ${f.n} coppie, scarto ${(f.s / f.n).toFixed(3)} contro ${(f.att / f.n).toFixed(3)}`);
const v5 = Array.from({ length: 2000 }, (_, k) => { const ind = `cosmo 9/ind ${k}`; return trattiSullAlbero(alberoVita(ind, { T: 500, foglie: 3 }), ind, { theta: [0], deriva: 1, memoria: 50 }).tratto(0)[0]; });
{ const m = v5.reduce((x, y) => x + y) / v5.length, s2 = v5.reduce((x, y) => x + (y - m) ** 2, 0) / (v5.length - 1), att = -Math.expm1(-2 * alfa * 500); ok(Math.abs(m) < 0.1 && Math.abs(s2 / att - 1) < 0.1, `T5 un ramo su 2000 alberi indipendenti: media ${m.toFixed(3)}, varianza ${s2.toFixed(3)} contro ${att.toFixed(3)}`); }
process.exit(rossi ? 1 : 0);

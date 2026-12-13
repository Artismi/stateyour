// I caratteri sull'albero (tratti.js). Previsioni scritte prima di calcolare:
//  T1. stesso indirizzo, stessi caratteri, in qualunque ordine si chiedano;
//  T2. la linea di una specie alla profondità del suo antenato comune con la vicina è la stessa per le due (si toccano lì);
//  T3. su 4000 specie la media sta entro 4 errori standard dall'ottimo, e la varianza entro il 15% di deriva²·(1 − e^(−2αT));
//  T4. lo scarto quadratico medio tra due specie cresce con l'età del loro antenato come 2·deriva²·(1 − e^(−2αt)), entro il 25% in
//      ognuna di tre fasce d'età con almeno 100 coppie.
//  T5 (scritta dopo che T3 è venuta rossa: le punte di un solo albero sono parenti e la loro varianza esce più bassa): su 2000
//      alberi indipendenti la specie 0 ha media entro 0.1 dall'ottimo e varianza entro il 10% di deriva²·(1 − e^(−2αT)).
import { alberoVita } from '../src/camera/albero_vita.js';
import { trattiSullAlbero, scegliConPosto } from '../src/vita/tratti.js';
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

// I SALTI DI NICCHIA (scritte prima di calcolare). K = 4 nicchie, ognuna con il suo ottimo; da una nicchia si salta a una delle altre
// a caso (scegli uniforme), ritmo ρ per Ma.
//  S1. due specie che si sono separate da t Ma stanno nella stessa nicchia con probabilità 1/K + (1 − 1/K)·exp(−2ρt·K/(K−1)) (catena
//      simmetrica a K stati): entro 0,08 in ognuna di tre fasce d'età con almeno 100 coppie;
//  S2. le specie seguono la loro nicchia: la media del carattere delle specie in una nicchia sta entro 0,15 dal suo ottimo, per ogni
//      nicchia con almeno 100 specie (memoria 5 Ma, molto più corta del tempo tipico tra due salti, 1/ρ = 100 Ma);
//  S3. su 400 alberi indipendenti (T = 2000 Ma, molto più di 1/ρ) la nicchia di oggi della specie 0 è ognuna delle K con frequenza
//      entro 0,07 da 1/K;
//  S4. con ritmo 0 i caratteri sono gli stessi di senza salti, numero per numero.
{ const K = 4, rho = 0.01, th = (z) => [3 * z], sc = (z, u) => { const k = Math.floor(u * (K - 1)); return k >= z ? k + 1 : k; };
  const B = alberoVita('cosmo 9/prova salti', { T: 1500, foglie: 4000 }), Z = trattiSullAlbero(B, 'cosmo 9/prova salti', { theta: [0], deriva: 0.3, memoria: 5, salti: { ritmo: rho, zona0: 0, theta: th, scegli: sc } });
  const sp = Array.from({ length: B.foglie }, (_, i) => Z.specie(i)), f = [[0, 20], [20, 80], [80, 1e9]].map(() => ({ n: 0, s: 0, att: 0 }));
  for (let k = 0; k < 30000; k++) { const i = (k * 7919) % B.foglie, j = (i + 1 + ((k * 104729) % 200)) % B.foglie; if (i === j) continue; const t = B.antenato(i, j), q = f[t < 20 ? 0 : t < 80 ? 1 : 2]; q.n++; q.s += sp[i].zona === sp[j].zona ? 1 : 0; q.att += 1 / K + (1 - 1 / K) * Math.exp((-2 * rho * t * K) / (K - 1)); }
  for (const [k, q] of f.entries()) ok(q.n >= 100 && Math.abs(q.s / q.n - q.att / q.n) < 0.08, `S1 fascia ${['<20', '20–80', '>80'][k]} Ma: ${q.n} coppie, stessa nicchia ${(q.s / q.n).toFixed(3)} contro ${(q.att / q.n).toFixed(3)}`);
  for (let z = 0; z < K; z++) { const v = sp.filter((x) => x.zona === z).map((x) => x.x[0]); if (v.length < 100) { console.log(`     nicchia ${z}: ${v.length} specie, non giudicata`); continue; } const m = v.reduce((a, b) => a + b) / v.length; ok(Math.abs(m - th(z)[0]) < 0.15, `S2 nicchia ${z}: ${v.length} specie, media ${m.toFixed(3)} contro l'ottimo ${th(z)[0]}`); }
  // S2b (scritta DOPO che S2 è venuta rossa): chi è entrato da poco non ha ancora raggiunto l'ottimo nuovo. Il tempo dall'ultimo salto
  // è circa esponenziale di ritmo ρ, il ricordo della nicchia di prima pesa E[e^(−ατ)] = ρ/(ρ + α), e la nicchia di prima è una delle
  // altre a caso: media attesa θz + ρ/(ρ+α)·(media degli altri ottimi − θz), entro 0,15.
  { const a = Math.LN2 / 5, w = rho / (rho + a); for (let z = 0; z < K; z++) { const v = sp.filter((x) => x.zona === z).map((x) => x.x[0]); if (v.length < 100) continue; const m = v.reduce((p, q) => p + q) / v.length, alt = [0, 1, 2, 3].filter((k) => k !== z).reduce((p, k) => p + th(k)[0], 0) / (K - 1), att = th(z)[0] + w * (alt - th(z)[0]);
    ok(Math.abs(m - att) < 0.15, `S2b nicchia ${z}: media ${m.toFixed(3)} contro ${att.toFixed(3)} col ritardo`); } }
  const cnt = new Array(K).fill(0); for (let k = 0; k < 400; k++) { const ind = `cosmo 9/salti ${k}`; cnt[trattiSullAlbero(alberoVita(ind, { T: 2000, foglie: 3 }), ind, { theta: [0], deriva: 0.3, memoria: 5, salti: { ritmo: rho, zona0: 0, theta: th, scegli: sc } }).specie(0).zona]++; }
  ok(cnt.every((c) => Math.abs(c / 400 - 1 / K) < 0.07), `S3 la nicchia di oggi su 400 alberi: ${cnt.map((c) => (c / 400).toFixed(3)).join(' ')} contro ${1 / K}`);
  const W0 = trattiSullAlbero(B, 'cosmo 9/prova salti', { theta: [1, 2], deriva: 0.5, memoria: 20 }), W1 = trattiSullAlbero(B, 'cosmo 9/prova salti', { theta: [1, 2], deriva: 0.5, memoria: 20, salti: { ritmo: 0, zona0: 0, theta: th, scegli: sc } });
  ok([0, 17, 999, 3999].every((i) => JSON.stringify(W0.tratto(i)) === JSON.stringify(W1.tratto(i))), 'S4 con ritmo 0 gli stessi caratteri');
}

//  S5. con il posto (scegliConPosto: quattro nicchie in fila, vicine solo le adiacenti, posto 1, 3, 9, 27) su 600 alberi indipendenti
//      lunghi 3000 Ma con ritmo 0,02 la nicchia di oggi della specie 0 ha frequenza entro 0,05 da posto/Σposto, partendo dalla nicchia
//      col posto più piccolo; e due sorelle separate da meno di 5 Ma stanno nella stessa nicchia almeno 8 volte su 10.
{ const posto = [1, 3, 9, 27], vic = posto.map((_, a) => posto.map((_, b) => (Math.abs(a - b) === 1 ? 1 : 0))), sc = scegliConPosto(vic, posto), th = (z) => [z];
  const cnt = [0, 0, 0, 0]; let ins = 0, cop = 0;
  for (let k = 0; k < 600; k++) { const ind = `cosmo 9/posto ${k}`, A = alberoVita(ind, { T: 3000, foglie: 40 }), Z = trattiSullAlbero(A, ind, { theta: [0], deriva: 0.1, memoria: 5, salti: { ritmo: 0.02, zona0: 0, theta: th, scegli: sc } });
    cnt[Z.specie(0).zona]++; for (let i = 0; i < 39; i++) if (A.antenato(i, i + 1) < 5) { cop++; if (Z.specie(i).zona === Z.specie(i + 1).zona) ins++; } }
  const tot = posto.reduce((a, b) => a + b);
  ok(cnt.every((c, z) => Math.abs(c / 600 - posto[z] / tot) < 0.05), `S5 nicchia di oggi: ${cnt.map((c) => (c / 600).toFixed(3)).join(' ')} contro ${posto.map((p) => (p / tot).toFixed(3)).join(' ')}`);
  ok(cop >= 100 && ins / cop >= 0.8, `S5 sorelle sotto 5 Ma insieme: ${ins} su ${cop}`);
}
process.exit(rossi ? 1 : 0);

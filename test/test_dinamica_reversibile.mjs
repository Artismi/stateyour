// test_dinamica_reversibile.mjs — la dinamica dell'acqua mW (src/dinamica/mw_reversibile.js). Si lancia con
//   node strumenti/nodo.cjs test/test_dinamica_reversibile.mjs   (~30 s)
// Cinque prove, nessuna soglia scelta a mano:
//  1. le forze sono il gradiente dell'energia: la differenza finita centrata converge come h² (h = 2²⁰ e 2¹⁹ unità, 0,008 e 0,004 Å: dimezzando h l'errore cala);
//  2. REVERSIBILITÀ: N passi avanti e N indietro ridanno posizioni e spostamenti identici bit per bit (Levesque e Verlet 1993);
//  3. DETERMINISMO: lo stesso luogo dà gli stessi bit;
//  4. ENERGIA: lo scarto dell'energia totale fra inizio e fine è più piccolo della fluttuazione termica dell'energia cinetica
//     (l'errore d'integrazione si confonde col rumore fisico);
//  5. TEMPERATURA: la media sulla corsa sta entro 3 deviazioni della fluttuazione canonica, T·√(2/(3N)), dalla T del luogo.
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, indietro, forze, temperatura, cinetica, scatolaMW } from '../src/dinamica/mw_reversibile.js';
import { generatoreMC } from '../strumenti/acqua_mw.mjs';

let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NO '} ${m}`); if (!c) ko++; };
const T0 = 298.15, { pos, L } = scatolaMW(TEMPLATE_MW), nuovo = () => creaStato(pos, L, T0, generatoreMC('dinamica mW/prova'));

// 1. gradiente
{ const S = nuovo(); forze(S); const F = Float64Array.from(S.F), N = S.N;
  const Etot = (k, d) => { const x = S.X[k]; S.X[k] = x + d; forze(S); const e = S.E * N; S.X[k] = x; return e; };
  let conv = true, peggiore = 0;
  for (const k of [0, 301, 1502, 2999]) { const err = (h) => Math.abs(-(Etot(k, h) - Etot(k, -h)) / (2 * h * S.u) - F[k]);
    const e1 = err(2 ** 20), e2 = err(2 ** 19); conv &&= e2 < e1; peggiore = Math.max(peggiore, e2 / Math.max(1e-12, Math.abs(F[k]))); }
  ok(conv, `forze = −gradiente dell'energia (differenza finita converge; scarto relativo ${peggiore.toExponential(1)})`); }

// 2-3. reversibilità e determinismo
{ const S = nuovo(), X0 = Float64Array.from(S.X), V0 = Float64Array.from(S.V);
  for (let i = 0; i < 100; i++) avanti(S); const X1 = Float64Array.from(S.X);
  for (let i = 0; i < 100; i++) indietro(S);
  ok(S.X.every((x, k) => x === X0[k]) && S.V.every((v, k) => v === V0[k]), '100 passi avanti e 100 indietro: stato identico bit per bit');
  const R = nuovo(); for (let i = 0; i < 100; i++) avanti(R);
  ok(R.X.every((x, k) => x === X1[k]), 'stesso luogo, stessi bit dopo 100 passi'); }

// 4-5. energia e temperatura
{ const S = nuovo(), Et = [], Ek = [], Tm = [];
  for (let i = 0; i < 400; i++) { avanti(S); forze(S); Et.push(S.E + cinetica(S)); Ek.push(cinetica(S)); Tm.push(temperatura(S)); }
  const media = (a) => a.reduce((s, x) => s + x, 0) / a.length, dev = (a) => { const m = media(a); return Math.sqrt(media(a.map((x) => (x - m) ** 2))); };
  const deriva = Math.abs(media(Et.slice(-100)) - media(Et.slice(0, 100))), sk = dev(Ek);
  ok(deriva < sk, `energia totale: deriva ${deriva.toFixed(4)} < fluttuazione cinetica ${sk.toFixed(4)} kcal/mol`);
  const Tmed = media(Tm), sT = T0 * Math.sqrt(2 / (3 * S.N));
  ok(Math.abs(Tmed - T0) < 3 * sT, `temperatura media ${Tmed.toFixed(1)} K (luogo ${T0} K, 3σ = ${(3 * sT).toFixed(1)} K)`); }

if (ko) { console.log(`${ko} prove non passano`); process.exit(1); } else console.log('tutte le prove passano');

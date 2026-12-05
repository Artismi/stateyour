// test_ioni_mw.mjs — gli ioni senza carica di DeMille e Molinero 2009 nell'acqua mW (dinamica/mw_legge.js). Si lancia con
//   node strumenti/nodo.cjs test/test_ioni_mw.mjs   (~1 min)
// Una scatola periodica di acqua d'equilibrio (acqua_mw.js) in cui 18 siti diventano Na⁺ e 18 Cl⁻ (circa 1 mol/kg), scelti
// dal nome della prova. Prove senza soglie scelte a mano:
//  1. le forze sono il gradiente dell'energia anche sugli ioni (la differenza finita converge dimezzando h);
//  2. 100 passi avanti e 100 indietro: stato identico bit per bit;
//  3. l'energia totale deriva meno della fluttuazione termica dell'energia cinetica.
// Poi, per confronto e senza asserzioni, la distanza del primo picco Na–acqua e Cl–acqua: le misure a raggi X e neutroni
// raccolte da Ohtaki e Radnai 1993 (Chem. Rev. 93, 1157) danno Na–O ≈ 2,4 Å e Cl–O ≈ 3,2 Å.
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, indietro, forze, cinetica, posizioni, scatolaMW } from '../src/dinamica/mw_reversibile.js';
import { generatoreMC } from '../strumenti/acqua_mw.mjs';

let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NO '} ${m}`); if (!c) ko++; };
const { pos, L } = scatolaMW(TEMPLATE_MW), N = pos.length / 3, tipi = new Uint8Array(N), r0 = generatoreMC('ioni mW/prova');
for (let t = 1; t <= 2; t++) for (let n = 0; n < 18;) { const i = Math.floor(r0() * N); if (!tipi[i]) { tipi[i] = t; n++; } }
const nuovo = () => creaStato(pos, L, 298.15, generatoreMC('ioni mW/velocità'), { tipi });
{ const S = nuovo(); forze(S); const F = Float64Array.from(S.F);
  const Et = (k, d) => { const x = S.X[k]; S.X[k] = x + d; forze(S); const e = S.E * N; S.X[k] = x; return e; };
  let conv = true; for (const i of S.ioni.slice(0, 4)) for (const k of [3 * i, 3 * i + 2]) { const err = (h) => Math.abs(-(Et(k, h) - Et(k, -h)) / (2 * h * S.u) - F[k]); conv &&= err(2 ** 19) < err(2 ** 20); }
  ok(conv, 'forze sugli ioni = −gradiente dell\'energia (la differenza finita converge)'); }
{ const S = nuovo(); for (let i = 0; i < 100; i++) avanti(S); const X0 = Float64Array.from(S.X), V0 = Float64Array.from(S.V);
  for (let i = 0; i < 100; i++) avanti(S); for (let i = 0; i < 100; i++) indietro(S);
  ok(S.X.every((x, k) => x === X0[k]) && S.V.every((v, k) => v === V0[k]), '100 passi avanti e 100 indietro: stato identico bit per bit');
  const Et = [], Ek = [], picchi = { 1: new Float64Array(60), 2: new Float64Array(60) };
  for (let i = 0; i < 300; i++) { avanti(S); forze(S); Et.push(S.E + cinetica(S)); Ek.push(cinetica(S));
    if (i % 10 === 9) { const P = posizioni(S); for (const a of S.ioni) for (let b = 0; b < N; b++) { if (tipi[b]) continue; let d = 0; for (let e = 0; e < 3; e++) { let x = P[3 * b + e] - P[3 * a + e]; x -= L * Math.round(x / L); d += x * x; } d = Math.sqrt(d); if (d < 6) picchi[tipi[a]][Math.floor(d / 0.1)] += 1 / (d * d); } } }
  const media = (a) => a.reduce((s, x) => s + x, 0) / a.length, dev = (a) => { const m = media(a); return Math.sqrt(media(a.map((x) => (x - m) ** 2))); };
  const deriva = Math.abs(media(Et.slice(-100)) - media(Et.slice(0, 100)));
  ok(deriva < dev(Ek), `energia totale: deriva ${deriva.toFixed(4)} < fluttuazione cinetica ${dev(Ek).toFixed(4)} kcal/mol`);
  const picco = (h) => (h.indexOf(Math.max(...h)) + 0.5) * 0.1;
  console.log(`  primo picco Na–acqua ${picco(picchi[1]).toFixed(2)} Å (misure ≈ 2,4), Cl–acqua ${picco(picchi[2]).toFixed(2)} Å (misure ≈ 3,2)`); }
if (ko) { console.log(`${ko} prove non passano`); process.exit(1); } else console.log('tutte le prove passano');

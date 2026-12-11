// Soglie fissate prima: lente di pesce entro il 10% di Matthiessen (2,55); risoluzione degli occhi reali entro un fattore 1,5.
import assert from 'node:assert'; import { vede, focale, distanza, OTTICA as O, formaOcchio, toppaPiatta, nomeOcchio } from '../src/vita/occhio.js';
const gr = 180 / Math.PI; let rossi = 0; const dice = (n, v, lo, hi, u) => { const ok = v >= lo && v <= hi; if (!ok) rossi++; console.log(ok ? 'ok   ' : 'ROSSO', n, v.toPrecision(3), u, `[${lo.toPrecision(3)}–${hi.toPrecision(3)}]`); };
// 1. palla omogenea: formula esatta parassiale f = n R / (2 (n − 1)) nello stesso mezzo
{ const n = 1.5 / 1.334, f = focale(1.5, 1.5, 1.334, 1.334); dice('palla di vetro, formula esatta', f, 0.98 * n / (2 * (n - 1)), 1.02 * n / (2 * (n - 1)), 'raggi'); }
// 2. cristallino dei pesci: indice da 1,52 a 1,38 → rapporto di Matthiessen
dice('cristallino di pesce 1,52→1,38', focale(1.52, 1.38, 1.334, 1.337), 2.55 * 0.9, 2.55 * 1.1, 'raggi');
// 3. occhi reali: si danno le dimensioni misurate (unità, bocca, profondità, recettore); raggio e gradiente della lente NON si danno:
// si cerca la lente più nitida che i materiali permettono, come farebbe la selezione. Si confronta la risoluzione che ne esce.
const affina = (f, m) => { let b = null, s = 1; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647) * 2 - 1; for (let i = 0; i < 4000; i++) { const z = b ? (i < 1500 ? 0.3 : i < 3000 ? 0.03 : 0.004) : 1, g = b ? { ...b.f } : { ...f, a: f.h * 0.45, nc: 1.42, ns: 1.38 }; g.a = Math.max(f.D / 2, g.a * Math.exp(z * r())); g.nc = Math.min(O.nMax, Math.max(1.3371, g.nc + 0.1 * z * r())); g.ns = Math.min(g.nc, Math.max(1.334, g.ns + 0.1 * z * r())); const e = vede(g, m); if (e && (!b || e.drho < b.e.drho)) b = { f: g, e }; } return b; };
const k = 1e-6, prova = (n, f, m, mis, u = gr, un = '°') => { const q = f.a === undefined ? affina(f, m) : null, e = q ? q.e : vede(f, m); assert(e, n); if (q) console.log('      lente trovata: raggio', (q.f.a * 1e6).toFixed(1), 'µm, indice', q.f.nc.toFixed(3), '→', q.f.ns.toFixed(3)); dice(n, e.drho * u, mis / 1.5, mis * 1.5, un); return e; }, aria = { n0: 1 };
prova('ape: accettanza (2,6° [R])', { w: 1e-3, b: 0.8, M: 5000, h: 64 * k, D: 25 * k, c: 0.1, d: 2 * k, l: 250 * k }, aria, 2.6);
prova('Drosophila: accettanza in luce (7,7°, Juusola 2017 [Va])', { w: 2e-4, b: 0.9, M: 750, h: 21 * k, D: 16 * k, c: 0.2, d: 1.7 * k, l: 80 * k }, aria, 7.7);
prova('Nautilus: foro di 1 mm a 10 mm (5,5–11° [R])', { w: 5e-3, b: 0, M: 1, h: 1e-2, D: 1e-3, a: 5e-4, nc: 1.334, ns: 1.334, c: 1, d: 5 * k, l: 400 * k }, {}, 7.8);
prova('uomo, occhio ridotto, pupilla 3 mm (1′ [R])', { w: 1.1e-2, b: 0, M: 1, h: 16.67e-3, D: 3e-3, c: 1, d: 2 * k, l: 40 * k }, aria, 1, gr * 60, '′');
// 4. limiti: una macchia piana non sa da che parte viene la luce; la forma di partenza è una macchia
const f0 = formaOcchio(toppaPiatta(), 5e-3), e0 = vede(f0); dice('macchia di partenza', e0.drho * gr, 120, 180, '°'); assert(nomeOcchio(e0, f0) === 'macchia');
assert(distanza(e0, 5e-3) < 0.02); // 5. sul corpo: una macchia quasi cieca rende poco; un occhio coperto non vede attraverso il corpo
const { rendeVista, coperto, vede: V2 } = await import('../src/vita/occhio.js'); const R1 = rendeVista([{ p: [5e-3, 0, 0], n: [1, 0, 0], r: 5e-3, e: e0, f: f0 }], [1, 0, 0], 5e-3, []); dice('resa di una macchia', R1, 1, 50, 'volte il cieco');
assert(coperto([5e-3, 0, 0], [1, 0, 0], 5e-3, [-1, 0, 0], [[-0.02, 0, 0, 0, 0, 0, 4.9e-3]]) && !coperto([5e-3, 0, 0], [1, 0, 0], 5e-3, [1, 0, 0], [[-0.02, 0, 0, 0, 0, 0, 4.9e-3]]));
console.log(rossi ? `${rossi} ROSSI` : 'ok occhio'); 

// strumenti/vita/chemiotassi.mjs — deriva verso la sorgente (v_c, mm/s) per generazione con o.chemiotassi; si riporta.
// Uso: node strumenti/nodo.cjs strumenti/vita/chemiotassi.mjs [generazioni] [popolazione0] [finestra s]
import { evolvi } from '../../src/vita/evoluzione.js';
const G = +(process.argv[2] ?? 8), P0 = +(process.argv[3] ?? 20), FIN = +(process.argv[4] ?? 10), t0 = performance.now();
const o = { indirizzo: 'cosmo 1/seguito 3/acqua', fluido: 'acqua', lato: 0.05, alto: 0.03, s: 1e-3, flussoArea: 1e-6, areaHabitat: 1, qCibo: 5e-6, sigma: 0.1, chemiotassi: true };
let diretto = 0, totale = 0; o.alBilancio = (b) => { totale += b.cibo; };
await evolvi(o, { generazioni: G, popolazione0: P0, finestra: FIN, worker: true, cb: (s) => console.log(`gen ${s.generazione}: pop ${s.popolazione}, con bocca ${s.conBocca}, v ${(s.v * 1e3).toFixed(2)} mm/s, v_c ${(s.vChemio * 1e3).toFixed(3)}, nullo ${(s.vChemioNullo * 1e3).toFixed(3)}, oltre il caso ${(s.vChemioOltre * 1e3).toFixed(3)} mm/s, max oltre ${(s.vChemioMax * 1e3).toFixed(2)} mm/s, n ${s.n.toExponential(2)} C-mol/m²`) });
console.log(`${((performance.now() - t0) / 1e3).toFixed(0)} s`);

// Esperimento esplorativo P15 passo 6: evoluzione con e senza meccanostato dopo lo sviluppo. node strumenti/nodo.cjs <questo file>
import { evolvi } from '../../../src/vita/evoluzione.js';
import { giro } from '../../../src/vita/rimodella.js';
const hook = (W, C) => { for (let g = 0; g < 5; g++) giro(W.A, C); for (let q = 0; q < 3 * C.n; q++) C.v[q] = 0; };
for (const fl of ['aria', 'acqua']) for (const conM of [false, true]) {
  const o = { indirizzo: `cosmo 1/prova meccanostato/${fl}`, fluido: fl, lato: 0.05, alto: 0.03, s: 1e-3, flussoArea: 1e-6, areaHabitat: 1, qCibo: 5e-6, sigma: 0.1, ...(conM ? { dopoSviluppo: hook } : {}) };
  const t0 = Date.now(), st = evolvi(o, { generazioni: 8, popolazione0: 10, finestra: 2 });
  console.log(`${fl} ${conM ? 'CON' : 'senza'} meccanostato (${((Date.now() - t0) / 1000).toFixed(0)} s): ` + st.map((s) => `g${s.generazione} pop ${s.popolazione} osso ${s.osso?.toFixed(2)} v ${(s.v * 1e3)?.toFixed(2)}`).join(' | '));
}

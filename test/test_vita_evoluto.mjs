// test_vita_evoluto.mjs — il corpo evoluto calcolato: derivate esatte, bilancio del cibo, stesso indirizzo = stesso corpo, il calcolo migliora e non risale.
import assert from 'node:assert';
import { evoluto } from '../src/vita/evoluto.js';
for (const cibo of ['particelle', 'sciolto']) { const b = evoluto('prova/evoluto', { celle: 10, giri: 0, cibo }), { N, T, Z } = b, gT = new Float64Array(N), gZ = new Float64Array(N); b.valuta(T, Z, { gT, gZ }); const max = Math.max(...gT.map(Math.abs));
  for (const i of [b.ix(6, 5, 5), b.ix(3, 5, 5), b.ix(6, 2, 5), b.ix(9, 5, 6), b.ix(2, 2, 2)]) for (const [A, g] of [[T, gT], [Z, gZ]]) { const v = A[i], e = 1e-3; A[i] = v + e; const p = b.valuta(T, Z).J; A[i] = v - e; const m = b.valuta(T, Z).J; A[i] = v; assert(Math.abs((p - m) / 2 / e - g[i]) < 2e-3 * max, `${cibo} ${i}: ${(p - m) / 2 / e} ${g[i]}`); } }
const a = evoluto('prova/evoluto', { celle: 10, giri: 60 }), b = evoluto('prova/evoluto', { celle: 10, giri: 60 });
assert.equal(a.R, b.R); assert(a.R < 0.1 * a.primo.R, `${a.primo.R} → ${a.R}`);
assert(a.R <= Math.min(...a.storia.slice(20)) * 1.001, 'il corpo finale è il migliore trovato');
for (const q of ['o', 'e', 'p', 's']) { const m = a.campi[q].reduce((t, x) => Math.min(t, x), 0); assert(m > -1e-6, `${q} negativo ${m}`); }
assert(Math.max(...a.campi.o) < 1.0001); // il cibo si addensa contro una parete che lo trattiene (stomaco, filtro), ma non può essere più fitto del tessuto: 10⁴ mol C/m³
assert(Math.max(...a.campi.p) * a.R < 1e4, `cibo impossibile ${Math.max(...a.campi.p) * a.R}`);
console.log('ok evoluto');

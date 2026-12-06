// test_assemblaggio.mjs — INDICE DI ASSEMBLAGGIO (soglie nel dossier research_notes/Ricerca e sviluppo/8_indice_assemblaggio.md,
// fissate prima): A1 catene = catene di addizione l(n); A2 rimozione di copie = definizione diretta su 200 grafi casuali;
// A3 aspirina = 8 (README di croningp/assembly_go); A4 impronta stabile.
import { indiceAssemblaggio, indiceDiretto, catena, aspirina } from '../src/dinamica/assemblaggio.js';
import { mulberry32 } from '../src/dinamica/granelli.js';
let ok = true; const prova = (n, c, i = '') => { console.log(`${c ? 'ok ' : 'NO '} ${n} ${i}`); if (!c) ok = false; };

const L = [0, 1, 2, 2, 3, 3, 4, 3, 4, 4, 5, 4, 5, 5, 5, 4];
const a1 = L.map((_, k) => indiceAssemblaggio(catena(k + 1)));
prova('A1 catene n = 1…16 uguali a l(n)', a1.every((x, k) => x === L[k]), `[${a1.join(',')}]`);

function casuale(caso) {
  const nv = 3 + Math.floor(caso() * 4), E = Math.min(3 + Math.floor(caso() * 5), (nv * (nv - 1)) / 2);
  const v = Array.from({ length: nv }, () => 'CON'[Math.floor(caso() * 3)]), e = [], usati = new Set();
  for (let i = 1; i < nv; i++) { const j = Math.floor(caso() * i); e.push([j, i, 1 + Math.floor(caso() * 2)]); usati.add(j + ',' + i); }
  while (e.length < E) { const a = Math.floor(caso() * nv), b = Math.floor(caso() * nv); if (a === b) continue; const k = Math.min(a, b) + ',' + Math.max(a, b); if (usati.has(k)) continue; usati.add(k); e.push([Math.min(a, b), Math.max(a, b), 1 + Math.floor(caso() * 2)]); }
  return { v, e };
}
function a2() {
  const caso = mulberry32(20211);
  const r = []; let diversi = 0;
  for (let k = 0; k < 200; k++) { const G = casuale(caso), x = indiceAssemblaggio(G), y = indiceDiretto(G); r.push(x); if (x !== y) { diversi++; if (diversi <= 3) console.log('   diverso:', JSON.stringify(G), x, y); } }
  return { r, diversi };
}
const p = a2();
prova('A2 rimozione di copie = definizione diretta, 200 grafi', p.diversi === 0, `${200 - p.diversi}/200`);
const asp = indiceAssemblaggio(aspirina());
prova('A3 aspirina (senza H, Kekulé) = 8', asp === 8, `MA = ${asp}`);
const fnv = (a) => { let h = 0x811c9dc5; for (const x of a) { h ^= x & 0xff; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
const i1 = fnv(p.r), i2 = fnv(a2().r);
prova('A4 impronta stabile', i1 === i2, i1);
process.exit(ok ? 0 : 1);

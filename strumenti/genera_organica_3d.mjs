// genera_organica_3d.mjs — le strutture 3D delle molecole della sostanza organica legata ai minerali (organica_suolo.js),
// e dei metaboliti del citoplasma (citoplasma.js), calcolate una volta col costruttore del bagno (openchemlib: geometria di distanza + MMFF94s) e scritte in
// src/molecole_pdb/organica_suolo_3d.js: così il bagno non le ricalcola in ogni filo (16 molecole, ~15 s).
// node strumenti/genera_organica_3d.mjs
import { writeFileSync } from 'node:fs';
import { costruisci } from '../src/molecole_pdb/costruttore.js';
import { SMILES_ORGANICI } from '../src/molecole_pdb/organica_suolo.js';
import { SMILES_CITOPLASMA } from '../src/molecole_pdb/citoplasma.js';
const r = (a) => Array.from(a, (v) => Math.round(v * 1e4) / 1e4), out = {};
for (const sm of [...Object.values(SMILES_ORGANICI), ...Object.values(SMILES_CITOPLASMA)]) { const c = await costruisci(sm);
  out[sm] = { n: c.n, x: r(c.x), y: r(c.y), z: r(c.z), elementi: c.elementi, cariche: Array.from(c.cariche), legami: Array.from(c.legami), ordini: Array.from(c.ordini), aromatici: Array.from(c.aromatici), chiave: c.chiave, smiles: c.smiles, metodo: `${c.metodo} (calcolata da strumenti/genera_organica_3d.mjs)` }; }
writeFileSync(new URL('../src/molecole_pdb/organica_suolo_3d.js', import.meta.url), `// generato da strumenti/genera_organica_3d.mjs: non modificare a mano\nexport const PRONTE = ${JSON.stringify(out)};\n`);
console.log(Object.keys(out).length, 'molecole');

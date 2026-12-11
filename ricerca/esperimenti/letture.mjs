// legge una volta sola tutte le parole col giudice 3D e salva le letture
import { readFileSync, writeFileSync } from 'node:fs';
import * as M from '../../src/forme/moscerino.js';
const dati = JSON.parse(readFileSync('../../src/forme/dati/parole.json','utf8'));
const tutte = Object.keys(dati.parole).filter(p => (dati.parole[p].odori||[]).length);
const m = M.nasci('moscerino', null, { giudice: 'solido' });
const ins = M.prepara(m, dati, tutte), L = {};
let t = performance.now();
ins.forEach((w) => { const l = M.leggi(m, w); L[w.parola] = { pezzi: l.pezzi, bit: l.bit }; });
writeFileSync(new URL('./letture.json', import.meta.url), JSON.stringify(L));
console.log('lette', tutte.length, 'in', ((performance.now()-t)/1000).toFixed(0), 's');

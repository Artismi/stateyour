// Legge una volta sola, con l'occhio procedurale (src/forme/lettura.js) e il giudice in 3D, il disegno tipico di ogni
// parola che ha un odore, e scrive le letture in src/forme/dati/letture.json: i pezzi, i bit, e la divisione tra parole
// da imparare e parole tenute da parte (moscerino.divisione). È deterministico: rifarlo dà lo stesso file.
// Uso: node strumenti/leggi_parole.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import * as M from '../src/forme/moscerino.js';
const dove = new URL('../src/forme/dati/', import.meta.url);
const dati = JSON.parse(readFileSync(new URL('parole.json', dove), 'utf8'));
const tutte = Object.keys(dati.parole).filter((p) => (dati.parole[p].odori || []).length).sort();
const m = M.nasci('moscerino', null, { giudice: 'solido' }), letture = {};
for (const w of M.prepara(m, dati, tutte)) { const l = M.leggi(m, w); letture[w.parola] = { pezzi: l.pezzi, bit: Math.round(l.bit * 100) / 100 }; process.stdout.write('.'); }
const fuori = { fonte: 'lette da src/forme/lettura.js (giudice in 3D, disegno tipico 0) con strumenti/leggi_parole.mjs', divisione: M.divisione(tutte), letture };
writeFileSync(new URL('letture.json', dove), JSON.stringify(fuori));
console.log(`\n${tutte.length} parole lette`);

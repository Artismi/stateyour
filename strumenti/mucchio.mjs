// mucchio.mjs — l'angolo di riposo di un mucchio 2D di poligoni versati da una tramoggia su un pavimento liscio, con
// Box2D v3 in WebAssembly (compito 5; dossier research_notes/Ricerca e sviluppo/5_grani_frane.md §0 per le soglie).
// Uso: node strumenti/nodo.cjs strumenti/mucchio.mjs ANGOLI MU SEME [N] [T]
// Stampa una riga JSON: angoli dei due fianchi (gradi), altezza, tempo simulato, corpi svegli, impronta dello stato.
import { readFileSync } from 'node:fs';
import { caricaGranelli, mulberry32, poligonoQuasiRegolare, area } from '../src/dinamica/granelli.js';
import { mucchio, angoloFianchi, impronta } from '../src/dinamica/mucchio.js';

const [nAng = 5, mu = 0.6, seme = 1, N = 1000, T = 60] = process.argv.slice(2).map(Number);
const g = caricaGranelli(readFileSync(new URL('../src/dinamica/wasm/granelli/granelli.wasm', import.meta.url)));
const t0 = performance.now();
const r = mucchio(g, { nAng, mu, seme, N, T });
const ang = angoloFianchi(g.leggi(), r);
console.log(JSON.stringify({ nAng, mu, seme, N, ...ang, t: r.t, svegli: g.svegli(), impronta: impronta(g.leggi()), sec: +((performance.now() - t0) / 1000).toFixed(1) }));

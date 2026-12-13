// versa.mjs — angolo di riposo con versamento a portata fissa (compito 5 §7). Uso: node strumenti/nodo.cjs
// strumenti/versa.mjs ANGOLI MU SEME Q [N=1000] [T=60]. Una riga JSON come mucchio.mjs, più Q (grani/s).
import { readFileSync } from 'node:fs';
import { caricaGranelli } from '../src/dinamica/granelli.js';
import { mucchioVersato, angoloFianchi, impronta } from '../src/dinamica/mucchio.js';
const [nAng = 5, mu = 0.6, seme = 1, Q = 20, N = 1000, T = 60] = process.argv.slice(2).map(Number);
const g = caricaGranelli(readFileSync(new URL('../src/dinamica/wasm/granelli/granelli.wasm', import.meta.url)));
const t0 = performance.now(), r = mucchioVersato(g, { nAng, mu, seme, N, Q, T }), S = g.leggi();
console.log(JSON.stringify({ nAng, mu, seme, N, Q, ...angoloFianchi(S, r), t: r.t, svegli: g.svegli(), impronta: impronta(S), sec: +((performance.now() - t0) / 1000).toFixed(1) }));

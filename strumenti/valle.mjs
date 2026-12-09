// valle.mjs — dossier 17: un massiccio che si alza e i fiumi lo scavano (paesaggio.js), poi una glaciazione (glaciazione.js).
// Salva lo stato in strumenti/misure/valle.json per la resa. Uso: node strumenti/nodo.cjs strumenti/valle.mjs [anniFiumi] [anniGhiaccio]
import { writeFileSync } from 'node:fs';
import { passoPaesaggio } from '../src/dinamica/paesaggio.js';
import { glaciazione } from '../src/dinamica/glaciazione.js';
import { ROERING } from '../src/dinamica/versanti.js';
const aF = Number(process.argv[2] || 2e6), aG = Number(process.argv[3] || 2e4);
// SCENARIO (ingressi): 128² celle da 50 m (6,4 km); sollevamento a cresta 3 mm/anno; K = 1e-5; bordo = livello di base
const T0 = Date.now(), n = 128, dx = 50, h = new Float64Array(n * n), U = new Float64Array(n * n);
let s = 99; const caso = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const k = j * n + i, bordo = i === 0 || j === 0 || i === n - 1 || j === n - 1, y = j / n, x = (i - n / 2) / (n / 2);
  U[k] = bordo ? 0 : 3e-3 * Math.max(0, Math.sin(Math.PI * y)) * Math.max(0, 1 - 0.6 * x * x) * (y > 0.15 ? 1 : y / 0.15);
  h[k] = bordo ? -1 : 1 + caso();
}
// versanti a soglia: con U = 3 mm/anno i pendii stanno a Sc e la massa scende per frane (Burbank e altri 1996; Montgomery e
// Brandon 2002 [a memoria]); la diffusione di Roering vicino a Sc rende il passo esplicito rigido (dt → 0), qui si tiene
// solo il limite: K = 0, Sc di Roering 1999. Scelta dichiarata nel dossier 17 §2.
const SOGLIA = { K: 0, Sc: ROERING.Sc };
const dt = 2e4; for (let t = 0; t < aF; t += dt) passoPaesaggio(h, n, n, dx, dt, { K: 1e-5, m: 0.5, U, versanti: SOGLIA });
let zmax = -1e9; for (const v of h) zmax = Math.max(zmax, v);
console.error(`fiumi (${((Date.now() - T0) / 1000).toFixed(0)} s): quota massima ${zmax.toFixed(0)} m`);
const b = Float64Array.from(h, (v) => Math.max(v, 0)), H = new Float64Array(n * n), d = new Float64Array(n * n);
const ELA = 0.6 * zmax; // scenario: linea di equilibrio a 6/10 della cima
glaciazione({ b, H, d }, n, n, dx, { ELA, anni: aG, ciclo: 1000, dt: 1, log: (m) => console.error(m) });
writeFileSync(new URL('misure/valle.json', import.meta.url), JSON.stringify({ n, dx, ELA, b: Array.from(b, (v) => +v.toFixed(2)), H: Array.from(H, (v) => +v.toFixed(2)), d: Array.from(d, (v) => +v.toFixed(3)) }));
console.error('scritto strumenti/misure/valle.json');

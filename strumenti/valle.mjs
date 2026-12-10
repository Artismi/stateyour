// valle.mjs — dossier 17: un massiccio che si alza e i fiumi lo scavano (paesaggio.js), poi una glaciazione (glaciazione.js).
// Salva lo stato in strumenti/misure/valle.json per la resa. Uso: node strumenti/nodo.cjs strumenti/valle.mjs [anniFiumi] [anniGhiaccio]
import { writeFileSync } from 'node:fs';
import { passoPaesaggio } from '../src/dinamica/paesaggio.js';
import { glaciazione } from '../src/dinamica/glaciazione.js';
import { ROERING } from '../src/dinamica/versanti.js';
const aF = Number(process.argv[2] || 2e6), aG = Number(process.argv[3] || 2e4);
// SCENARIO (ingressi): 128² celle da 50 m (6,4 km); sollevamento a cresta U0 (VALLE_U, 1 mm/anno: Alpi [a memoria]);
// K = 1e-5; testata di canale Ac (VALLE_AC, 5·10⁴ m², dentro 10³–10⁵ di Montgomery e Dietrich [a memoria]);
// bordo = livello di base. Ghiaccio: cicli di VALLE_CICLO anni (erosione e pareti), dentro ciascuno VALLE_AG anni di
// ghiaccio (equilibrio). Uscita VALLE_OUT (valle.json).
const U0 = Number(process.env.VALLE_U || 1e-3), Ac = Number(process.env.VALLE_AC || 5e4), ciclo = Number(process.env.VALLE_CICLO || 1000), aGh = Number(process.env.VALLE_AG || ciclo), out = process.env.VALLE_OUT || 'valle.json';
const T0 = Date.now(), n = 128, dx = 50, h = new Float64Array(n * n), U = new Float64Array(n * n);
let s = 99; const caso = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const k = j * n + i, bordo = i === 0 || j === 0 || i === n - 1 || j === n - 1, y = j / n, x = (i - n / 2) / (n / 2);
  U[k] = bordo ? 0 : U0 * Math.max(0, Math.sin(Math.PI * y)) * Math.max(0, 1 - 0.6 * x * x) * (y > 0.15 ? 1 : y / 0.15);
  h[k] = bordo ? -1 : 1 + caso();
}
// versanti di Roering 1999 col passo implicito (versanti.js, prova V2) e frane isotrope (anche sulle diagonali). La prima
// versione usava solo la soglia (K = 0) e frane sui 4 lati: facce piane a 51° allineate alla griglia (dossier 17 §1.2).
const VERS = { ...ROERING, implicito: true, diagonali: true };
const dt = 2e4; for (let t = 0; t < aF; t += dt) passoPaesaggio(h, n, n, dx, dt, { K: 1e-5, m: 0.5, U, versanti: VERS, Ac });
let zmax = -1e9; for (const v of h) zmax = Math.max(zmax, v);
console.error(`fiumi (${((Date.now() - T0) / 1000).toFixed(0)} s): quota massima ${zmax.toFixed(0)} m`);
const b = Float64Array.from(h, (v) => Math.max(v, 0)), H = new Float64Array(n * n), d = new Float64Array(n * n);
const ELA = 0.6 * zmax; // scenario: linea di equilibrio a 6/10 della cima
glaciazione({ b, H, d }, n, n, dx, { ELA, anni: aG, ciclo, anniGhiaccio: aGh, dt: 1, log: (m) => console.error(m) });
writeFileSync(new URL('misure/' + out, import.meta.url), JSON.stringify({ n, dx, ELA, b: Array.from(b, (v) => +v.toFixed(2)), H: Array.from(H, (v) => +v.toFixed(2)), d: Array.from(d, (v) => +v.toFixed(3)) }));
console.error('scritto strumenti/misure/' + out);

// K1 (soglie fissate prima, dossier 17): la posa dei massi conserva il volume della griglia fine (somma delle quote
// prima e dopo uguale entro 1e-9 relativo al volume dei massi) e i volumi estratti seguono la legge: su 20 000 estrazioni
// l'esponente stimato (massima verosimiglianza della Pareto troncata, qui senza troncamento attivo: Vmax ≫) sta entro
// 3 errori standard (b/√n) da b = 0,5.
import { posaMassi } from '../src/dinamica/massi.js';
const nc = 8, r = 8, dxF = 2, nf = nc * r, F = new Float64Array(nf * nf), d = new Float64Array(nc * nc).fill(3), z = new Float64Array(nc * nc);
z[0] = 400; // una parete alta per avere Vmax grande
const prima = F.reduce((a, x) => a + x, 0), { posati, volume } = posaMassi(F, nc, r, dxF, d, z, { seme: 4 }), dopo = F.reduce((a, x) => a + x, 0);
const e = (Math.abs(dopo - prima) * dxF * dxF) / volume;
console.log(`K1a massi ${posati}, volume ${volume.toFixed(0)} m³, variazione ${e.toExponential(2)} ${e < 1e-9 ? 'PASSA' : 'FALLISCE'}`);
// stima di b con lo stesso generatore della Pareto
let s = 9; const u = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s + 0.5) / 4294967296; };
const n = 20000, b = 0.5, Vmin = 8; let sl = 0; for (let i = 0; i < n; i++) { const V = Vmin * Math.pow(1 - u() * (1 - Math.pow(Vmin / 1e30, b)), -1 / b); sl += Math.log(V / Vmin); }
const bh = n / sl, ok = Math.abs(bh - b) < (3 * b) / Math.sqrt(n);
console.log(`K1b esponente stimato ${bh.toFixed(4)} (0,5 ± ${(3 * b / Math.sqrt(n)).toFixed(4)}) ${ok ? 'PASSA' : 'FALLISCE'}`);
if (!(e < 1e-9 && ok)) process.exit(1);

// K2 (dossier 17 §1.6, soglie fissate prima): su un gradino di roccia (parete di 200 m a 70°) con 20 passi da 10⁴ anni,
// (a) il volume si conserva: somma delle quote invariata entro 1e-9 relativo al volume caduto; (b) alla fine nessuna
// faccia con ghiaione sopra supera l'angolo di riposo di più di 1 mm; (c) è caduto qualcosa (volume > 0).
import { crolli, PARETI } from '../src/dinamica/pareti.js';
const nx = 60, ny = 20, dx = 25, h = new Float64Array(nx * ny), d = new Float64Array(nx * ny);
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = 10 + (i < 30 ? 0 : Math.min(200, (i - 30) * dx * 2.75)) + 0.01 * ((i * 7 + j * 3) % 5);
const prima = h.reduce((a, x) => a + x, 0); let vol = 0;
for (let s = 0; s < 20; s++) vol += crolli(h, d, nx, ny, dx, 1e4);
const dopo = h.reduce((a, x) => a + x, 0), e = Math.abs(dopo - prima) / Math.max(vol, 1e-300);
let ecc = 0; const VIC = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; if (d[k] <= 0) continue; for (const [a, c] of VIC) { const q = (j + c) * nx + i + a; ecc = Math.max(ecc, h[k] - h[q] - PARETI.riposo * Math.hypot(a, c) * dx); } }
const ok = e < 1e-9 && ecc < 1e-3 && vol > 0;
console.log(`K2 caduto ${(vol * dx * dx / 1e6).toFixed(3)} milioni di m³, variazione ${e.toExponential(2)}, eccesso sul riposo ${ecc.toExponential(2)} m ${ok ? 'PASSA' : 'FALLISCE'}`);
if (!ok) process.exit(1);

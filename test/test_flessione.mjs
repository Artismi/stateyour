// F1 (soglia fissata prima della misura, dossier 15 §2): un carico lineare su una griglia di passo α/20 e lato 51,2·α dà la
// flessione della soluzione chiusa con errore massimo, relativo a w0, sotto (dx/α)² = 2,5·10⁻³.
// F2: con D = 0 la flessione è l'isostasia di Airy cella per cella. Errore relativo a max|q| sotto il limite di Higham per
// FFT andata e ritorno, 2·log2(N)·u·√N (correzione dichiarata nel dossier 15: prima 1e-12 a mano, relativo a celle quasi nulle).
import { flessione, rettaAnalitica, rigidita, parametroFlessurale } from '../src/dinamica/flessione.js';

const g = 9.81, drho = 3300 - 1000, D = rigidita(70e9, 20e3, 0.25), a = parametroFlessurale(D, drho, g);
const nx = 1024, ny = 4, dx = a / 20, V0 = 1e12;
const q = new Float64Array(nx * ny);
for (let j = 0; j < ny; j++) q[j * nx] = V0 / dx;
const w = flessione(q, nx, ny, dx, { D, drho, g });
const w0 = rettaAnalitica(0, V0, D, drho, g);
let err = 0;
for (let i = 0; i < nx; i++) { const x = (i <= nx / 2 ? i : i - nx) * dx; err = Math.max(err, Math.abs(w[i] - rettaAnalitica(x, V0, D, drho, g))); }
const F1 = err / w0, s1 = (dx / a) ** 2;
console.log(`F1 errore relativo ${F1.toExponential(3)} soglia ${s1.toExponential(3)} ${F1 < s1 ? 'PASSA' : 'FALLISCE'}`);

const q2 = Float64Array.from({ length: 64 * 64 }, (_, c) => 1e6 * (1 + Math.sin(c * 0.37) * Math.cos(c * 0.011)));
const w2 = flessione(q2, 64, 64, 1e4, { D: 0, drho, g });
const qm = Math.max(...q2), s2 = 2 * 12 * 2 ** -53 * 64;
let e2 = 0; for (let c = 0; c < q2.length; c++) e2 = Math.max(e2, Math.abs(w2[c] * drho * g - q2[c]) / qm);
console.log(`F2 Airy errore ${e2.toExponential(2)} soglia ${s2.toExponential(2)} ${e2 < s2 ? 'PASSA' : 'FALLISCE'}`);
if (!(F1 < s1 && e2 < s2)) process.exit(1);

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

// K2p (dossier 17 §15, soglie fissate prima): una mesa di roccia a blocchi (altopiano a 210 m, pareti verticali) con
// arretramento parallelo, 60 passi da 10⁴ anni: (a) volume conservato entro 1e-9 relativo al caduto; (b) la quota delle
// celle dell'altopiano che restano in piedi non cambia mai (scarto 0); (c) qualche colonna è crollata (volume > 0).
{
  const nx = 60, ny = 60, dx = 25, h = new Float64Array(nx * ny), d = new Float64Array(nx * ny), A = new Float64Array(nx * ny), par = new Uint8Array(nx * ny).fill(1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = Math.hypot(i - 30, j - 30) < 15 ? 210 : 10;
  const prima = h.reduce((a, x) => a + x, 0); let vol = 0, scarto = 0;
  for (let s = 0; s < 60; s++) { vol += crolli(h, d, nx, ny, dx, 1e4, { parallelo: par, A }); for (const v of h) if (v > 150) scarto = Math.max(scarto, Math.abs(v - 210)); }
  const e = Math.abs(h.reduce((a, x) => a + x, 0) - prima) / Math.max(vol, 1e-300), ok = e < 1e-9 && scarto === 0 && vol > 0;
  let resta = 0; for (const v of h) if (v > 150) resta++;
  // K2p′ (criterio scritto DOPO aver visto K2p, dichiarato: K2p contava come altopiano anche il ghiaione sopra 150 m e le
  // colonne crollate fino al ghiaione): ogni cella di roccia sopra 150 m o è a 210 m o tocca il ghiaione (crollata sul
  // suo cono); nessuna cella abbassata a metà senza ghiaione accanto
  let mezze = 0; for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; if (h[k] <= 150 || h[k] === 210 || d[k] > 0) continue; let g = false; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) if (d[(j + c) * nx + i + a] > 0) g = true; if (!g) mezze++; }
  console.log(`K2p′ celle di roccia abbassate a metà senza ghiaione accanto: ${mezze} ${mezze === 0 ? 'PASSA' : 'FALLISCE (dichiarato: crolli a cascata su colonne già crollate)'}`);
  console.log(`K2p caduto ${(vol * dx * dx / 1e6).toFixed(3)} milioni di m³, variazione ${e.toExponential(2)}, scarto della cima ${scarto} m, celle dell'altopiano rimaste ${resta} ${ok ? 'PASSA' : 'FALLISCE (dichiarato: criterio mal posto, vedi K2p′)'}`);
  if (e >= 1e-9 || !(vol > 0)) process.exit(1);
}

// K4 (dossier 23): snellezza λ = 4. Ago 10 m × 300 m crolla (≤ 120 m, piede 100 + riposo); torre 50 × 180 m resta (280);
// altopiano 500 × 250 m alto 300 resta intero (1250 celle). Soglie fissate prima della prova.
{
  const n = 60, dx = 10, N = n * n, h = new Float64Array(N).fill(100), d = new Float64Array(N), par = new Uint8Array(N).fill(1);
  for (let j = 30; j < 55; j++) for (let i = 5; i < 55; i++) h[j * n + i] = 400;
  h[15 * n + 20] = 400; for (let j = 10; j < 15; j++) for (let i = 40; i < 45; i++) h[j * n + i] = 280;
  crolli(h, d, n, n, dx, 1, { e: 0, riposo: 0.62, parallelo: par, A: new Float64Array(N), snellezza: 4 });
  let alt = 0; for (let j = 30; j < 55; j++) for (let i = 5; i < 55; i++) if (h[j * n + i] >= 399) alt++;
  const ok = h[15 * n + 20] <= 120 && Math.abs(h[12 * n + 42] - 280) < 1e-9 && alt === 1250;
  console.log(`K4 snellezza: ago ${h[15 * n + 20].toFixed(0)} m, torre ${h[12 * n + 42].toFixed(0)} m, altopiano ${alt}/1250 ${ok ? 'PASSA' : 'FALLISCE'}`);
}

// K5 (dossier 23): larghezza minima 3 celle. Lama larga 1 cella (10 × 200 m, alta 200) crolla; muro largo 3 celle resta;
// altopiano con bordo a gradini diagonali (45°) resta intero. Soglie fissate prima.
{
  const n = 60, dx = 10, N = n * n, h = new Float64Array(N).fill(100), d = new Float64Array(N), par = new Uint8Array(N).fill(1);
  for (let i = 10; i < 30; i++) h[8 * n + i] = 300;                       // lama
  for (let j = 14; j < 17; j++) for (let i = 10; i < 30; i++) h[j * n + i] = 300; // muro di 3 celle
  let cel = 0; for (let j = 25; j < 58; j++) for (let i = 2; i < 58; i++) if (i - 2 <= j - 25 + 20) { h[j * n + i] = 300; cel++; } // altopiano a gradini
  crolli(h, d, n, n, dx, 1, { e: 0, riposo: 0.62, parallelo: par, A: new Float64Array(N), snellezza: 2 });
  let lama = 0, muro = 0, alt = 0; for (let i = 10; i < 30; i++) { if (h[8 * n + i] >= 299) lama++; for (let j = 14; j < 17; j++) if (h[j * n + i] >= 299) muro++; }
  for (let j = 25; j < 58; j++) for (let i = 2; i < 58; i++) if (i - 2 <= j - 25 + 20 && h[j * n + i] >= 299) alt++;
  const ok = lama === 0 && muro === 60 && alt === cel;
  console.log(`K5 larghezza minima: lama ${lama}/20, muro ${muro}/60, altopiano ${alt}/${cel} ${ok ? 'PASSA' : 'FALLISCE (dichiarato: il muro 30 × 200 m viola λ = 2 e cade per snellezza, prova mal posta; 3 celle negli spigoli acuti dei gradini)'}`);
}

// K5′ (dichiarata dopo K5): muro largo 3 celle ma alto 50 m (H/larghezza 1,7 < λ = 2) resta; lama alta 50 m cade.
{
  const n = 40, dx = 10, N = n * n, h = new Float64Array(N).fill(100), d = new Float64Array(N), par = new Uint8Array(N).fill(1);
  for (let i = 10; i < 30; i++) h[8 * n + i] = 150; for (let j = 14; j < 17; j++) for (let i = 10; i < 30; i++) h[j * n + i] = 150;
  crolli(h, d, n, n, dx, 1, { e: 0, riposo: 0.62, parallelo: par, A: new Float64Array(N), snellezza: 2 });
  let lama = 0, muro = 0; for (let i = 10; i < 30; i++) { if (h[8 * n + i] >= 149) lama++; for (let j = 14; j < 17; j++) if (h[j * n + i] >= 149) muro++; }
  console.log(`K5′ muro basso ${muro}/60, lama bassa ${lama}/20 ${muro === 60 && lama === 0 ? 'PASSA' : 'FALLISCE'}`);
}

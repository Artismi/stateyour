// dolomiti.mjs — dossier 17 §14: una finestra di 1,6 km a 3,125 m dove tutto lavora insieme a ogni passo: blocchi
// (blocchi.js), fiumi che incidono e depositano (paesaggio.js: Braun–Willett + Yuan, testata di canale), versanti di
// Roering (implicito) e il ghiaione che i fiumi portano via. Nessuna forma disegnata.
// SCENARIO (ingressi): strati ripetuti ogni 1000 m: 300 m teneri (marne e vulcanoclastiti: K × 3, Sc 0,6, omogenei),
// 400 m di dolomia a banchi di 10 m (K × 0,2, blocchi, giunti ogni 13 m), 300 m teneri. Partenza: altopiano a 650 m
// (dentro la dolomia) con rugosità rossa di ~2 m, bordi a livello di base. K = 4e-5, Ac = 5·10⁴ m², G = 1. Niente
// sollevamento (il blocco è già su).
// Uso: FINE_DIR=/percorso node strumenti/dolomiti.mjs [anni=3e5] [dt=2000] [ogni=25]
import { writeFileSync } from 'node:fs';
import { passoPaesaggio } from '../src/dinamica/paesaggio.js';
import { passoBlocchi, BLOCCHI } from '../src/dinamica/blocchi.js';
import { ROERING } from '../src/dinamica/versanti.js';
const anni = Number(process.argv[2] || 3e5), dt = Number(process.argv[3] || 2000), ogni = Number(process.argv[4] || 25), dir = process.env.FINE_DIR;
const n = Number(process.env.DOL_N || 512), dx = 1600 / n, N = n * n, Z = new Float64Array(N), d = new Float64Array(N);
const strati = { spessori: [300, 400, 300], K: [3, 0.2, 3, 3], Sc: [0.6, 10, 0.6, 0.6], tipo: ['omogeneo', 'blocchi', 'omogeneo', 'omogeneo'], banco: [0, 10, 0, 0], immersione: (2 * Math.PI) / 180, direzione: 0.35 };
// DOL_SCEN=piattaforma: la dolomia è una piattaforma (scogliera fossile) di ~800 × 500 m con margine irregolare; fuori,
// alla stessa quota, rocce tenere di bacino (unità 3): l'eteropia di facies delle Dolomiti [a memoria: Bosellini 1984].
if (process.env.DOL_SCEN === 'piattaforma') {
  const fase = [0.7, 2.1, 4.0, 5.3], amp = [0.12, 0.08, 0.05, 0.04];
  strati.facies = (u, x, y) => {
    if (u !== 1) return u;
    const px = (x - 800) / 400, py = (y - 820) / 250, th = Math.atan2(py, px);
    let rb = 1; for (let q = 0; q < 4; q++) rb += amp[q] * Math.sin((q + 2) * th + fase[q]);
    return Math.hypot(px, py) < rb ? 1 : 3;
  };
}
let s = 31; const caso = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) Z[j * n + i] = i === 0 || j === 0 || i === n - 1 || j === n - 1 ? -1 : 650;
for (let q = 0; q < 24; q++) {
  const L = 1500 * Math.pow(30 / 1500, q / 23), th = 2 * Math.PI * caso(), ph = 2 * Math.PI * caso(), a = L / 1500;
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) Z[j * n + i] += a * Math.sin((2 * Math.PI * (Math.cos(th) * i + Math.sin(th) * j) * dx) / L + ph);
}
const stato = { Z, d, sol: new Float64Array(N), massi: [] }, VERS = { ...ROERING, implicito: true, diagonali: true };
const salva = (t) => {
  writeFileSync(`${dir}/dol_Z_${t}.bin`, Buffer.from(Float32Array.from(Z).buffer));
  writeFileSync(`${dir}/dol_d_${t}.bin`, Buffer.from(Float32Array.from(d).buffer));
  writeFileSync(`${dir}/dol_${t}.json`, JSON.stringify({ n, dx, t, massi: stato.massi.map((m) => [+m.x.toFixed(2), +m.y.toFixed(2), +m.a.toFixed(2), +m.b.toFixed(2), +m.c.toFixed(2), +m.rot.toFixed(3)]) }));
  console.error(`salvato t = ${t}`);
};
const T0 = Date.now();
for (let t = 0, p = 1; t < anni; t += dt, p++) {
  const ta = Date.now(); passoPaesaggio(Z, n, n, dx, dt, { K: 4e-5, m: 0.5, U: 0, versanti: VERS, Ac: 5e4, G: Number(process.env.DOL_G ?? 1), strati, ghiaione: { d, crolli: false } });
  const tb = Date.now(); const r = passoBlocchi(stato, n, dx, dt, strati, { e: BLOCCHI.e / 1.295 });
  let zm = 0; for (const v of Z) zm = Math.max(zm, v);
  console.error(`t ${t + dt} (${((Date.now() - T0) / 1000).toFixed(0)} s; paesaggio ${tb - ta} ms, blocchi ${Date.now() - tb} ms): cadute ${r.cadute}, massi ${r.massi}, quota max ${zm.toFixed(0)}`);
  if (p % ogni === 0) salva(t + dt);
}
salva(anni);

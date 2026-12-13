// blocchi_fine.mjs — dossier 17 §13: secondo stadio, sulla griglia fine. Prende lo stato grosso dell'altopiano
// (misure/<VALLE_OUT>), lo porta a celle fini (dettaglio.js), poi fa lavorare la roccia a blocchi (blocchi.js) per
// FINE_ANNI anni. Scrive lo stato fine nel blocco appunti (FINE_DIR): Z e d (Float32) e i massi (JSON).
// Uso: VALLE_OUT=alt256g.json FINE_DIR=/percorso node strumenti/blocchi_fine.mjs [r=8] [anni=5e4] [dt=1000]
import { readFileSync, writeFileSync } from 'node:fs';
import { dettaglia } from '../src/dinamica/dettaglio.js';
import { passoBlocchi, BLOCCHI } from '../src/dinamica/blocchi.js';
import { sollevamentoAltopiano, STRATI_ALTOPIANO } from './scenari.mjs';

const r = Number(process.argv[2] || 8), anni = Number(process.argv[3] || 5e4), dt = Number(process.argv[4] || 1000);
const nome = process.env.VALLE_OUT || 'alt256g.json', dir = process.env.FINE_DIR, aF = Number(process.env.ANNI_FIUMI || 1e6);
const V = JSON.parse(readFileSync(new URL('misure/' + nome, import.meta.url))), nc = V.n, dx = V.dx, nf = nc * r, dxF = dx / r;
const strati = { ...STRATI_ALTOPIANO, ...(V.strati || {}), tipo: STRATI_ALTOPIANO.tipo, banco: STRATI_ALTOPIANO.banco, direzione: STRATI_ALTOPIANO.direzione };
const bil = (A, x, y) => { const u = Math.min(nc - 1, Math.max(0, x / dx - 0.5)), v = Math.min(nc - 1, Math.max(0, y / dx - 0.5)), i = Math.min(nc - 2, Math.floor(u)), j = Math.min(nc - 2, Math.floor(v)), fx = u - i, fy = v - j; return (A[j * nc + i] * (1 - fx) + A[j * nc + i + 1] * fx) * (1 - fy) + (A[(j + 1) * nc + i] * (1 - fx) + A[(j + 1) * nc + i + 1] * fx) * fy; };
const Uc = sollevamentoAltopiano(nc, dx), solC = Uc.map((u) => u * aF), dC = Float64Array.from(V.d);
const Tp = Date.now(); const Z = dettaglia(Float64Array.from(V.b), nc, dx, r, 4.5, 7), d = new Float64Array(nf * nf), sol = new Float64Array(nf * nf);
for (let j = 0; j < nf; j++) for (let i = 0; i < nf; i++) { const x = (i + 0.5) * dxF, y = (j + 0.5) * dxF, k = j * nf + i; d[k] = Math.max(0, bil(dC, x, y)); sol[k] = bil(solC, x, y); }
console.error(`preparazione ${((Date.now() - Tp) / 1000).toFixed(0)} s`);
// la parete del grosso è ancora ripida (Sc del calcare): il passo grosso non distingueva i blocchi. Il ghiaione del grosso
// resta come strato liscio.
const stato = { Z, d, sol, massi: [] }, opz = { e: BLOCCHI.e / 1.295 }; // tasso di alterazione del blocco tarato su K3b (§13)
const T0 = Date.now();
for (let t = 0, p = 0; t < anni; t += dt, p++) {
  const s = passoBlocchi(stato, nf, dxF, dt, strati, opz);
  if (p % 5 === 0 || p < 3) console.error(`t ${t + dt} anni (${((Date.now() - T0) / 1000).toFixed(0)} s): blocchi ${s.blocchi}, cadute ${s.cadute}, massi ${s.massi}`);
}
writeFileSync(dir + '/fine_Z.bin', Buffer.from(Float32Array.from(Z).buffer));
writeFileSync(dir + '/fine_d.bin', Buffer.from(Float32Array.from(d).buffer));
writeFileSync(dir + '/fine.json', JSON.stringify({ nf, dxF, lato: nc * dx, massi: stato.massi.map((m) => ({ x: +m.x.toFixed(2), y: +m.y.toFixed(2), a: +m.a.toFixed(2), b: +m.b.toFixed(2), c: +m.c.toFixed(2), rot: +m.rot.toFixed(3) })) }));
console.error('scritto stato fine in ' + dir);

// test_vita_culla.mjs — la culla: materia conservata, niente sotto zero, stesso indirizzo = stesso mondo, senza energia muore.
import assert from 'node:assert';
import { culla } from '../src/vita/culla.js';
const corre = (s, T, o) => { const m = culla(s, o), c = m.carbonio(); let giu = 0; for (let k = 0; k < T; k++) { m.passo(); if (k % 50 === 0) { for (const A of Object.values(m.Q)) for (const v of A) if (v < giu) giu = v; for (let i = 0; i < m.C.n; i++) giu = Math.min(giu, m.C.B[i], m.C.E[i]); } } return { m, giu, err: Math.abs(m.carbonio() / c - 1) }; };
const a = corre('prova/culla', 3000), b = corre('prova/culla', 3000);
assert(a.err < 1e-9, `carbonio ${a.err}`); assert(a.giu > -1e-12, `negativo ${a.giu}`);
assert.equal(a.m.S.nati, b.m.S.nati); assert.equal(a.m.C.x[0], b.m.C.x[0]);
assert(a.m.C.n > 100, `vive ${a.m.C.n}`);
const buio = corre('prova/culla', 9000, { luce: 0, sfogo: 0 }); assert(buio.m.C.n < 0.1 * a.m.C.n, `senza energia ne restano ${buio.m.C.n}`);
// legami reciproci
for (let i = 0; i < a.m.C.n; i++) for (let q = 0; q < a.m.C.nl[i]; q++) { const j = a.m.C.leg[i * 12 + q]; assert([...a.m.C.leg.slice(j * 12, j * 12 + a.m.C.nl[j])].includes(i)); }
console.log('ok culla');

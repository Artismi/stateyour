// 21, passo 1: grammatica dello sviluppo. Determinismo, masse finite, simmetria che emerge dal genoma (non da un operatore).
import assert from 'node:assert/strict';
import { sviluppa, genomaSviluppo, NGEN_SVILUPPO } from '../src/vita/sviluppo.js';
const a = sviluppa(genomaSviluppo('cosmo 1/prova sviluppo/0')), b = sviluppa(genomaSviluppo('cosmo 1/prova sviluppo/0'));
assert.equal(a.massa, b.massa); assert.equal(a.gemme.length, b.gemme.length);
for (let k = 0; k < 12; k++) { const s = sviluppa(genomaSviluppo(`cosmo 1/prova sviluppo/${k}`)); assert.ok(s.massa > 0 && Number.isFinite(s.massa) && s.gemme.length >= 1); }
// SIMMETRIA BILATERALE CONDIZIONALE: se i pesi dell'ingresso sin θ (indice 3) sono nulli, il corpo è speculare rispetto al piano
// x–z (ogni centro (x, y, z) ha il suo (x, −y, z), entro 1e-9 della lunghezza); con i pesi accesi in generale no.
const NI = 9, NH = 12;
for (let k = 0; k < 4; k++) {
  const g = genomaSviluppo(`cosmo 1/prova sviluppo/${k}`); for (let j = 0; j < NH; j++) g[j * NI + 3] = 0;
  const s = sviluppa(g), C = s.gemme.flatMap((G) => G.st.map((p) => p.c)), Lr = Math.max(...C.map((c) => Math.hypot(...c)));
  for (const c of C) assert.ok(C.some((d) => Math.hypot(d[0] - c[0], d[1] + c[1], d[2] - c[2]) < 1e-9 * Lr), `genoma ${k}: manca lo speculare`);
}
let asimmetrici = 0;
for (let k = 0; k < 4; k++) { const s = sviluppa(genomaSviluppo(`cosmo 1/prova sviluppo/${k}`)), C = s.gemme.flatMap((G) => G.st.map((p) => p.c)), Lr = Math.max(...C.map((c) => Math.hypot(...c)));
  if (!C.every((c) => C.some((d) => Math.hypot(d[0] - c[0], d[1] + c[1], d[2] - c[2]) < 1e-9 * Lr))) asimmetrici++; }
assert.ok(asimmetrici > 0, 'con sin θ acceso dovrebbe esistere almeno un corpo non speculare');
assert.equal(genomaSviluppo('x').length, NGEN_SVILUPPO);
console.log('ok sviluppo');

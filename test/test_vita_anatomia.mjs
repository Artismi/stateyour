// Prototipo 20a: anatomia dal genoma. Volumi esatti, suddivisione conservativa, determinismo, varietà di forma.
import assert from 'node:assert/strict';
import { genomaCasuale, anatomia, volumeTubo, suddividi, primitive } from '../src/vita/anatomia.js';
// 1. volume del tubo: cilindro ellittico e tronco di cono contro la formula chiusa
const cil = { st: [{ c: [0, 0, 0], a: 2, b: 1, u: [0, 0, 1] }, { c: [3, 0, 0], a: 2, b: 1, u: [0, 0, 1] }] };
assert.ok(Math.abs(volumeTubo(cil) - Math.PI * 2 * 3) < 1e-12);
const cono = { st: [{ c: [0, 0, 0], a: 1, b: 1, u: [0, 0, 1] }, { c: [2, 0, 0], a: 3, b: 3, u: [0, 0, 1] }] };
assert.ok(Math.abs(volumeTubo(cono) - Math.PI * 2 / 3 * (1 + 3 + 9)) < 1e-12);
// 2. suddivisione: somma dei volumi dei figli = volume del padre (regola 2)
const g = genomaCasuale('cosmo 1/prova anatomia'), an = anatomia(g);
for (const T of an.tubi.slice(0, 40)) for (const k of [2, 3, 5]) {
  const s = suddividi(T, k).reduce((t, f) => t + volumeTubo(f), 0), v = volumeTubo(T);
  assert.ok(Math.abs(s - v) <= 1e-9 * v, `${T.nome} k=${k}: ${s} ≠ ${v}`);
}
// 3. determinismo e varietà
assert.deepEqual(anatomia(genomaCasuale('cosmo 1/prova anatomia')).massa, an.massa);
const forme = Array.from({ length: 12 }, (_, k) => anatomia(genomaCasuale(`cosmo 1/prova anatomia/${k}`)));
for (const f of forme) assert.ok(f.massa > 0 && Number.isFinite(f.massa) && f.tubi.length > 0);
console.log(forme.map((f) => `N${f.N} L${(f.L * 1e3).toFixed(0)}mm arti${new Set(f.tubi.filter((t) => t.livello).map((t) => t.nome.split('/')[0])).size} m${(f.massa * 1e3).toFixed(2)}g ρ${f.densita.toFixed(0)} osso${(f.perTessuto.osso / f.massa).toFixed(2)} prim${primitive(f).length}`).join('\n'));
console.log('ok anatomia');

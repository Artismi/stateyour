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
// 4. 20b: il corpo fisico ha la massa esatta dell'anatomia; una vita breve resta finita
const { corpoAnatomico, vivi, NGEN_MOTO } = await import('../src/vita/locomozione.js');
const gm = genomaCasuale('cosmo 1/prova anatomia/0', 'fondatore', NGEN_MOTO), am = anatomia(gm), K = corpoAnatomico(gm, am);
assert.ok(Math.abs(K.c.m.reduce((a, b) => a + b, 0) - am.massa) <= 1e-12 * am.massa);
assert.ok(Math.abs(K.c.vol.reduce((a, b) => a + b, 0) - am.volume) <= 1e-12 * am.volume); // spinta dal volume vero, non dalle sfere sovrapposte
assert.deepEqual(anatomia(gm).massa, anatomia(genomaCasuale('cosmo 1/prova anatomia/0')).massa); // i geni del moto non toccano la forma
const r = vivi(gm, am, { T: 0.2, dt: 5e-5 }); assert.ok(r.finito && Number.isFinite(r.v));
// 5. 20c: impronta = area esatta della capsula orizzontale (rettangolo + cerchio), entro l'errore di griglia (soglia 2%, fissata prima)
const { impronta } = await import('../src/vita/evoluzione_anatomia.js');
const cap = { tubi: [{ st: [{ c: [0, 0, 0], u: [0, 0, 1], a: 1e-3, b: 1e-3 }, { c: [0.01, 0, 0], u: [0, 0, 1], a: 1e-3, b: 1e-3 }], tessuto: 'osso', livello: 0 }] };
assert.ok(Math.abs(impronta(cap) / (0.01 * 2e-3 + Math.PI * 1e-6) - 1) < 0.02);
// 6. 20d: pelle di un cilindro = 2πrL esatta; l'organo con gene g ha superficie A_pelle·e^g e alza l'O₂ massimo
const { superficiePelle, ossigeno } = await import('../src/vita/evoluzione_anatomia.js');
const cilP = { tubi: [{ involucro: true, st: [{ c: [0, 0, 0], a: 2e-3, b: 2e-3 }, { c: [0.01, 0, 0], a: 2e-3, b: 2e-3 }] }] };
assert.ok(Math.abs(superficiePelle(cilP) / (2 * Math.PI * 2e-3 * 0.01) - 1) < 1e-12);
const o0 = ossigeno(1e-4, -Infinity, 1e-6), o1 = ossigeno(1e-4, 0, 1e-6);
assert.ok(o0.Ao === 0 && o0.massaOrgano === 0 && Math.abs(o1.Ao - 1e-4) < 1e-18 && o1.Jmax > o0.Jmax);
// 7. 20e: core anossico di Krogh, caso esatto a = b/2 (rd² = b²(3/4 − ln2/2)) → frazione 1/4; b ≤ rd → 0.
//    Costo di Murray = minimo della potenza su r (ricerca a griglia fine, soglia 1e-6 fissata prima)
const { frazioneAnossica, costoCircolazione } = await import('../src/vita/evoluzione_anatomia.js');
const bK = 1e-3, rdK = bK * Math.sqrt(0.75 - Math.log(2) / 2);
assert.ok(Math.abs(frazioneAnossica([[bK, 1]], rdK) - 0.25) < 1e-9 && frazioneAnossica([[bK, 1]], bK) === 0);
{ const Q = 1e-9, Lm = 0.05, b = 300, mu = 8.9e-4; let mn = Infinity; for (let k = 0; k < 200000; k++) { const r = 1e-6 * 1.0001 ** k; mn = Math.min(mn, (8 * mu * Lm * Q * Q) / (Math.PI * r ** 4) + b * Math.PI * r * r * Lm); }
  assert.ok(Math.abs(costoCircolazione(Q, Lm, b) / mn - 1) < 1e-6); }
console.log('ok anatomia');

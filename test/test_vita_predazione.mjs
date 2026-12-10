// 21, passo 3: la predazione viene dalla geometria. Prove condizionali e conservazione del carbonio.
import assert from 'node:assert/strict';
import { bocche, ingombro, incontri, bilancioPrede } from '../src/vita/predazione.js';
const st = (a, b, r) => [{ c: a, a: r, b: r }, { c: b, a: r, b: r }], tubo = (a, b, r, o = {}) => ({ verso: 1, interna: false, duro: null, st: st(a, b, r), ...o });
const corpo = (gemme, v, volume) => ({ v, volume, bocche: bocche({ gemme }), ingombro: ingombro({ gemme }) });
const grosso = (bocca) => corpo([tubo([0, 0, 0], [-0.1, 0, 0], 0.02), ...(bocca ? [tubo([0, 0, 0], [-0.05, 0, 0], 0.01, { verso: -1 })] : [])], 0.02, 1e-4);
const preda = (extra = []) => corpo([tubo([0, 0, 0], [-0.02, 0, 0], 0.002), ...extra], 0.01, 2.5e-7);
const aculeo = (duro) => tubo([-0.01, 0, 0], [-0.01, 0.015, 0], 0.0005, { duro: duro ? { frac: 0.5, fuori: false } : null });
const mangia = (a, b) => incontri([a, b])[0][1] > 0;
assert.ok(mangia(grosso(true), preda()), 'con la bocca ingoia');
assert.ok(!mangia(grosso(false), preda()), 'senza cavità non può');
assert.ok(!mangia(preda(), grosso(true)), 'il piccolo non mangia il grosso');
assert.ok(!mangia(grosso(true), preda([aculeo(true)])), 'un aculeo duro più lungo della gola protegge');
assert.ok(mangia(grosso(true), preda([aculeo(false)])), 'lo stesso aculeo molle si piega e non protegge');
const P = [grosso(true), preda(), preda([aculeo(true)])], C = [1, 0.01, 0.01], K = incontri(P), b = bilancioPrede(K, C, 100, 50);
const dentro = b.preso.reduce((x, y) => x + y, 0), fuori = b.rischio.reduce((s, r, j) => s + r * C[j], 0);
assert.ok(dentro > 0 && Math.abs(dentro / fuori - 1) < 1e-12 && b.rischio[2] === 0);
console.log('ok predazione');

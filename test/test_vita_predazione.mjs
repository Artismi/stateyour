// 21, passo 3: la predazione viene dalla geometria. Prove condizionali e conservazione del carbonio.
import assert from 'node:assert/strict';
import { bocche, ingombro, incontri, bilancioPrede, siti, morso } from '../src/vita/predazione.js';
import { sviluppa, genomaSviluppo, massaSviluppo } from '../src/vita/sviluppo.js';
let idn = 0; const st = (a, b, r) => [{ c: a, a: r, b: r }, { c: b, a: r, b: r }], tubo = (a, b, r, o = {}) => ({ id: idn++, padre: null, muscolo: 0.4, grasso: 0.2, segmenti: 1, verso: 1, interna: false, duro: null, st: st(a, b, r), ...o });
const corpo = (gemme, v, volume) => { const r = gemme[0].id; gemme.slice(1).forEach((g) => { g.padre ??= r; }); const m = massaSviluppo(gemme); return { v, volume, massa: m.massa, bocche: bocche({ gemme }), ingombro: ingombro({ gemme }), siti: siti({ gemme }) }; };
const grosso = (bocca) => corpo([tubo([0, 0, 0], [-0.1, 0, 0], 0.02), ...(bocca ? [tubo([0, 0, 0], [-0.05, 0, 0], 0.01, { verso: -1 })] : [])], 0.02, 1e-4);
const preda = (extra = []) => corpo([tubo([0, 0, 0], [-0.02, 0, 0], 0.002), ...extra], 0.01, 2.5e-7);
const aculeo = (duro) => tubo([-0.01, 0, 0], [-0.01, 0.015, 0], 0.0005, { duro: duro ? { mat: 'osso', frac: 0.5, fuori: false } : null });
const mangia = (a, b) => incontri([a, b]).some((e) => e.i === 0 && e.j === 1 && e.intero); // ingoiata intera
assert.ok(mangia(grosso(true), preda()), 'con la bocca ingoia');
assert.ok(!mangia(grosso(false), preda()), 'senza cavità non può');
assert.ok(!mangia(preda(), grosso(true)), 'il piccolo non mangia il grosso');
assert.ok(!mangia(grosso(true), preda([aculeo(true)])), 'un aculeo duro più lungo della gola protegge');
assert.ok(mangia(grosso(true), preda([aculeo(false)])), 'lo stesso aculeo molle si piega e non protegge');

// ---- IL MORSO
const pelleMuscolo = (guscio, r = 0.02) => siti({ gemme: (() => { const g = [tubo([0, 0, 0], [-0.2, 0, 0], r, { duro: guscio ? { mat: 'osso', frac: 0.3, fuori: true } : null })]; massaSviluppo(g); return g; })() }).siti[0];
const bocca = (o) => ({ F: 300, pressione: 50e6, gola: 0.01, volume: 1e-5, ...o });
const nudo = pelleMuscolo(false), corazza = pelleMuscolo(true);
// 1. stacca un pezzo e mangia solo quello: meno del segmento, e tutto da tessuti che il morso ha attraversato
const m1 = morso(bocca(), nudo); assert.ok(m1.mangiato > 0 && m1.mangiato < nudo.massa && m1.caduto === 0 && !m1.morte);
assert.ok(Math.abs(Object.values(m1.tessuti).reduce((a, b) => a + b, 0) / m1.mangiato - 1) < 1e-12);
// lavoro: il pezzo è quello che la forza paga, F = 2π·∫G dz (entro 1e-9), se bocca e taglia non limitano
{ let z = 0, e = 0; for (const x of nudo.strati) { const t = Math.min(x.t, Math.max(0, m1.fondo - z)); e += t * x.G; z += x.t; } assert.ok(m1.fondo < 0.01 && Math.abs((2 * Math.PI * e) / 300 - 1) < 1e-9); }
// 2. solo se ha le caratteristiche: senza muscolo, senza pressione o contro un guscio più duro dei denti non stacca niente
assert.equal(morso(bocca({ F: 0 }), nudo).mangiato, 0); assert.equal(morso(bocca({ pressione: 0.5e6 }), nudo).mangiato, 0); assert.equal(morso(bocca(), corazza).mangiato, 0);
// 3. espone: con denti più duri rompe il guscio, e poi la stessa ferita è aperta anche per i denti di prima
const rotto = morso(bocca({ F: 3000, pressione: 150e6 }), corazza); assert.ok(rotto.tessuti.osso > 0 && rotto.fondo > corazza.strati[0].t && rotto.ferita > 0);
assert.ok(morso(bocca(), corazza, rotto.fondo).mangiato > 0, 'sulla ferita il guscio non protegge più');
assert.ok(!morso(bocca(), corazza, rotto.fondo).tessuti.osso);
// 4. recide un arto sottile: ingoia il tratto in bocca, il resto cade e NON è mangiato
const arto = siti({ gemme: (() => { const c = tubo([0, 0, 0], [-0.2, 0, 0], 0.02), g = [c, tubo([-0.1, 0.02, 0], [-0.1, 0.12, 0], 0.001, { padre: c.id })]; massaSviluppo(g); return g; })() }).siti[1];
const r4 = morso(bocca(), arto); assert.ok(r4.mangiato > 0 && r4.caduto > 0 && !r4.morte && Math.abs(r4.mangiato / arto.massa - 0.2) < 1e-9);
// 4b. il boccone sta nella cavità: lume piccolo, boccone piccolo
for (const s of [nudo, arto]) { const V = 1e-9, q = morso(bocca({ volume: V }), s); assert.ok(q.mangiato > 0 && q.mangiato <= V * 2000); }
// 5. i denti concentrano la forza: stessa bocca, con e senza una punta dura nell'apertura
{ const T = (dente) => { const c = tubo([0, 0, 0], [-0.1, 0, 0], 0.02), g = [c, tubo([0, 0, 0], [-0.05, 0, 0], 0.01, { verso: -1, padre: c.id })]; if (dente) g.push(tubo([0, 0.01, 0], [0.001, 0.005, 0], 0.0005, { padre: c.id, duro: { mat: 'osso', frac: 0.5, fuori: false } })); return bocche({ gemme: g })[0]; };
  assert.ok(T(true).denti === 1 && T(false).denti === 0 && T(true).pressione > 10 * T(false).pressione); }
// 6. conservazione del carbonio in una popolazione vera (fondatori): mangiato + caduto = perso da vivi + morti
const P = [grosso(true), preda(), preda([aculeo(true)])]; for (let k = 0; k < 12; k++) { const sv = sviluppa(genomaSviluppo(`cosmo 1/prova sviluppo/${k}`)); P.push({ v: 0.01, volume: sv.volume, massa: sv.massa, bocche: bocche(sv), ingombro: ingombro(sv), siti: siti(sv) }); }
const M = P.map((p) => p.massa), E = incontri(P), b = bilancioPrede(E, M, 100, 50, 86400), som = (v) => v.reduce((x, y) => x + y, 0);
const entra = som(b.preso) + som(b.caduto), esce = som(b.perso) + b.rischio.reduce((s, r, j) => s + r * M[j], 0);
assert.ok(entra > 0 && Math.abs(entra / esce - 1) < 1e-12, `${entra} ${esce}`); for (const v of [b.preso, b.perso, b.rischio, b.caduto]) assert.ok(v.every((x) => x >= -1e-18));
console.log('fondatori con bocca', P.slice(3).filter((p) => p.bocche.length).length, 'con denti', P.slice(3).filter((p) => p.bocche.some((m) => m.denti)).length, 'che mordono qualcuno', new Set(E.filter((e) => !e.intero && e.i > 2).map((e) => e.i)).size, 'che ingoiano', new Set(E.filter((e) => e.intero && e.i > 2).map((e) => e.i)).size, 'su 12');
console.log('ok predazione');

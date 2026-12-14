// Biosfera letta dal pianeta (dossier 24). Previsioni scritte prima di calcolare.
import fs from 'node:fs';
import { LUCE_TERRA, mareDelPianeta, biosferaDelPianeta, formaDellaNicchia } from '../src/vita/biosfera.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
const cat = JSON.parse(fs.readFileSync(new URL('../esperimenti/creatura/ecosistema/specie_larga12.json', import.meta.url)));
ok(LUCE_TERRA > 300 && LUCE_TERRA < 500, `la luce media sul mare della Terra è 300–500 µmol/m²/s: ${LUCE_TERRA.toFixed(0)}`);
// una Terra finta: 25 °C, luce della Terra, l'ossigeno con cui sono calcolati i corpi
const terra = (o = {}) => ({ id: 0, Tstella: 5772, clima: { acqua: 'liquida', T: 298.15, albedo: 0.306, bilancio: { arriva: 1361 / 4 } }, atmosfera: { pO2: 0.25 / 1.2 }, interno: { eta: 4.5e9 }, ...o });
const L = 'cosmo 9/galassia 0/stella 0/pianeta 0', vivo = { [`${L}/vita/abiogenesi`]: 1 };
const m = mareDelPianeta(terra(), null, L);
ok(Math.abs(m.luce - 1) < 1e-9 && Math.abs(m.O2 - 1) < 0.01 && Math.abs(m.mare.mu / 0.69 - 1.066 ** 5) < 1e-6, `sulla Terra finta luce 1, ossigeno 1, alghe ×1,066⁵ a 25 °C: ${m.luce}, ${m.O2.toFixed(3)}, ${m.mare.mu.toFixed(3)}`);
ok(biosferaDelPianeta(terra(), null, L, cat).quante === 0, 'senza il ramo della vita non c\'è nessuno');
ok(biosferaDelPianeta(terra({ atmosfera: { pO2: 0 } }), null, L, cat, { rami: vivo }).quante === 0, 'senza ossigeno nessun corpo che respira');
ok(biosferaDelPianeta(terra({ clima: { acqua: 'ghiaccio', T: 250 } }), null, L, cat, { rami: vivo }).quante === 0, 'senza acqua liquida niente albero');
const caldo = biosferaDelPianeta(terra({ clima: { acqua: 'liquida', T: 310, albedo: 0.306, bilancio: { arriva: 1361 / 4 } } }), null, L, cat, { rami: vivo });
ok(caldo.quante === 0 && caldo.mancano.length === 8, `a 37 °C i corpi del catalogo non valgono: ne mancano ${caldo.mancano.length} da calcolare`);
const b = biosferaDelPianeta(terra(), null, L, cat, { rami: vivo });
ok(b.quante > 0 && b.gilde.length > 0, `sulla Terra finta c'è un albero: ${b.quante} specie in ${b.gilde.length} gilde (${b.gilde.map((g) => g.nome).join(', ')})`);
ok(b.gilde.every((g) => g.separata <= 4500), 'nessuna gilda è più antica del pianeta');
// la forma di una nicchia: una comunità finta di due taglie (cellule di luce e un animale che le mangia), corpi finti
const cf = { lnm: [0, 7], tipi: [{ k: 0 }, { k: 1 }], B: [1, 1], pref: [[0, 0], [1, 0]], livello: [1, 2] }, catf = [{ nome: 'a', cibo: 'acqua', modo: 'fermo', R: 1 }, { nome: 'b', cibo: 'acqua', modo: 'nuota', R: 2 }, { nome: 'c', cibo: 'preda', modo: 'nuota', R: 1 }];
const rivf = (v, q) => ({ modo: v.modo, R: v.modo === 'fermo' ? q.raggio * 1e3 : 3, U: 0, forma: { lungo: 1, largo: 1, alto: 1, tessuti: {} } });
const cel = formaDellaNicchia({ k: 0, raggio: 5e-6, phiL: 0.3, phiF: 0 }, { c: cf, T: 293, O2: 1, catalogo: catf, rivaluta: rivf });
const pic = formaDellaNicchia({ k: 1, raggio: 1e-3, phiL: 0, phiF: 0.6 }, { c: cf, T: 293, O2: 1, catalogo: catf, rivaluta: rivf }), gra = formaDellaNicchia({ k: 1, raggio: 5e-3, phiL: 0, phiF: 0.6 }, { c: cf, T: 293, O2: 1, catalogo: catf, rivaluta: rivf });
ok(cel.tipo === 'cellula', `una cellula di 5 µm: Reynolds ${cel.Re.toExponential(1)}, è una cellula`);
ok(pic.cibo === 'acqua' && pic.modo === 'fermo' && gra.modo === 'nuota', `chi mangia cellule filtra; a 1 mm sta fermo (spende meno), a 5 mm nuota: ${pic.modo}, ${gra.modo}`);
process.exit(rossi ? 1 : 0);

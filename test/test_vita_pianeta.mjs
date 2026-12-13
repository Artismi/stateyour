// Biosfera letta dal pianeta (dossier 24). Previsioni scritte prima di calcolare.
import fs from 'node:fs';
import { LUCE_TERRA, mareDelPianeta, biosferaDelPianeta } from '../src/vita/biosfera.js';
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
process.exit(rossi ? 1 : 0);

// node pianeta.mjs <catalogo.json> [stella] [fotosintesi 0|1] [pianeta]: il sistema intero letto dal primo pianeta con acqua liquida della stella
// (galassia 0 del cosmo 1), con la vita nata (ramo abiogenesi = 1) e il ramo della fotosintesi che libera ossigeno.
import fs from 'node:fs'; import * as CO from '../../../src/camera/cosmo.js'; import { biosferaDelPianeta } from '../../../src/vita/biosfera.js'; import { misuraCorpo } from '../../../src/vita/misura_corpo.js';
// i corpi del catalogo (specie2.mjs: ogni voce ha il suo file) si rivalutano nelle condizioni del pianeta: nessun corpo si rifà da zero
const letti = new Map(), leggi = (f) => { if (!letti.has(f)) letti.set(f, [JSON.parse(fs.readFileSync(f + '.json', 'utf8')), JSON.parse(fs.readFileSync(f + '.stato', 'utf8'))]); return letti.get(f); };
const rivaluta = (v, qui) => misuraCorpo(...leggi(v.file), qui);
const [cat, s = 0, oss = 1, pid = null] = process.argv.slice(2), S = CO.sistema(1, 0, +s), P = pid != null ? S.pianeti.find((p) => p.id === +pid) : S.pianeti.find((p) => p.clima?.acqua === 'liquida');
if (!P) { console.log('nessun pianeta con acqua liquida attorno alla stella', s); process.exit(0); }
const L = `cosmo 1/galassia 0/stella ${s}/pianeta ${P.id}`, rami = { [`${L}/vita/abiogenesi`]: 1, [`${L}/vita/fotosintesi_ossigenica`]: +oss };
const b = biosferaDelPianeta(P, S.stella, L, JSON.parse(fs.readFileSync(cat, 'utf8')), { rami, rivaluta, chiave: { cosmo: 1, galassia: 0, stella: +s, pianeta: P.id } });
console.log(L); for (const p of b.perche) console.log('  perché:', p);
for (const g of b.gilde) { console.log(`  gilda ${g.nome.padEnd(24)} ${String(g.specie).padStart(5)} specie, separata ${g.separata.toFixed(0)} Ma, corona ${g.corona.toFixed(0)} Ma — ${g.perche}`); if (g.nicchia) console.log('      nicchie:', g.nicchia); }
if (b.quante) console.log(`  ${b.quante} specie su 1 km²`); for (const m of b.mancano) console.log('  manca:', m.comando);
for (const j of (b.quante <= 40 ? [...Array(b.quante).keys()] : [0, Math.floor(b.quante / 2), b.quante - 1])) { const x = b.specie(j); console.log(`  specie ${j}: ${x.cibo} ${x.modo}, raggio ${(x.raggio * 1e3).toFixed(2)} mm, ${(x.massa * 1e3).toPrecision(2)} mg C, R* ${x.R?.toPrecision(3)}, ${x.regge ? 'si mantiene' : 'a questa taglia non si mantiene'}, sorella da ${x.sorella?.toPrecision(2) ?? '—'} Ma`); }

// Biosfera: dalle necessità del luogo all'albero della vita (dossier 24). Previsioni scritte prima di calcolare.
import fs from 'node:fs';
import { biosfera, necessita } from '../src/vita/biosfera.js';
let rossi = 0; const ok = (c, t) => { console.log(`${c ? 'ok  ' : 'ROSSO'} ${t}`); if (!c) rossi++; };
const cat = JSON.parse(fs.readFileSync(new URL('../esperimenti/creatura/ecosistema/specie_larga12.json', import.meta.url)));
const luogo = 'cosmo 1/galassia 0/stella 21/pianeta 0/mare 3', o = { mare: { K: 0.3 }, T: 3000 };
const b = biosfera(luogo, cat, o), c = biosfera(luogo, cat, o), d = biosfera(luogo + '1', cat, o);
ok(b.gilde.map((g) => g.nome).join() === b.eco.specie.filter((s) => s.vive).sort((x, y) => y.biomassa - x.biomassa).map((s) => s.nome).join(), `le gilde sono i sopravvissuti del mare: ${b.gilde.map((g) => g.nome).join(', ')}`);
const j = Math.floor(b.quante / 2);
ok(JSON.stringify(b.specie(j)) === JSON.stringify(c.specie(j)) && b.parenti(3, j) === c.parenti(3, j), 'stesso indirizzo, stessa specie e stessi parenti');
ok(b.specie(j).massa !== d.specie(j).massa, 'altro luogo, altra specie');
const g = b.gilde[0], tutte = Array.from({ length: g.specie }, (_, k) => b.specie(g.da + k));
const mm = tutte.reduce((a, s) => a + s.massa, 0) / tutte.length / (g.Cb * 12), ni = tutte.reduce((a, s) => a + s.individui, 0) / g.individui;
ok(Math.abs(mm - 1) < 0.05, `la correzione di massa ha media nulla: media ${mm.toFixed(3)} su ${g.specie} specie`);
ok(Math.abs(ni - 1) < 0.05, `gli individui delle specie sommano a quelli della gilda: ${ni.toFixed(3)}`);
let ultra = true, sotto = true; for (let q = 0; q < 200; q++) { const [x, y, z] = [q * 37, q * 91 + 5, q * 13 + 900].map((v) => v % b.quante), a = b.parenti(x, z), m = Math.max(b.parenti(x, y), b.parenti(y, z)); if (a > m + 1e-9) ultra = false; if (a > o.T) sotto = false; }
ok(b.gilde.every((G) => G.corona <= G.separata), 'ogni gilda è un clade: le sue specie si separano dopo che la gilda si è separata dalle altre');
ok(ultra, 'i tempi di parentela sono ultrametrici'); ok(sotto, `nessun antenato è più antico della radice (${o.T} Ma)`);
const senza = necessita({ cade: 1 }).map((f) => f.cibo);
ok(!senza.includes('acqua') && !senza.includes('fondo'), `se le alghe affondano più in fretta di quanto crescono non ci sono filtratori né detrito: ${senza.join(', ')}`);
for (const G of b.gilde) console.log(`  ${G.nome.padEnd(24)} specie ${String(G.specie).padStart(6)}  separata ${G.separata.toFixed(0)} Ma  corona ${G.corona.toFixed(0)} Ma`);
// con il corpo di ogni taglia (qui finto: R* cresce col quadrato della distanza in logaritmo dalla taglia trovata) le specie nascono dalle nicchie
let chiesti = 0; const finto = (v, q) => { chiesti++; const x = Math.log(q.raggio / 3e-3); return { ...v, R: v.R * (1 + x * x), Cb: v.Cb * (q.raggio / 3e-3) ** 3, tot: v.tot }; };
const bc = biosfera(luogo, cat, { ...o, corpo: finto });
const tutte2 = Array.from({ length: bc.quante }, (_, k) => bc.specie(k)), prima = chiesti; bc.specie(0);
ok(chiesti === prima, 'il corpo di una specie si rivaluta una volta sola');
ok(bc.gilde.every((G) => (['acqua', 'preda', 'fondo'].includes(G.cibo) ? G.specie === Math.min(G.nicchie, G.specie) && G.raggi.length >= G.specie : G.specie === 1)), `le specie sono le nicchie di taglia: ${bc.gilde.map((G) => G.cibo + ' ' + G.specie + '/' + G.nicchie).join(', ')}`);
ok(tutte2.every((x) => x.regge), 'ogni specie si mantiene nella sua banda di cibo');
ok(new Set(tutte2.map((x) => x.gilda + x.raggio)).size === tutte2.length, 'nella stessa gilda non ci sono due specie della stessa taglia');
process.exit(rossi ? 1 : 0);

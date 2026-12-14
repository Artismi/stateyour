// node intero.mjs stella:pianeta ...: la biosfera intera (senza gilde) di ogni pianeta, con la vita nata e la fotosintesi che libera ossigeno
import * as CO from '../../../src/camera/cosmo.js'; import { biosferaIntera } from '../../../src/vita/biosfera.js'; import { misuraCorpo } from '../../../src/vita/misura_corpo.js'; import fs from 'node:fs'; import zlib from 'node:zlib';
// i corpi in memoria (specie2.mjs): CATALOGO=… ; senza, le nicchie restano senza forma
// il catalogo (catalogo/catalogo.json): i percorsi dei corpi sono relativi alla sua cartella; i file possono essere compressi (.gz)
const catalogo = process.env.CATALOGO ? JSON.parse(fs.readFileSync(process.env.CATALOGO, 'utf8')) : null, base = process.env.CATALOGO ? process.env.CATALOGO.replace(/[^/]*$/, '') : '', letti = new Map();
const testo = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : zlib.gunzipSync(fs.readFileSync(f + '.gz')).toString('utf8'));
const leggi = (f) => { const g = f.startsWith('/') ? f : base + f; if (!letti.has(g)) letti.set(g, [JSON.parse(testo(g + '.json')), JSON.parse(testo(g + '.stato'))]); return letti.get(g); };
const rivaluta = (v, qui) => misuraCorpo(...leggi(v.file), qui);
for (const sp of process.argv.slice(2)) {
  const [s, p] = sp.split(':').map(Number), S = CO.sistema(1, 0, s), P = S.pianeti.find((x) => x.id === p), L = `cosmo 1/galassia 0/stella ${s}/pianeta ${p}`;
  const b = biosferaIntera(P, S.stella, L, { rami: { [`${L}/vita/abiogenesi`]: 1, [`${L}/vita/fotosintesi_ossigenica`]: 1 }, chiave: { cosmo: 1, galassia: 0, stella: s, pianeta: p }, catalogo, rivaluta });
  console.log(`\n${L}`); for (const x of b.perche) console.log('  perché:', x);
  if (!b.quante) continue;
  console.log(`  ${b.nicchie.length} nicchie, ${b.quante} specie su 1 km², radice ${b.tronco.T.toFixed(0)} Ma`);
  for (const n of b.nicchie) { console.log(`   ${n.nome.padStart(9)}  luce ${n.phiL} bocca ${n.phiF}  livello ${n.livello.toFixed(1)}  ${n.individui.toPrecision(2).padStart(8)} per m²  ${String(n.specie).padStart(6)} specie  separata ${n.separata.toFixed(0)} Ma`); const fo = n.forma; if (fo) console.log(fo.tipo === 'corpo' ? `              forma: ${fo.cibo} ${fo.modo}, ${fo.lungo}×${fo.largo}×${fo.alto} mm, sostiene ${fo.tessuti.sostiene} contrae ${fo.tessuti.contrae} trasporta ${fo.tessuti.trasporta}, R* ${fo.R.toPrecision(3)} (${fo.confronto}) — ${fo.perche}` : `              forma: ${fo.tipo} — ${fo.perche ?? ''}`); }
  // le specie: in ogni nicchia la prima, due sorelle e una lontana
  for (const n of b.nicchie) for (const i of [...new Set([0, 1, Math.floor(n.specie / 2), n.specie - 1])].filter((i) => i < n.specie)) { const x = b.specie(n.da + i), c = x.corpo;
    console.log(`     specie ${x.j} (${n.nome}): ${c.modo}, ${c.lungo}×${c.largo}×${c.alto} mm, luce ${c.luce} bocca ${c.bocca}, tessuti ${Object.values(c.tessuti).join('/')}, sorella da ${x.sorella?.toPrecision(2) ?? '—'} Ma`); }
}

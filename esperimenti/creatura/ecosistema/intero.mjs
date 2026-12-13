// node intero.mjs stella:pianeta ...: la biosfera intera (senza gilde) di ogni pianeta, con la vita nata e la fotosintesi che libera ossigeno
import * as CO from '../../../src/camera/cosmo.js'; import { biosferaIntera } from '../../../src/vita/biosfera.js';
for (const sp of process.argv.slice(2)) {
  const [s, p] = sp.split(':').map(Number), S = CO.sistema(1, 0, s), P = S.pianeti.find((x) => x.id === p), L = `cosmo 1/galassia 0/stella ${s}/pianeta ${p}`;
  const b = biosferaIntera(P, S.stella, L, { rami: { [`${L}/vita/abiogenesi`]: 1, [`${L}/vita/fotosintesi_ossigenica`]: 1 }, chiave: { cosmo: 1, galassia: 0, stella: s, pianeta: p } });
  console.log(`\n${L}`); for (const x of b.perche) console.log('  perché:', x);
  if (!b.quante) continue;
  console.log(`  ${b.nicchie.length} nicchie, ${b.quante} specie su 1 km², radice ${b.tronco.T.toFixed(0)} Ma`);
  for (const n of b.nicchie) console.log(`   ${n.nome.padStart(9)}  luce ${n.phiL} bocca ${n.phiF}  livello ${n.livello.toFixed(1)}  ${n.individui.toPrecision(2).padStart(8)} per m²  ${String(n.specie).padStart(6)} specie  separata ${n.separata.toFixed(0)} Ma`);
}

// node galleria.mjs stella:pianeta ... > galleria.json: per ogni pianeta, per ogni nicchia alcune specie (la prima, una sorella, due
// lontane), con i caratteri e il corpo dai caratteri (biosfera.js). Serve alla vista galleria.html.
import * as CO from '../../../src/camera/cosmo.js'; import { biosferaIntera } from '../../../src/vita/biosfera.js';
const out = [];
for (const sp of process.argv.slice(2)) {
  const [s, p] = sp.split(':').map(Number), S = CO.sistema(1, 0, s), P = S.pianeti.find((x) => x.id === p), L = `cosmo 1/galassia 0/stella ${s}/pianeta ${p}`;
  const b = biosferaIntera(P, S.stella, L, { rami: { [`${L}/vita/abiogenesi`]: 1, [`${L}/vita/fotosintesi_ossigenica`]: 1 }, chiave: { cosmo: 1, galassia: 0, stella: s, pianeta: p } });
  if (!b.quante) continue;
  const specie = [];
  for (const n of b.nicchie) for (const i of [...new Set([0, 1, Math.floor(n.specie / 3), Math.floor((2 * n.specie) / 3)])].filter((i) => i < n.specie)) {
    const x = b.specie(n.da + i); specie.push({ j: String(x.j), nicchia: x.nicchia, oggi: x.oggi, livello: +x.livello.toFixed(2), sorella: x.sorella, ...x.corpo, caratteri: x.caratteri, individui: n.individui, nspecie: n.specie });
  }
  out.push({ luogo: L, T: b.mare.T, perche: b.perche, quante: b.quante, nicchie: b.nicchie.length, specie });
  console.error(L, specie.length);
}
console.log(JSON.stringify(out));

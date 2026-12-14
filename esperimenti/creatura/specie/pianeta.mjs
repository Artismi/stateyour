// node pianeta.mjs <catalogo.json> <cartella> stella:pianeta [specie per nicchia]: LE SPECIE DEL PIANETA, OGNUNA COL SUO CORPO. Passo 1 di 3.
// La biosfera intera (biosfera.js) dà le nicchie e quante specie ciascuna regge sul mare del pianeta; ogni specie è un indirizzo.
// Il corpo di una specie: il corpo calcolato della nicchia dove vive oggi (catalogo), più le onde della sua stirpe con le ampiezze
// che la sua linea ha accumulato sull'albero (corpo_specie.js). Qui lo si VALUTA com'è (misura_corpo.js, alla taglia, temperatura e
// ossigeno della specie) e si scrive il lavoro per la selezione (seleziona.mjs: lo stesso corpo ricresce verso il suo ottimo vicino).
// Per ogni nicchia con un corpo: alcune specie a caso (dal suo indirizzo) e la sorella della prima: le sorelle si somigliano.
import fs from 'node:fs'; import zlib from 'node:zlib';
import * as CO from '../../../src/camera/cosmo.js'; import { biosferaIntera } from '../../../src/vita/biosfera.js'; import { misuraCorpo } from '../../../src/vita/misura_corpo.js';
import { statoDellaSpecie } from '../../../src/vita/corpo_specie.js'; import { serie } from '../../../src/camera/eredita.js'; import { voce, nm } from './vetrina.mjs';
const [cat, dir, sp, quante = 2] = process.argv.slice(2), catalogo = JSON.parse(fs.readFileSync(cat, 'utf8')), base = cat.replace(/[^/]*$/, ''), letti = new Map(), t0 = Date.now(), s_ = () => ((Date.now() - t0) / 1e3) | 0;
const testo = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : zlib.gunzipSync(fs.readFileSync(f + '.gz')).toString('utf8'));
const leggi = (f) => { if (!letti.has(f)) letti.set(f, [JSON.parse(testo(base + f + '.json')), JSON.parse(testo(base + f + '.stato'))]); return letti.get(f); };
const rivaluta = (v, qui) => misuraCorpo(...leggi(v.file), qui);
const [s, p] = sp.split(':').map(Number), S = CO.sistema(1, 0, s), P = S.pianeti.find((x) => x.id === p), L = `cosmo 1/galassia 0/stella ${s}/pianeta ${p}`;
const b = biosferaIntera(P, S.stella, L, { rami: { [`${L}/vita/abiogenesi`]: 1, [`${L}/vita/fotosintesi_ossigenica`]: 1 }, chiave: { cosmo: 1, galassia: 0, stella: s, pianeta: p }, catalogo, rivaluta });
const an = b.nicchie.filter((n) => n.raggio > 1e-4), tutte = an.reduce((a, n) => a + n.specie, 0);
const pianeta = { mare: b.area, nicchie: b.nicchie.length, animali: an.length, specie: b.quante, specieAnimali: tutte, T: b.mare.T, O2: b.mare.O2, elenco: b.nicchie.map((n) => ({ nome: n.nome, livello: n.livello, specie: n.specie, corpo: n.forma?.da ?? null })) };
console.log('mare', (b.area / 1e6).toExponential(2), 'km², nicchie', b.nicchie.length, 'di animali', an.length, 'specie', b.quante, 'animali', tutte, 's', s_());
fs.mkdirSync(dir + '/voci', { recursive: true }); const lavori = [], u = serie(L, 'vita/specie/vetrina');
an.forEach((n, z) => {
  const scelte = new Set(); for (let q = 0; q < quante; q++) scelte.add(n.da + Math.floor(u(z * 16 + q) * n.specie)); const j0 = [...scelte][0]; if (n.specie > 1) scelte.add(j0 + 1 < n.da + n.specie ? j0 + 1 : j0 - 1);
  for (const j of [...scelte].sort((a, c) => a - c)) {
    const x = b.specie(j), fo = x.forma; if (!fo || fo.tipo !== 'corpo') { console.log(' specie', j, 'oggi in', x.oggi, ': senza corpo calcolato'); continue; }
    const v = catalogo.find((q) => q.nome === fo.da), [B, st] = leggi(v.file), st2 = statoDellaSpecie(st, B.n, x.geni.a, x.geni.onde), qui = { T: b.mare.T, O2: b.mare.O2, raggio: x.corpo.raggio };
    const m = misuraCorpo(B, st2, { ...qui, corpo: true }), m0 = misuraCorpo(B, st, qui), sor = x.sorella == null ? '—' : `${x.sorella.toFixed(1)} Ma`;
    const Lv = { j, indirizzo: x.indirizzo, file: v.file, cibo: m.cibo, modo: m.modo, n: B.n, onda: B.onda ?? null, ...qui, geni: x.geni.a, onde: x.geni.onde, mare: `${s}/${p}`, R0: m0.R, Rmutato: m.R,
      righe: [['Nicchia', `${x.oggi}, livello ${x.livello.toFixed(1)}, ${n.specie.toLocaleString('it')} specie`], ['Corpo della nicchia', `${fo.da} (${m.cibo}, ${m.modo})`], ['Taglia', `raggio ${nm(x.corpo.raggio * 1e3)} mm`], ['Sorella più vicina', sor]] };
    lavori.push(Lv); fs.writeFileSync(`${dir}/voci/${j}.mutato.json`, JSON.stringify(voce(m.corpo, Lv, [['R* col corpo mutato', `${nm(m.R)} (corpo della nicchia: ${nm(m0.R)})`]])));
    console.log(' specie', j, x.oggi, fo.da, 'raggio', (x.corpo.raggio * 1e3).toFixed(2), 'mm R', nm(m.R), 'nicchia', nm(m0.R), 'forma', m.forma.lungo, m.forma.largo, m.forma.alto, 'sorella', sor, 's', s_());
  }
});
fs.writeFileSync(`${dir}/lavori.json`, JSON.stringify({ pianeta, lavori }));
console.log(lavori.length, 'specie col loro corpo, s', s_());

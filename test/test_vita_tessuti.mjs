// test_vita_tessuti.mjs — prototipo 13: il corpo fatto di cellule (zoom dentro un elemento di tessuto).
// Tolleranze fissate nel dossier 13_tessuti_cellule.md prima della misura. node strumenti/nodo.cjs test/test_vita_tessuti.mjs
import { composizione, rigiditaDa, conteggi, radice, figli, cellule, totale, celluleIn, TIPI } from '../src/vita/tessuti.js';
import { LEGGI } from '../src/vita/corpi.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

// 1. la rigidità dell'elemento dalla composizione (Lichtenecker) è la stessa legge usata dalla fisica: E_molle^(1−b)·E_osso^b
{ let peggio = 0; for (const b of [0, 0.1, 0.5, 0.9, 1]) for (const a of [0, 0.5, 1]) for (const bo of [false, true]) {
    const E = rigiditaDa(composizione({ b, attivazione: a, bocca: bo, accoppiamento: 0.5 })), att = LEGGI.Emolle * Math.pow(LEGGI.Eosso / LEGGI.Emolle, b); peggio = Math.max(peggio, Math.abs(E / att - 1)); }
  prova('rigidità dalle cellule = rigidità della fisica', peggio <= 1e-12, peggio.toExponential(1)); }
// 2. conteggi interi che sommano a N
{ const f = composizione({ b: 0.3, attivazione: 0.7, bocca: true, accoppiamento: 0.4 }), N = celluleIn(1e-3), c = conteggi(N, f), som = TIPI.reduce((s, t) => s + c[t], 0), dev = Math.max(...TIPI.map((t) => Math.abs(c[t] - N * f[t])));
  prova('conteggi per tipo: somma esatta, scarto < 1', som === N && dev < 1, `N = ${N} cellule in un elemento di 1 mm; ${TIPI.map((t) => `${t} ${c[t]}`).join(', ')}`); }
// 3–4. zoom: tre livelli, conservazione esatta per tipo; cellule di una foglia con media genica = padre e dentro il cubo
const el = { s: 1e-3, centro: [0, 0, 1e-3], stato: Float64Array.from({ length: 12 }, (_, i) => Math.sin(i)), b: 0.3, attivazione: 0.7, bocca: true, accoppiamento: 0.4 };
const R = radice('cosmo 1/prova tessuti/organismo 0/elemento 3', el);
{
  let ok = true, nodi = [R];
  for (let l = 0; l < 3; l++) { const nuovi = []; for (const n of nodi) { const F = figli(n); for (const t of TIPI) if (F.reduce((s, x) => s + x.conteggi[t], 0) !== n.conteggi[t]) ok = false; nuovi.push(...F); } nodi = nuovi; }
  prova('zoom: i figli sommano esattamente al padre (3 livelli, per tipo)', ok, `${nodi.length} nodi al livello 3, ${totale(nodi[0])} cellule nel primo`);
  // una foglia piccola: scendo finché ≤ 2000 cellule
  let f = R; while (totale(f) > 2000) f = figli(f)[0];
  const C = cellule(f); let dm = 0; for (let r = 0; r < 12; r++) dm = Math.max(dm, Math.abs(C.reduce((s, c) => s + c.stato[r], 0) / C.length - f.stato[r]));
  const dentro = C.every((c) => c.p.every((x, d) => Math.abs(x - f.centro[d]) <= f.lato / 2));
  prova('foglia: media genica = padre, cellule dentro il suo cubo', dm <= 1e-12 && dentro && C.length === totale(f), `${C.length} cellule al livello ${f.livello}, scarto ${dm.toExponential(1)}`);
}
// 5. determinismo
prova('determinismo', JSON.stringify(figli(R).map((x) => x.conteggi)) === JSON.stringify(figli(radice('cosmo 1/prova tessuti/organismo 0/elemento 3', el)).map((x) => x.conteggi)));

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);

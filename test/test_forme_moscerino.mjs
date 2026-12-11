// test_forme_moscerino.mjs — il moscerino che dice, da una parola, l'indirizzo di una forma (src/forme/moscerino.js,
// src/forme/sagoma.js, FORME.md):
//   A. il giudice: i pezzi combinati (tetto, tolti, doppi) a cubetti e di fronte sono il solido dell'indirizzo scritto,
//      cella per cella, e il testo si rilegge uguale; la forma giusta costa meno del vuoto e del rovescio;
//   B. l'odore: parole vicine nel lessico accendono cellule di Kenyon in comune più di parole lontane; il codice è rado;
//   C. impara: dieci parole, poche generazioni di scosse; i bit medi calano;
//   D. il collasso: guardando il disegno ogni parola non peggiora, e la media migliora; il pensiero (i rami tenuti)
//      riletto rifà la stessa forma, testo per testo;
//   E. lo stesso nome, lo stesso moscerino; un altro ramo della sorgente, un altro moscerino;
//   F. l'occhio (occhio.js): un disco disegnato si immagina come una palla; i pezzi a cubetti sono il solido
//      dell'indirizzo; in 3D, per un disco, la sfera batte la lastra che di fronte è uguale; il moscerino impara anche
//      con il giudice in 3D;
//   G. la lettura (lettura.js) e l'insegnamento: la casa si legge come un blocco con un tetto sopra, il castello con
//      pezzi a specchio, l'albero (una cosa nata) con una palla; scritta nelle sinapsi, l'istinto la ripete;
//   H. parole mai viste: richiamare una forma intera costa meno che mescolare i numeri; guardare tra i ricordi e
//      collassare batte la forma vuota e il ricordo da cui parte; anche a pezzi; lo sguardo riletto rifà la stessa forma; anche
//      l'insegnamento pulito fa ripetere la lettura.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sagomaPezzi, sagomaAlbero, alberoDaPezzi, quantizzaPezzi, voto, bersaglio, testoPezzi } from '../src/forme/sagoma.js';
import * as M from '../src/forme/moscerino.js';
import { voxelPezzi, voto3d } from '../src/forme/sagoma.js';
import { spessore, voxel, nuvola } from '../src/forme/occhio.js';
import * as A from '../src/forme/alfabeto.js';
import { leggiDisegno } from '../src/forme/lettura.js';

let ok = 0; const T0 = performance.now();
const prova = (nome, f) => { const t = performance.now(); f(); ok++; console.log(`  ✓ ${nome} (${((performance.now() - t) / 1000).toFixed(1)} s)`); };
const dati = JSON.parse(readFileSync(new URL('../src/forme/dati/parole.json', import.meta.url), 'utf8'));
const DIECI = ['tazza', 'faro', 'fungo', 'candela', 'albero', 'casa', 'sedia', 'tavolo', 'castello', 'chiesa'];

console.log('A. il giudice');
const COMPOSTA = quantizzaPezzi([
  { tipo: 'blocco', cx: 0, cz: -0.4, w: 1.2, d: 0.9, h: 0.9 }, { tipo: 'tetto', cx: 0, cz: 0.35, w: 1.4, d: 1.0, h: 0.6 },
  { tipo: 'blocco', cx: 0.2, cz: -0.6, w: 0.25, d: 2, h: 0.5, tolto: true }, { tipo: 'palla', cx: -0.1, cz: -0.1, w: 0.4, tolto: true },
  { tipo: 'colonna', cx: 0.6, cz: 0.5, w: 0.15, h: 0.5, doppio: true }, { tipo: 'cono', cx: -0.7, cz: -0.7, w: 0.3, h: 0.3, k: 0.3 },
  { tipo: 'palla', cx: 0.75, cz: -0.75, w: 0.3 },
], 0.01);
prova('i pezzi combinati, a cubetti e di fronte, sono il solido scritto', () => {
  const n = 32, q = 0.01, al = alberoDaPezzi(COMPOSTA, q), f = A.compila(al), X = voxelPezzi(COMPOSTA, n, undefined, q);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) {
    assert.equal(X[(j * n + i) * n + k] >= 0.5, f(-1 + (i + 0.5) * 2 / n, -1 + (k + 0.5) * 2 / n, 1 - (j + 0.5) * 2 / n) <= 0, `cubetto ${i} ${j} ${k}`);
  }
  // di fronte: la proiezione dei cubetti, e il solido campionato alle stesse profondità
  const S = sagomaPezzi(COMPOSTA, n, undefined, q), V = sagomaAlbero(al, n, n);
  for (let c = 0; c < n * n; c++) {
    let p = 0; for (let k = 0; k < n; k++) p = Math.max(p, X[c * n + k]);
    assert.ok(Math.abs(S[c] - p) < 1e-6, `cella ${c}`);
    assert.equal(S[c] >= 0.5, V[c] > 0, `cella ${c}`);
  }
  // il testo scritto si rilegge nello stesso solido
  const g = A.compila(A.leggi(testoPezzi(COMPOSTA, n, 'casa')));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = 0; k < n; k += 3) {
    const x = -1 + (i + 0.5) * 2 / n, y = -1 + (k + 0.5) * 2 / n, z = 1 - (j + 0.5) * 2 / n;
    assert.equal(f(x, y, z) <= 0, g(x, y, z) <= 0);
  }
});
prova('la lettura della casa costa meno del vuoto e del rovescio', () => {
  const T = bersaglio(dati.parole.casa), r = leggiDisegno(T, 32);
  const vuoto = voto([], T, 32).bit, rovescio = voto([{ tipo: 'blocco', cx: -0.75, cz: 0, w: 0.5, h: 2 }, { tipo: 'blocco', cx: 0.75, cz: 0, w: 0.5, h: 2 }], T, 32).bit;
  assert.ok(r.bit < vuoto && r.bit < rovescio, `${r.bit} ${vuoto} ${rovescio}`);
});

console.log('B. l\'odore');
const m = M.nasci('prova');
const tutte = M.prepara(m, dati, [...DIECI, 'lampione']);
const insieme = tutte.slice(0, DIECI.length), lampione = tutte[DIECI.length];
prova('rado, e vicino a chi somiglia', () => {
  for (const w of tutte) assert.ok(w.accese.length > 0 && w.accese.length <= M.ANATOMIA.kenyon * M.ANATOMIA.accese);
  const comuni = (a, b) => { const S = new Set(a.accese); return [...b.accese].filter((k) => S.has(k)).length; };
  const faro = insieme[DIECI.indexOf('faro')], tazza = insieme[DIECI.indexOf('tazza')];
  assert.ok(comuni(lampione, faro) > comuni(lampione, tazza), `lampione~faro ${comuni(lampione, faro)}, lampione~tazza ${comuni(lampione, tazza)}`);
});

console.log('C. impara');
const prima = M.bitMedi(m, insieme);
prova('40 generazioni: i bit medi calano di almeno un quarto', () => {
  for (let g = 0; g < 40; g++) M.generazione(m, insieme);
  const dopo = M.bitMedi(m, insieme);
  console.log(`      bit medi: ${prima.toFixed(0)} → ${dopo.toFixed(0)}`);
  assert.ok(dopo < 0.75 * prima, `${prima} → ${dopo}`);
});

console.log('D. il collasso');
prova('guardando non si peggiora; il pensiero rifà la forma', () => {
  let a = 0, b = 0;
  for (const w of insieme) {
    const c = M.collassa(m, w, { prove: 150 });
    assert.ok(c.bit <= c.istinto.bit, w.parola);
    a += c.istinto.bit; b += c.bit;
    const r = M.ripensa(m, w, c.pensiero, { prove: 150 });
    assert.equal(r.testo, c.testo, w.parola);
    assert.equal(r.bit, c.bit, w.parola);
  }
  console.log(`      istinto ${(a / insieme.length).toFixed(0)} bit → guardando ${(b / insieme.length).toFixed(0)} bit`);
  assert.ok(b < a);
});

console.log('E. il nome e i rami');
prova('stesso nome, stesso cervello; un altro ramo, un altro', () => {
  const x = M.nasci('prova'), y = M.nasci('prova'), z = M.nasci('prova', { 'forme/prova/pesi di nascita': 1 });
  assert.deepEqual(x.W, y.W);
  assert.deepEqual(x.da, z.da);
  assert.notDeepEqual(x.W, z.W);
});

console.log('F. l\'occhio');
// un disco di raggio 10 celle al centro di un quadro di 32
const n = 32, disco = new Uint8Array(n * n);
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) disco[j * n + i] = Math.hypot(i + 0.5 - 16, j + 0.5 - 16) < 10 ? 1 : 0;
prova('un disco si immagina come una palla', () => {
  const S = spessore(disco, n), passo = 2 / n;
  // lo spessore è quello della palla di raggio 10 con il centro nel centro del disco: √(r² − ρ²), ρ la distanza della
  // cella dal centro; entro la diagonale di una cella (√2: a celle il bordo del disco non si sa meglio di così)
  for (const [i, j] of [[16, 16], [21, 16], [16, 24], [9, 9]]) {
    const rho = Math.hypot(i + 0.5 - 16, j + 0.5 - 16), atteso = Math.sqrt(100 - rho * rho);
    assert.ok(Math.abs(S[j * n + i] / passo - atteso) < Math.SQRT2, `(${i}, ${j}): ${S[j * n + i] / passo} invece di ${atteso}`);
  }
  assert.equal(S[0], 0);
  assert.ok(nuvola(S, n).length > 0);
});
prova('i pezzi a cubetti sono il solido dell\'indirizzo', () => {
  const P = quantizzaPezzi([
    { tipo: 'blocco', cx: -0.4, cz: 0.3, w: 0.5, d: 0.3, h: 0.8, k: 1 }, { tipo: 'colonna', cx: 0.5, cz: -0.5, w: 0.3, h: 0.6, k: 1 },
    { tipo: 'palla', cx: 0, cz: -0.2, w: 0.6, h: 1, k: 1 }, { tipo: 'cono', cx: 0.3, cz: 0.5, w: 0.8, h: 0.6, k: 0.2 },
  ], 0.01);
  const m = 32, X = voxelPezzi(P, m, undefined, 0.01), f = A.compila(alberoDaPezzi(P, 0.01));
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) for (let k = 0; k < m; k++) {
    assert.equal(X[(j * m + i) * m + k] >= 0.5, f(-1 + (i + 0.5) * 2 / m, -1 + (k + 0.5) * 2 / m, 1 - (j + 0.5) * 2 / m) <= 0);
  }
});
prova('in 3D la palla batte la lastra; di fronte sono uguali', () => {
  const V = voxel(spessore(disco, n), n, 16);
  const palla = [{ tipo: 'palla', cx: 0, cz: 0, w: 1.25, h: 1.25, k: 1 }], lastra = [{ tipo: 'colonna', cx: 0, cz: 0, w: 1.25, h: 1.25, k: 1 }];
  assert.ok(voto3d(palla, V, 16, n).bit < voto3d(lastra, V, 16, n).bit);
  // di fronte la lastra e il blocco grosso fanno la stessa sagoma: cambia solo il prezzo della profondità (la lastra
  // è spessa più di una cella: più sottile, a cubetti sarebbe coperta solo in parte)
  const piatta = [{ tipo: 'blocco', cx: 0, cz: 0, w: 1.1, d: 0.25, h: 1.1, k: 1 }], grossa = [{ tipo: 'blocco', cx: 0, cz: 0, w: 1.1, d: 1.1, h: 1.1, k: 1 }];
  assert.equal(voto(piatta, disco, n).residuo, voto(grossa, disco, n).residuo);
  assert.equal(voto(piatta, disco, n).indirizzo, voto(grossa, disco, n).indirizzo + A.bitNumero(0.25, 0.01));
});
prova('con il giudice in 3D il moscerino impara', () => {
  const s = M.nasci('prova solido', null, { giudice: 'solido' }), ins = M.prepara(s, dati, ['tazza', 'faro', 'casa', 'sedia']);
  const a = M.bitMedi(s, ins);
  for (let g = 0; g < 30; g++) M.generazione(s, ins);
  const b = M.bitMedi(s, ins);
  console.log(`      bit medi in 3D: ${a.toFixed(0)} → ${b.toFixed(0)}`);
  assert.ok(b < 0.75 * a, `${a} → ${b}`);
});

console.log('G. la lettura e l\'insegnamento');
prova('casa, castello, albero letti in pezzi; l\'istinto li ripete', () => {
  const s = M.nasci('prova lettura', null, { giudice: 'solido' }), ins = M.prepara(s, dati, ['casa', 'castello', 'albero', 'candela']);
  const L = ins.map((w) => M.leggi(s, w));
  const [casa, castello, albero] = L.map((l) => l.pezzi);
  const corpo = casa.find((p) => p.tipo === 'blocco' && !p.tolto), tetto = casa.find((p) => (p.tipo === 'tetto' || p.tipo === 'cono') && !p.tolto);
  assert.ok(corpo && tetto && tetto.cz > corpo.cz, M.di(s, ins[0]).lingua);
  assert.ok(castello.some((p) => p.doppio), 'il castello senza pezzi a specchio');
  assert.ok(albero.some((p) => p.tipo === 'palla'), 'l\'albero senza chioma tonda');
  assert.deepEqual(M.leggi(s, ins[0]).pezzi, casa); // la stessa lettura
  M.insegna(s, ins, L, { giri: 200 });
  const letti = L.reduce((a, l) => a + l.bit, 0) / L.length, istinto = M.bitMedi(s, ins);
  console.log(`      lettura ${letti.toFixed(0)} bit, istinto dopo l'insegnamento ${istinto.toFixed(0)} bit`);
  assert.ok(istinto < 1.05 * letti, `${letti} → ${istinto}`);
});

console.log('H. le parole mai viste');
prova('richiamare batte mescolare; guardare batte il vuoto; lo sguardo si rilegge', () => {
  const s = M.nasci('moscerino', null, { giudice: 'solido' }), ins = M.prepara(s, dati, DIECI);
  M.insegna(s, ins, ins.map((w) => M.leggi(s, w)), { giri: 200 });
  assert.equal(s.ricordi.length, DIECI.length);
  const nuove = M.prepara(s, dati, ['lampione', 'panchina', 'palma', 'letto']), media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const vuoto = media(nuove.map((w) => voto3d([], w.V, M.CUBI, w.n).bit));
  const mescola = media(nuove.map((w) => M.di(s, w).bit)), richiama = media(nuove.map((w) => M.richiama(s, w).bit));
  const sguardi = nuove.map((w) => M.guarda(s, w)), guarda = media(sguardi.map((g) => g.bit));
  console.log(`      mai viste: vuoto ${vuoto.toFixed(0)}, istinto che mescola ${mescola.toFixed(0)}, che richiama ${richiama.toFixed(0)}, sguardo ${guarda.toFixed(0)} bit`);
  assert.ok(richiama < mescola, `${richiama} ≥ ${mescola}`);
  assert.ok(guarda < vuoto, `${guarda} ≥ ${vuoto}`);
  sguardi.forEach((g, i) => {
    assert.ok(g.bit <= g.bitRicordo, `${g.parola}: lo sguardo peggiora il ricordo`);
    assert.equal(M.riguarda(s, nuove[i], g.ricordo, g.pensiero).bit, g.bit);
  });
  // a pezzi: la partenza composta non costa più del ricordo intero, e lo sguardo si rilegge dalla partenza
  nuove.forEach((w) => {
    const g = M.guarda(s, w, { pezzi: true });
    assert.ok(g.bitPartenza <= g.bitRicordo, `${g.parola}: comporre peggiora`);
    assert.equal(M.riguarda(s, w, g.partenza, g.pensiero).bit, g.bit);
  });
  // la divisione delle parole è della sorgente: un terzo da parte, sempre lo stesso
  const d = M.divisione(DIECI);
  assert.equal(d.nuove.length, Math.round(DIECI.length / 3));
  assert.deepEqual(M.divisione([...DIECI].reverse()), d);
});
prova('l\'insegnamento pulito fa ripetere la lettura', () => {
  const s = M.nasci('prova pulita', null, { giudice: 'solido' }), ins = M.prepara(s, dati, ['casa', 'castello', 'albero', 'candela']);
  const L = ins.map((w) => M.leggi(s, w));
  M.insegna(s, ins, L, { giri: 200, pulita: true });
  const letti = L.reduce((a, l) => a + l.bit, 0) / L.length, istinto = M.bitMedi(s, ins);
  console.log(`      lettura ${letti.toFixed(0)} bit, istinto dopo l'insegnamento pulito ${istinto.toFixed(0)} bit`);
  assert.ok(istinto < 1.05 * letti, `${letti} → ${istinto}`);
});

console.log(`\n${ok} prove passate in ${((performance.now() - T0) / 1000).toFixed(1)} s`);

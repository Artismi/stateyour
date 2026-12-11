// test_forme_moscerino.mjs — il moscerino che dice, da una parola, l'indirizzo di una forma (src/forme/moscerino.js,
// src/forme/sagoma.js, FORME.md):
//   A. il giudice: la sagoma dei pezzi disegnata a mano è quella del solido guardato di fronte, cella per cella;
//      la forma giusta costa meno di quella sbagliata e di niente; la forma rovesciata non è a buon mercato;
//   B. l'odore: parole vicine nel lessico accendono cellule di Kenyon in comune più di parole lontane; il codice è rado;
//   C. impara: dieci parole, poche generazioni di scosse; i bit medi calano;
//   D. il collasso: guardando il disegno ogni parola non peggiora, e la media migliora; il pensiero (i rami tenuti)
//      riletto rifà la stessa forma, testo per testo;
//   E. lo stesso nome, lo stesso moscerino; un altro ramo della sorgente, un altro moscerino;
//   F. l'occhio (occhio.js): un disco disegnato si immagina come una palla; i pezzi a cubetti sono il solido
//      dell'indirizzo; in 3D, per un disco, la sfera batte la lastra che di fronte è uguale; il moscerino impara anche
//      con il giudice in 3D.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sagomaPezzi, sagomaAlbero, alberoDaPezzi, quantizzaPezzi, voto, bersaglio } from '../src/forme/sagoma.js';
import * as M from '../src/forme/moscerino.js';
import { voxelPezzi, voto3d } from '../src/forme/sagoma.js';
import { spessore, voxel, nuvola } from '../src/forme/occhio.js';
import * as A from '../src/forme/alfabeto.js';

let ok = 0; const T0 = performance.now();
const prova = (nome, f) => { const t = performance.now(); f(); ok++; console.log(`  ✓ ${nome} (${((performance.now() - t) / 1000).toFixed(1)} s)`); };
const dati = JSON.parse(readFileSync(new URL('../src/forme/dati/parole.json', import.meta.url), 'utf8'));
const DIECI = ['tazza', 'faro', 'fungo', 'candela', 'albero', 'casa', 'sedia', 'tavolo', 'castello', 'chiesa'];

console.log('A. il giudice');
prova('la sagoma dei pezzi è quella del solido', () => {
  const P = quantizzaPezzi([
    { tipo: 'box', cx: -0.4, cz: 0.3, w: 0.5, h: 0.8, k: 1 }, { tipo: 'cyl', cx: 0.5, cz: -0.5, w: 0.3, h: 0.6, k: 1 },
    { tipo: 'sfera', cx: 0, cz: -0.2, w: 0.6, h: 1, k: 1 }, { tipo: 'cono', cx: 0.3, cz: 0.5, w: 0.8, h: 0.6, k: 0.2 },
  ], 0.01);
  const n = 32, S = sagomaPezzi(P, n), V = sagomaAlbero(alberoDaPezzi(P), n, 64);
  for (let i = 0; i < n * n; i++) assert.equal(S[i] >= 0.5, V[i] > 0, `cella ${i}`);
});
prova('la candela: un cilindro sottile batte il vuoto, un cilindro largo e la forma rovesciata', () => {
  const T = bersaglio(dati.parole.candela);
  const giusta = voto([{ tipo: 'cyl', cx: 0, cz: 0, w: 0.3, h: 1.6, k: 1 }], T, 32).bit;
  const vuoto = voto([], T, 32).bit, larga = voto([{ tipo: 'cyl', cx: 0, cz: 0, w: 1.8, h: 1.8, k: 1 }], T, 32).bit;
  // il rovescio: quattro box attorno alla candela, giusti solo dove non c'è
  const rovescio = voto([{ tipo: 'box', cx: -0.65, cz: 0, w: 0.7, h: 2, k: 1 }, { tipo: 'box', cx: 0.65, cz: 0, w: 0.7, h: 2, k: 1 }], T, 32).bit;
  assert.ok(giusta < vuoto && giusta < larga && giusta < rovescio, `${giusta} ${vuoto} ${larga} ${rovescio}`);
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
    { tipo: 'box', cx: -0.4, cz: 0.3, w: 0.5, d: 0.3, h: 0.8, k: 1 }, { tipo: 'cyl', cx: 0.5, cz: -0.5, w: 0.3, h: 0.6, k: 1 },
    { tipo: 'sfera', cx: 0, cz: -0.2, w: 0.6, h: 1, k: 1 }, { tipo: 'cono', cx: 0.3, cz: 0.5, w: 0.8, h: 0.6, k: 0.2 },
  ], 0.01);
  const m = 32, X = voxelPezzi(P, m), f = A.compila(alberoDaPezzi(P));
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) for (let k = 0; k < m; k++) {
    assert.equal(X[(j * m + i) * m + k] >= 0.5, f(-1 + (i + 0.5) * 2 / m, -1 + (k + 0.5) * 2 / m, 1 - (j + 0.5) * 2 / m) <= 0);
  }
});
prova('in 3D la palla batte la lastra; di fronte sono uguali', () => {
  const V = voxel(spessore(disco, n), n, 16);
  const palla = [{ tipo: 'sfera', cx: 0, cz: 0, w: 1.25, h: 1.25, k: 1 }], lastra = [{ tipo: 'cyl', cx: 0, cz: 0, w: 1.25, h: 1.25, k: 1 }];
  assert.ok(voto3d(palla, V, 16, n).bit < voto3d(lastra, V, 16, n).bit);
  const piatta = [{ tipo: 'box', cx: 0, cz: 0, w: 1.1, d: 0.1, h: 1.1, k: 1 }], grossa = [{ tipo: 'box', cx: 0, cz: 0, w: 1.1, d: 1.1, h: 1.1, k: 1 }];
  assert.equal(voto(piatta, disco, n).bit, voto(grossa, disco, n).bit - (A.bitNumero(1.1, 0.01) - A.bitNumero(0.1, 0.01)));
});
prova('con il giudice in 3D il moscerino impara', () => {
  const s = M.nasci('prova solido', null, { giudice: 'solido' }), ins = M.prepara(s, dati, ['tazza', 'faro', 'casa', 'sedia']);
  const a = M.bitMedi(s, ins);
  for (let g = 0; g < 30; g++) M.generazione(s, ins);
  const b = M.bitMedi(s, ins);
  console.log(`      bit medi in 3D: ${a.toFixed(0)} → ${b.toFixed(0)}`);
  assert.ok(b < 0.75 * a, `${a} → ${b}`);
});

console.log(`\n${ok} prove passate in ${((performance.now() - T0) / 1000).toFixed(1)} s`);

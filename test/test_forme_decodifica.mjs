// test_forme_decodifica.mjs — le forme solide come indirizzi (src/forme/, FORME.md):
//   A. la forma scritta: scrivi → leggi dà lo stesso campo, cella per cella (anche con rot, move e un taglio composto);
//      ciò che non fa parte dell'alfabeto è rifiutato;
//   B. il peso: il codice γ, i bit crescono con i numeri e con i nodi, la grana più fine costa di più;
//   C. la griglia da una mesh: STL binario e testuale, la parità dei raggi; il volume di un cilindro fatto a triangoli
//      torna entro l'errore della cella;
//   D. la decodifica ritrova l'indirizzo di forme note, una per famiglia: la flangia forata (piastra, 5 fori in due
//      liste), l'albero a gradini (tornio), la staffa a L (blocchi), un cilindro forato steso lungo x e dato come .stl,
//      un disco forato: i tondi non diventano scalette di box;
//   E. Borges (biblioteca.js): celle a caso non hanno un indirizzo più corto di loro; la decodifica non comprime;
//   F. lo stesso bersaglio dà lo stesso indirizzo.
import assert from 'node:assert/strict';
import * as A from '../src/forme/alfabeto.js';
import { grigliaDa, riempiDaCampo, leggiSTL, scriviSTL, riempiDaTriangoli, riquadroTriangoli, triangoliDaCelle } from '../src/forme/griglia.js';
import { decodificaIndirizzo, decodificaSTL, decodificaGriglia, bitInsieme } from '../src/forme/decodifica3d.js';
import { sorgente } from '../src/camera/eventi.js';

let ok = 0; const T0 = performance.now();
const prova = (nome, f) => { const t = performance.now(); f(); ok++; console.log(`  ✓ ${nome} (${((performance.now() - t) / 1000).toFixed(1)} s)`); };

const FLANGIA = `flangia = box(4, 2, 0.4)
  | cut(cyl(0.5, 1))
  | cut(cyl(0.25, 1), at=[(-1.4, -0.5, 0), (-1.4, 0.5, 0), (1.4, -0.5, 0), (1.4, 0.5, 0)])`;
const ALBERO = 'albero = revolve([(0.6, 0), (0.6, 1), (0.4, 1), (0.4, 2.5), (0.25, 2.5), (0.25, 3.2)])';
const STAFFA = 'staffa = box(3, 1, 0.3, at=(0, 0, 0.15)) | add(box(0.3, 1, 2, at=(-1.35, 0, 1)))';

// lo stesso campo su una griglia: le celle piene coincidono
function stessoCampo(a, b, n = 32) {
  const G = grigliaDa([-3, -3, -3], [3, 3, 3], n);
  const x = riempiDaCampo(G, A.compila(a)), y = riempiDaCampo(G, A.compila(b));
  let d = 0, p = 0; for (let i = 0; i < G.N; i++) { d += x[i] !== y[i]; p += x[i]; }
  return { diversi: d, pieni: p };
}

// un profilo girato e fatto a triangoli, chiuso (per la prova dello .stl)
function tornioATriangoli(profilo, segs) {
  const T = [], anello = (r, z) => Array.from({ length: segs }, (_, i) => [r * Math.cos(2 * Math.PI * i / segs), r * Math.sin(2 * Math.PI * i / segs), z]);
  const P = profilo.map(([r, z]) => anello(r, z));
  for (let k = 0; k + 1 < P.length; k++) for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs, a = P[k][i], b = P[k][j], c = P[k + 1][j], d = P[k + 1][i];
    T.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const tappo = (ring, z, su) => { for (let i = 0; i < segs; i++) { const j = (i + 1) % segs; T.push(0, 0, z, ...(su ? ring[i] : ring[j]), ...(su ? ring[j] : ring[i])); } };
  tappo(P[0], profilo[0][1], false); tappo(P[P.length - 1], profilo[profilo.length - 1][1], true);
  return Float64Array.from(T);
}

console.log('A. la forma scritta');
prova('scrivi → leggi: lo stesso campo', () => {
  const forme = [
    A.leggi(FLANGIA), A.leggi(ALBERO), A.leggi(STAFFA),
    A.sposta(A.ruota(A.togli(A.tornio([[0.8, -1], [0.8, 1]]), A.posa(A.cyl(0.3, 3, 'x'), [0, 0, 0.2])), [0, 90, 0]), [0.1, -0.2, 0.3]),
    A.togli(A.posa(A.sfera(1.2), [0, 0, 0]), A.sposta(A.tornio([[0.5, -2], [0.2, 2]]), [0.3, 0, 0])),
  ];
  for (const f of forme) {
    const t = A.scrivi(f, { q: 1e-3 }), g = A.leggi(t), { diversi, pieni } = stessoCampo(f, g);
    assert.ok(pieni > 0, 'la forma non è vuota');
    assert.equal(diversi, 0, `il testo non rifà la forma:\n${t}`);
    assert.equal(A.scrivi(g, { q: 1e-3 }), t, 'la forma scritta è unica');
  }
});
prova('ciò che non è dell\'alfabeto è rifiutato', () => {
  assert.throws(() => A.leggi('a = torus(1, 0.2)'), /alfabeto/);
  assert.throws(() => A.leggi('a = box(1, 1, 1) | bevel(vertical, 0.1)'), /alfabeto/);
  assert.throws(() => A.leggi('_a = box(1, 1, 1)'), /nessuna forma/);
  assert.throws(() => A.leggi('a = cut(box(1, 1, 1))'), /catena/);
});

console.log('B. il peso');
prova('γ di Elias e bit dei numeri', () => {
  assert.deepEqual([1, 2, 3, 4, 7, 8].map(A.gamma), [1, 3, 3, 5, 5, 7]);
  assert.equal(A.bitNumero(0, 0.1), 1);
  assert.ok(A.bitNumero(10, 0.1) > A.bitNumero(1, 0.1));
  const f = A.leggi(FLANGIA);
  assert.ok(A.peso(f, 0.001) > A.peso(f, 0.01), 'la grana fine costa di più');
  assert.ok(A.peso(A.unisci(f, A.sfera(1)), 0.01) > A.peso(f, 0.01), 'un nodo in più costa');
  // i bit per indicare k celle tra N: simmetrici a parte il γ del conto, massimi a metà
  assert.ok(bitInsieme(500, 1000) > bitInsieme(100, 1000));
  assert.ok(Math.abs(bitInsieme(0, 1000) - 1) < 1e-9);
});

console.log('C. la griglia da una mesh');
prova('STL binario e testuale, la parità dei raggi', () => {
  const r = 0.75, hgt = 2, segs = 96, tri = tornioATriangoli([[r, -1], [r, 1]], segs);
  const bin = leggiSTL(scriviSTL(tri));
  assert.equal(bin.length, tri.length);
  const testo = 'solid p\n' + Array.from({ length: tri.length / 9 }, (_, t) => `facet normal 0 0 0\nouter loop\n${[0, 1, 2].map((v) => `vertex ${tri[9 * t + 3 * v]} ${tri[9 * t + 3 * v + 1]} ${tri[9 * t + 3 * v + 2]}`).join('\n')}\nendloop\nendfacet`).join('\n') + '\nendsolid p\n';
  const asc = leggiSTL(new TextEncoder().encode(testo));
  assert.equal(asc.length, tri.length);
  const { min, max } = riquadroTriangoli(bin), G = grigliaDa(min, max, 48), occ = riempiDaTriangoli(G, bin);
  let pieni = 0; for (const x of occ) pieni += x;
  const vol = pieni * G.h ** 3, vero = 0.5 * segs * r * r * Math.sin(2 * Math.PI / segs) * hgt;
  // l'errore di una griglia sta nelle celle tagliate dal bordo: al più metà dell'area per una cella
  const area = 2 * Math.PI * r * hgt + 2 * Math.PI * r * r;
  assert.ok(Math.abs(vol - vero) < 0.5 * area * G.h, `volume ${vol} contro ${vero}`);
  // una mesh fatta di cubi si rilegge cella per cella sulla stessa griglia
  const G2 = grigliaDa([-1, -1, -1], [1, 1, 1], 16), o2 = riempiDaCampo(G2, A.compila(A.leggi(FLANGIA)));
  const o3 = riempiDaTriangoli(G2, triangoliDaCelle(G2, o2));
  assert.deepEqual(o3, o2);
});

console.log('D. la decodifica: una forma per famiglia');
const casi = [];
prova('flangia forata → piastra con i fori in due liste', () => {
  const r = decodificaIndirizzo(FLANGIA); casi.push(['flangia', r]);
  assert.equal(r.famiglia, 'piastra'); assert.equal(r.asse, 'z');
  assert.ok(r.iou >= 0.98, `iou ${r.iou}`);
  const lista = (r.testo.match(/at=\[([^\]]*)\]/) || [, ''])[1];
  const tagli = (r.testo.match(/cut\(cyl/g) || []).length, fori = (lista.match(/\(/g) || []).length;
  assert.equal(tagli, 2, r.testo); assert.equal(fori, 4, r.testo);
  assert.ok(r.bit.rapporto < 0.1, `rapporto ${r.bit.rapporto}`);
});
prova('albero a gradini → tornio', () => {
  const r = decodificaIndirizzo(ALBERO); casi.push(['albero', r]);
  assert.equal(r.famiglia, 'tornio'); assert.ok(r.iou >= 0.98, `iou ${r.iou}`);
  assert.ok(r.albero.t === 'revolve' && r.albero.p.length <= 8, r.testo);
  assert.ok(r.bit.rapporto < 0.1, `rapporto ${r.bit.rapporto}`);
});
prova('staffa a L → due blocchi', () => {
  const r = decodificaIndirizzo(STAFFA); casi.push(['staffa', r]);
  assert.equal(r.famiglia, 'blocchi'); assert.ok(r.iou >= 0.99, `iou ${r.iou}`);
  assert.equal((r.testo.match(/box\(/g) || []).length, 2, r.testo);
  assert.ok(r.bit.rapporto < 0.1, `rapporto ${r.bit.rapporto}`);
});
prova('cilindro forato lungo x, da .stl → l\'asse x', () => {
  // un tubo (profilo esterno e interno) steso lungo x: la mesh si gira scambiando le coordinate
  const fuori = tornioATriangoli([[0.6, -1.5], [0.6, 1.5]], 64), dentro = tornioATriangoli([[0.25, -1.5], [0.25, 1.5]], 64);
  const giraX = (T) => { const U = new Float64Array(T.length); for (let i = 0; i < T.length; i += 3) { U[i] = T[i + 2]; U[i + 1] = T[i]; U[i + 2] = T[i + 1]; } return U; };
  // il foro con le facce al contrario: la parità lo svuota
  const inverti = (T) => { const U = T.slice(); for (let t = 0; t < U.length; t += 9) for (let c = 0; c < 3; c++) { const x = U[t + 3 + c]; U[t + 3 + c] = U[t + 6 + c]; U[t + 6 + c] = x; } return U; };
  const tri = new Float64Array([...giraX(fuori), ...inverti(giraX(dentro))]);
  const r = decodificaSTL(leggiSTL(scriviSTL(tri))); casi.push(['tubo .stl', r]);
  assert.equal(r.asse, 'x'); assert.ok(r.iou >= 0.95, `iou ${r.iou}`);
  assert.notEqual(r.famiglia, 'blocchi', `un tondo letto come scaletta di box:\n${r.testo}`);
  assert.ok(/cut\(/.test(r.testo), `il foro manca:\n${r.testo}`);
  assert.ok(r.bit.rapporto < 0.15, `rapporto ${r.bit.rapporto}`);
});

prova('i cerchi: un disco forato torna cyl con i fori in una lista, non una scaletta di box', () => {
  // giudicato alla grana della lettura, una scaletta di box rifà esatto un cerchio letto a celle (FORME.md, «i cerchi»)
  const r = decodificaIndirizzo('disco = cyl(1, 0.3) | cut(cyl(0.15, 1), at=[(0.6, 0, 0), (-0.6, 0, 0), (0, 0.6, 0), (0, -0.6, 0)])'); casi.push(['disco forato', r]);
  assert.ok(/^forma = cyl\(/.test(r.testo), r.testo);
  assert.equal((r.testo.match(/cut\(cyl/g) || []).length, 1, r.testo);
  assert.ok(r.iou >= 0.99, `iou ${r.iou}`);
});

console.log('E. Borges: il caso non si comprime');
prova('celle a caso: l\'indirizzo non è più corto della forma', () => {
  const G = grigliaDa([-1, -1, -1], [1, 1, 1], 20), c = sorgente('prova/forme').serie('celle'), occ = new Uint8Array(G.N);
  // dentro il cubo, piena con probabilità ½; fuori vuota
  for (let i = 0; i < G.N; i++) occ[i] = Math.max(Math.abs(G.X[i]), Math.abs(G.Y[i]), Math.abs(G.Z[i])) < 0.9 && c(i) < 0.5 ? 1 : 0;
  const r = decodificaGriglia(G, occ, { regolati: 1 });
  assert.ok(r.bit.rapporto > 0.98, `rapporto ${r.bit.rapporto}: il caso si è compresso?`);
  casi.push(['caso', r]);
});

console.log('F. lo stesso bersaglio, lo stesso indirizzo');
prova('determinismo', () => {
  assert.equal(decodificaIndirizzo(STAFFA).testo, casi.find(([n]) => n === 'staffa')[1].testo);
});

console.log('\n  forma         famiglia/asse   IoU    bit (indirizzo+scarto)   nuda    rapporto');
for (const [n, r] of casi) console.log(`  ${n.padEnd(13)} ${`${r.famiglia}/${r.asse}`.padEnd(14)} ${r.iou.toFixed(3)}  ${String(Math.round(r.bit.totale)).padStart(6)} (${Math.round(r.bit.indirizzo)}+${Math.round(r.bit.residuo)})`.padEnd(64) + `${String(Math.round(r.bit.nudo)).padStart(7)}   ${r.bit.rapporto.toFixed(3)}`);
console.log(`\n${ok} prove passate in ${((performance.now() - T0) / 1000).toFixed(1)} s`);

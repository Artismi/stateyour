// test_bagno_pieno.mjs — il mezzo pieno a celle (molecole_pdb/bagno_pieno.js) nei quattro luoghi della prova del bagno
// (prove/bagno_molecolare/contesti.mjs): due celle vicine non si sovrappongono (nessuna coppia di atomi di corpi diversi
// sotto 0,6 della somma dei raggi, dentro le celle e attraverso le facce); la stessa cella è sempre uguale, chiunque la
// chieda e in qualunque ordine; il numero di molecole è quello atteso (entro il 5 % su un blocco di celle; le tolte ai bordi
// sotto il 3 %); il reticolo dei solidi è continuo (le celle una accanto all'altra danno gli stessi atomi della scatola
// intera); la media del colore degli atomi (luce lineare, pesata con la sezione) è quella della finestra di sopra, ΔE < 2.
import assert from 'node:assert/strict';
import { contesti } from '../prove/bagno_molecolare/contesti.mjs';
import { preparaMezzo, cella, atomiReticolo, distanzaPoro, tavolozzaOttica, deltaE } from '../src/molecole_pdb/bagno_pieno.js';

function minimo(celle) { // la coppia più stretta tra atomi di corpi diversi, in unità di (rᵢ + rⱼ)
  const A = []; celle.forEach((c, q) => { for (let a = 0; a < c.n; a++) A.push([c.pos[3 * a], c.pos[3 * a + 1], c.pos[3 * a + 2], c.raggio[a], c.corpo[a] >= 0 ? `${q}/${c.corpo[a]}` : 'solido']); });
  const g = new Map(), h = 3.5, k = (p) => `${Math.floor(p[0] / h)},${Math.floor(p[1] / h)},${Math.floor(p[2] / h)}`; for (const p of A) { const q = k(p); if (!g.has(q)) g.set(q, []); g.get(q).push(p); }
  let m = Infinity; for (const p of A) { const [i, j, l] = k(p).split(',').map(Number); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const q of g.get(`${i + a},${j + b},${l + c}`) || []) {
    if (q === p || (p[4] === q[4] && p[4] !== 'solido') || (p[4] === 'solido' && q[4] === 'solido')) continue; m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / (p[3] + q[3])); } }
  return m;
}
for (const l of contesti()) {
  const M = await preparaMezzo(l), t0 = performance.now(), blocco = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) blocco.push(cella(M, i, j, k));
  const ms = (performance.now() - t0) / 8, m = minimo(blocco);
  assert.ok(m >= 0.6, `${l.nome}: atomi sovrapposti tra celle (${m.toFixed(3)})`);
  // la stessa cella, in un mezzo nuovo, chiesta per ultima dopo le vicine in ordine inverso
  const M2 = await preparaMezzo(l); for (let i = 2; i >= -1; i--) cella(M2, i, 1, 1); const a = cella(M, 1, 1, 1), b = cella(M2, 1, 1, 1);
  assert.deepEqual(Array.from(b.pos), Array.from(a.pos), `${l.nome}: la cella cambia`); assert.deepEqual(b.el, a.el);
  const mol = blocco.reduce((s, c) => s + c.molecole, 0), att = blocco.reduce((s, c) => s + c.attese, 0), tolte = blocco.reduce((s, c) => s + c.tolte, 0);
  if (att >= 50) assert.ok(Math.abs(mol / att - 1) < 0.05, `${l.nome}: ${mol} molecole contro ${att.toFixed(1)} attese`);
  assert.ok(tolte <= 0.03 * Math.max(1, mol + tolte), `${l.nome}: tolte ai bordi ${tolte}`);
  // il reticolo continuo: due celle accanto = la scatola delle due
  if (M.solido >= 0 && M.fasi[M.solido].reticolo) { const L = M.L, uno = atomiReticolo(M, [0, 0, 0], [2 * L, L, L]), due = [atomiReticolo(M, [0, 0, 0], [L, L, L]), atomiReticolo(M, [L, 0, 0], [2 * L, L, L])];
    const chiavi = (o) => o.el.map((e, q) => `${e}${o.x[q].toFixed(4)},${o.y[q].toFixed(4)},${o.z[q].toFixed(4)}`).sort();
    assert.deepEqual(chiavi({ el: [...due[0].el, ...due[1].el], x: [...due[0].x, ...due[1].x], y: [...due[0].y, ...due[1].y], z: [...due[0].z, ...due[1].z] }), chiavi(uno), `${l.nome}: il reticolo ha una cucitura`); }
  // sulla parete di un poro (la roccia): il blocco di celle dove il solido incontra l'acqua dei pori
  if (M.rp > 0) { let i0 = null; for (let i = 0; i < 400 && i0 === null; i++) if (Math.abs(distanzaPoro(M, (i + 0.5) * M.L, 0.5 * M.L, 0.5 * M.L) - M.rp) < M.L) i0 = i;
    const pb = [cella(M, i0, 0, 0), cella(M, i0 + 1, 0, 0), cella(M, i0, 1, 0), cella(M, i0 + 1, 1, 0)], mp = minimo(pb), mm = pb.reduce((s, c) => s + c.molecole, 0);
    assert.ok(mm > 0 && pb.some((c) => c.corpo.some((x) => x < 0)) && mp >= 0.6, `${l.nome}: la parete del poro (${mm} molecole, minimo ${mp})`); console.log(`  parete del poro: ${mm} molecole d'acqua sul minerale, minimo ${mp.toFixed(3)}`); }
  const T = tavolozzaOttica(M, l.coloreSopra), dE = deltaE(T.media, l.coloreSopra); assert.ok(dE < 2, `${l.nome}: ΔE ${dE}`);
  console.log(`${l.nome}: cella ${M.L.toFixed(1)} Å, ${blocco.reduce((s, c) => s + c.n, 0)} atomi in 8 celle (${ms.toFixed(0)} ms per cella), minimo ${m === Infinity ? '—' : m.toFixed(3)}, molecole ${mol}/${att.toFixed(1)}, tolte ${tolte}, la stessa cella uguale, ΔE colore ${dE.toFixed(2)}`);
}
console.log('test_bagno_pieno: tutto bene');

// test_bagno_resa.mjs — la resa da vicino del bagno molecolare (vista_pieno.js), nelle sue parti senza browser:
// · la densità elettronica per elemento (densita_resa.js, dalla densità di quanti.js): contiene Z − q elettroni, e il raggio
//   a 0,001 u.a. mette in fila gli ioni come i loro raggi (Na⁺ < O < Cl⁻);
// · la somma di Fourier dell'ematite: il campo filtrato del tutto (σ grande) è la media, 1 per ogni elemento (da lontano il
//   colore medio, la stessa formula); senza filtro ha contrasto (gli atomi); i pesi sono quelli della sezione;
// · la tavolozza: la media di OGNI fase è il colore di sopra (ΔE < 2), così la media del solido-campo è quella delle sfere;
// · l'elettroneutralità: nel mare le celle si riempiono a unità neutre (unitaNeutre), ogni cella ha carica netta zero, e i
//   conteggi degli ioni seguono la composizione del mare (Na⁺ più di Cl⁻: lo dicono i solfati e i bicarbonati).
import assert from 'node:assert/strict';
import { contesti } from '../prove/bagno_molecolare/contesti.mjs';
import { preparaMezzo, cellaIniziale, tavolozzaOttica, datiFourier, deltaE, unitaNeutre } from '../src/molecole_pdb/bagno_pieno.js';
import { densitaElemento, campoCristallo } from '../src/molecole_pdb/densita_resa.js';

// 1. la densità
for (const [Z, q] of [[1, 0], [8, 0], [11, 1], [17, -1], [26, 0], [26, 3]]) { const d = densitaElemento(Z, q); assert.ok(Math.abs(d.N - (Z - q)) < 0.02 * (Z - q), `Z ${Z} q ${q}: ${d.N} elettroni`); }
const rNa = densitaElemento(11, 1).rIso, rO = densitaElemento(8, 0).rIso, rCl = densitaElemento(17, -1).rIso;
assert.ok(rNa < rO && rO < rCl, `raggi a 0,001 u.a.: Na⁺ ${rNa}, O ${rO}, Cl⁻ ${rCl}`);
console.log(`densità: elettroni giusti; raggi a 0,001 u.a. Na⁺ ${rNa.toFixed(2)}, O ${rO.toFixed(2)}, Cl⁻ ${rCl.toFixed(2)} Å`);

// 2–4. i luoghi
const L = contesti();
for (const l of L) {
  const M = await preparaMezzo(l), T = tavolozzaOttica(M, l.coloreSopra);
  T.medie.forEach((m, f) => { if (m) assert.ok(deltaE(m, l.coloreSopra) < 2, `${l.nome}: la fase ${M.fasi[f].nome} ha media ΔE ${deltaE(m, l.coloreSopra)}`); });
  const F = datiFourier(M, T);
  if (F) { // la somma di Fourier del solido
    const Wt = F.W.reduce((s, w) => s + w, 0); assert.ok(Math.abs(Wt - 1) < 1e-9 && F.n > 50, `${l.nome}: pesi ${F.W}, ${F.n} termini`);
    const x = [1.3, 2.1, 0.7], lontano = campoCristallo(F, x, { sigma: 20, ell: 1e6 }), vicino = [];
    lontano.P.forEach((p, q) => { if (F.W[q] > 0) assert.ok(Math.abs(p - 1) < 1e-6, `${l.nome}: il campo filtrato di ${F.elementi[q]} è ${p}`); });
    for (let i = 0; i < 200; i++) vicino.push(campoCristallo(F, [i * 0.137, i * 0.071, i * 0.029], {}).D);
    const mv = vicino.reduce((s, v) => s + v, 0) / vicino.length, sv = Math.sqrt(vicino.reduce((s, v) => s + (v - mv) ** 2, 0) / vicino.length);
    assert.ok(sv > 0.5, `${l.nome}: il campo senza filtro non ha contrasto (${sv})`);
    console.log(`${l.nome}: ${F.elementi.join('/')} ${F.n} termini (d_min ${F.dMin.toFixed(2)} Å), da lontano la media, da vicino contrasto ${sv.toFixed(2)}`);
  }
  // l'elettroneutralità delle celle e i conteggi
  const fasiIoniche = M.fasi.map((f, i) => (f.specie && unitaNeutre(f.specie) ? i : -1)).filter((i) => i >= 0);
  if (!fasiIoniche.length) continue;
  const conti = {}; let maxQ = 0, celle = 0;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (let k = 0; k < 6; k++) { const C = cellaIniziale(M, i, j, k); let Q = 0;
    for (const m of C.mol) { const z = (m.sp.cariche || []).reduce((a, b) => a + b, 0); Q += z; if (z) conti[m.sp.nome] = (conti[m.sp.nome] || 0) + 1; }
    maxQ = Math.max(maxQ, Math.abs(Q)); celle++; }
  assert.equal(maxQ, 0, `${l.nome}: una cella ha carica ${maxQ}`);
  const att = {}; // (i conteggi attesi dove il fluido è uno solo: nella roccia l'acqua dei pori divide il volume con l'aria)
  if (M.fasi.filter((f) => f.specie).length === 1) { const Fm = M.fasi[fasiIoniche[0]]; let Vtot = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (let k = 0; k < 6; k++) Vtot += cellaIniziale(M, i, j, k).attese;
  const ntot = Fm.specie.reduce((s, x) => s + x.y, 0); for (const s of Fm.specie) if ((s.sp.cariche || []).some((c) => c)) att[s.sp.nome] = (Vtot * s.y) / ntot; }
  for (const [nome, a] of Object.entries(att)) if (a > 30) assert.ok(Math.abs((conti[nome] || 0) - a) < 4 * Math.sqrt(a), `${l.nome}: ${nome} ${conti[nome]} contro ${a.toFixed(1)} attesi`);
  console.log(`${l.nome}: ${celle} celle tutte neutre; ioni ${Object.entries(conti).map(([n, c]) => `${n} ${c}${n in att ? ` (attesi ${att[n].toFixed(0)})` : ''}`).join(', ')}`);
}
console.log('test_bagno_resa: tutto bene');

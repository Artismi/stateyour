// test_bagno.mjs — il bagno molecolare (molecole_pdb/bagno.js) in quattro luoghi dell'universo: mare, aria, roccia con il
// suo minerale e i pori, l'aria di un altro pianeta. Composizione e densità entro il 5 % (per le specie con almeno 20
// molecole attese; per le rare il conteggio sta entro una molecola dall'atteso), le celle dei minerali con la formula e la
// densità vere, nessun atomo sovrapposto, la stessa scena per lo stesso indirizzo, la continuità del colore con la finestra
// di sopra e il moto termico alla temperatura del luogo.
import assert from 'node:assert/strict';
import { contesti } from '../prove/bagno_molecolare/contesti.mjs';
import { bagno, verifica, coloriContinui, cellaPiena, matriceCella } from '../src/molecole_pdb/bagno.js';
import { avviaMoto, agita, minimoRelativo, KB, UMA } from '../src/molecole_pdb/bagno_moto.js';
import { CELLE } from '../src/molecole_pdb/minerali_celle.js';

// 1. tutte le celle con le posizioni: formula × Z e densità della scheda entro il 5 %
for (const [nome, t] of Object.entries(CELLE)) { if (!t.atomi) continue; const { atomi } = cellaPiena(t), c = {}; for (const a of atomi) c[a.e] = (c[a.e] || 0) + 1; if (t.protoni) c.H = 2 * c.O;
  for (const [e, k] of Object.entries(t.formula)) assert.equal(c[e], k * t.Z, `${nome}: ${e} ${c[e]} invece di ${k * t.Z}`);
  const M = Object.entries(c).reduce((a, [e, k]) => a + k * { H: 1.008, C: 12.011, O: 15.999, Na: 22.99, Mg: 24.305, Si: 28.086, S: 32.06, Cl: 35.45, Ca: 40.078, Fe: 55.845 }[e], 0), rho = M / (6.02214076e23 * matriceCella(t.cella).V * 1e-24);
  assert.ok(Math.abs(rho / t.densita - 1) < 0.05, `${nome}: densità ${rho.toFixed(3)} contro ${t.densita}`); }
console.log('celle: formula e densità giuste per', Object.values(CELLE).filter((t) => t.atomi).length, 'minerali');

// 2. i quattro luoghi
const L = contesti();
for (const l of L) {
  const S = await bagno(l), v = verifica(S, l);
  for (const f of v.fasi) {
    if (f.tipo === 'cella') { assert.ok(f.formulaGiusta && Math.abs(f.errDensita) < 0.05, `${l.nome}/${f.fase}: cella`); continue; }
    if (f.attese >= 20) assert.ok(Math.abs(f.errDensita) < 0.05, `${l.nome}/${f.fase}: densità ${f.errDensita}`); else assert.ok(Math.abs(f.molecole - f.attese) <= 1);
    for (const s of f.specie) if (s.attese >= 20) assert.ok(Math.abs(s.err) < 0.05, `${l.nome}/${s.specie}: ${s.err}`); else assert.ok(Math.abs(s.scarto) <= 1, `${l.nome}/${s.specie}: ${s.scarto}`);
  }
  // la densità in massa del liquido contro quella del modello
  S.fasi.forEach((f, i) => { if (f.stato !== 'liquido' || !(f.molecoleAttese >= 20)) return; let m = 0; for (const k of S.corpi) if (k.fase === i) m += k.m;
    const rho = (m * UMA) / (f.volume * 1e-30), mod = l.fasi.find((x) => x.nome === f.nome).densita; assert.ok(Math.abs(rho / mod - 1) < 0.05, `${l.nome}: ${rho} kg/m³ contro ${mod}`); });
  assert.ok(!(v.minimo < 0.6), `${l.nome}: atomi sovrapposti (minimo ${v.minimo} della somma dei raggi)`);
  // la continuità: con gli atomi sotto il pixel tutto ha il colore della finestra di sopra
  const col = coloriContinui(S, { pixelA: 1000, coloreSopra: l.coloreSopra, coloreAtomo: () => [255, 0, 0] });
  for (let a = 0; a < S.nCorpi + S.nFissi; a++) for (let e = 0; e < 3; e++) assert.equal(col.colori[4 * a + e], l.coloreSopra[e]);
  const vicino = coloriContinui(S, { pixelA: 0.1, coloreSopra: l.coloreSopra, coloreAtomo: () => [255, 0, 0] }); assert.equal(vicino.colori[0], 255);
  console.log(`${l.nome}: ${l.dove}, ${S.nCorpi + S.nFissi} atomi, minimo ${v.minimo === Infinity ? '—' : v.minimo.toFixed(3)} · ${v.fasi.map((f) => `${f.fase} ${(100 * f.errDensita).toFixed(2)} %`).join(', ')}`);
  // la stessa scena per lo stesso indirizzo (tranne il mare, il più lungo: basta una volta)
  if (l.nome !== 'mare') { const S2 = await bagno(l); assert.deepEqual(Array.from(S2.X), Array.from(S.X), `${l.nome}: la scena cambia`); }
  // il moto termico: dopo 40 passi da 2 fs l'energia cinetica di traslazione dei gas è quella di T (entro il 25 %: poche molecole), e nessuno si sovrappone
  if (l.fasi.every((f) => f.stato === 'gas')) { avviaMoto(S, { indirizzo: l.indirizzo, T: l.T }); for (let p = 0; p < 40; p++) agita(S, 2);
    let ec = 0; for (const k of S.corpi) ec += 0.5 * k.m * UMA * ((k.v[0] ** 2 + k.v[1] ** 2 + k.v[2] ** 2) * 1e10); const Tm = ec / (1.5 * KB * S.corpi.length);
    assert.ok(Math.abs(Tm / l.T - 1) < 0.25, `${l.nome}: T del moto ${Tm}`); assert.ok(!(minimoRelativo(S).minimo < 0.6)); console.log(`  moto: T cinetica ${Tm.toFixed(0)} K (luogo ${l.T.toFixed(0)} K)`); }
}
console.log('test_bagno: tutto bene');

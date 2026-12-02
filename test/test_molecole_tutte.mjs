// test_molecole_tutte.mjs — tutte le molecole possibili: dal grafo al 3D (lunghezze di legame entro il 5%), una specie della
// rete dell'universo che si apre, le catene da sequenza, un reticolo da un CIF con la cella.
// (L'apertura dalla memoria senza rete si prova nella pagina, con IndexedDB: prove/molecole_tutte/foto.mjs)
import assert from 'node:assert/strict';
import { costruisci } from '../src/molecole_pdb/costruttore.js';
import { carica, interpreta } from '../src/molecole_pdb/fonti.js';
import { specieQui } from '../src/molecole_pdb/universo.js';
import { reticolo } from '../src/molecole_pdb/cristallo.js';

// le lunghezze di riferimento (Allen et al. 1987, J. Chem. Soc. Perkin Trans. 2, S1), per ibridazione
function atteso(m, b) {
  const i = m.legami[2 * b], j = m.legami[2 * b + 1], [e1, e2] = [m.elementi[i], m.elementi[j]].sort(), o = m.ordini[b], ar = m.aromatici[b];
  const sp2 = (k) => { for (let c = 0; c < m.ordini.length; c++) if ((m.legami[2 * c] === k || m.legami[2 * c + 1] === k) && (m.ordini[c] > 1 || m.aromatici[c])) return true; return false; };
  const C = m.elementi[i] === 'C' ? i : j;
  const k = `${e1}${e2}`;
  if (k === 'CH') return 1.09; if (k === 'HO') return 0.97; if (k === 'HN') return 1.01; if (k === 'HH') return 0.74;
  if (k === 'CC') return ar ? 1.39 : o === 2 ? 1.34 : o === 3 ? 1.20 : (sp2(i) ? 1 : 0) + (sp2(j) ? 1 : 0) === 0 ? 1.53 : (sp2(i) && sp2(j) ? 1.46 : 1.50);
  if (k === 'CN') return ar ? 1.35 : o === 2 ? 1.29 : o === 3 ? 1.15 : sp2(C) ? 1.37 : 1.47;
  if (k === 'CO') return o === 2 ? 1.21 : sp2(C) ? 1.33 : 1.43;
  if (k === 'OP') return o === 2 ? 1.49 : 1.60;
  return null;
}
const MOLECOLE = { acqua: 'O', glicina: 'NCC(=O)O', benzene: 'c1ccccc1', ATP: 'Nc1ncnc2c1ncn2[C@@H]1O[C@H](COP(=O)(O)OP(=O)(O)OP(=O)(O)O)[C@@H](O)[C@H]1O',
  colesterolo: 'C[C@H](CCCC(C)C)[C@H]1CC[C@@H]2[C@@]1(CC[C@H]3[C@H]2CC=C4[C@@]3(CC[C@@H](C4)O)C)C' };
const ATOMI = { acqua: 3, glicina: 10, benzene: 12, ATP: 47, colesterolo: 74 }; // (idrogeni compresi; ATP neutro, C10H16N5O13P3)
for (const [nome, smi] of Object.entries(MOLECOLE)) {
  const t0 = performance.now(), m = await costruisci(smi); let peggio = 0, quale = '';
  for (let b = 0; b < m.ordini.length; b++) { const r0 = atteso(m, b); if (r0 == null) continue; const i = m.legami[2 * b], j = m.legami[2 * b + 1], d = Math.hypot(m.x[i] - m.x[j], m.y[i] - m.y[j], m.z[i] - m.z[j]), s = Math.abs(d / r0 - 1);
    if (s > peggio) { peggio = s; quale = `${m.elementi[i]}–${m.elementi[j]} ${d.toFixed(3)} Å (atteso ${r0})`; } }
  console.log(`${nome}: ${m.n} atomi, ${m.ordini.length} legami, scarto massimo ${(100 * peggio).toFixed(1)}% (${quale}), ${m.metodo}, ${(performance.now() - t0).toFixed(0)} ms`);
  assert.equal(m.n, ATOMI[nome], `${nome}: atomi`); assert.ok(peggio < 0.05, `${nome}: ${quale}`);
}
// lo stesso grafo scritto in due modi → la stessa chiave
assert.equal((await costruisci('OC(=O)CN')).chiave, (await costruisci('NCC(=O)O')).chiave, 'chiave canonica');

// una specie della rete chimica dell'universo si apre
const q = specieQui(), x = q.specie.find((s) => /C.*N|N.*C/.test(s.chiave) && s.chiave.length > 6) || q.specie[0];
const u = await carica(`universo:${x.chiave}`);
console.log(`universo: ${q.tutte} specie (${q.dove.slice(0, 50)}…); aperta ${x.chiave} (${x.formula}): ${u.s.n} atomi — ${u.fonte}`);
assert.ok(q.tutte > 20 && u.s.n > 3 && u.tipo === 'universo');

// che cosa si riconosce
for (const [t, tipo] of [['1HHO', 'pdb'], ['ccd:ATP', 'ccd'], ['cod:9008564', 'cod'], ['P69905', 'alphafold'], ['caffeine', 'nome'], ['CCO', 'smiles'], ['cid:2244', 'cid'], ['dna:ACGT', 'dna'], ['seq:MKT', 'proteina'], ['esm:MKT', 'esm']]) assert.equal(interpreta(t).tipo, tipo, t);

// le catene da sequenza
const p = await carica('estesa:MKTAYIAKQRWHF'), d = await carica('dna:CGCGAATTCGCG');
console.log(`proteina: ${p.s.n} atomi; DNA: ${d.s.n} atomi, catene ${[...new Set(d.s.catene)].join('')}`);
assert.ok(p.s.n > 100 && d.s.n === 486);

// un cristallo dalla cella: il salgemma (Fm-3m, a = 5,64 Å) da Na e Cl dell'unità asimmetrica e le 192 operazioni
const ops = []; for (const t of [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]]) for (const p3 of [[0, 1, 2], [1, 2, 0], [2, 0, 1], [1, 0, 2], [0, 2, 1], [2, 1, 0]]) for (let sg = 0; sg < 8; sg++) {
  ops.push(`'${p3.map((k, c) => `${sg >> c & 1 ? '-' : '+'}${'xyz'[k]}+${t[c]}`).join(',')}'`); }
const cif = `data_NaCl\n_chemical_name_mineral Halite\n_cell_length_a 5.6402\n_cell_length_b 5.6402\n_cell_length_c 5.6402\n_cell_angle_alpha 90\n_cell_angle_beta 90\n_cell_angle_gamma 90\nloop_\n_symmetry_equiv_pos_as_xyz\n${ops.join('\n')}\nloop_\n_atom_site_label\n_atom_site_type_symbol\n_atom_site_fract_x\n_atom_site_fract_y\n_atom_site_fract_z\nNa1 Na 0 0 0\nCl1 Cl 0.5 0.5 0.5\n`;
const r = reticolo(cif, { celle: 2 }); let dmin = Infinity; for (let i = 1; i < r.n; i++) dmin = Math.min(dmin, Math.hypot(r.x[i] - r.x[0], r.y[i] - r.y[0], r.z[i] - r.z[0]));
console.log(`salgemma: ${r.cella.nellaCella} atomi per cella, ${r.n} nel pezzo 2×2×2, Na–Cl ${dmin.toFixed(3)} Å`);
assert.equal(r.cella.nellaCella, 8); assert.ok(Math.abs(dmin - 2.8201) < 1e-3);
console.log('ok: tutte le molecole');

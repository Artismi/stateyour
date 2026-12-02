// cristallo.js — I CRISTALLI DELLA CRYSTALLOGRAPHY OPEN DATABASE (COD, www.crystallography.net; dati di pubblico dominio, CC0):
// un CIF con la cella e le posizioni frazionarie diventa un pezzo di reticolo da guardare.
//
// Si leggono: la cella (_cell_length_a/b/c, _cell_angle_alpha/beta/gamma), le operazioni di simmetria del gruppo spaziale
// (_space_group_symop_operation_xyz o _symmetry_equiv_pos_as_xyz), gli atomi dell'unità asimmetrica (_atom_site_fract_x/y/z,
// con il simbolo da _atom_site_type_symbol o dall'etichetta). Le operazioni riempiono la cella (le copie che cadono sullo stesso
// punto, entro 0,01 di frazione, si tengono una volta), poi la cella si ripete «celle» volte per lato.
// Uso: reticolo(testoCIF, { celle: 2 }) → struttura (come pdb.js, con .cella)
import { parole, legami as legamiDa } from './pdb.js';

// le categorie del CIF 1 (i nomi senza «.»): { nome: [valori] } per le coppie e per i loop
function leggiCIF1(testo) {
  const p = parole(testo), dati = {}; let i = 0;
  while (i < p.length) {
    const w = p[i];
    if (w === 'loop_') { i++; const col = []; while (i < p.length && p[i][0] === '_') col.push(p[i++].toLowerCase()); for (const c of col) dati[c] = [];
      while (i < p.length && p[i][0] !== '_' && p[i] !== 'loop_' && !p[i].startsWith('data_')) { for (let k = 0; k < col.length; k++) dati[col[k]].push(p[i + k]); i += col.length; } }
    else if (w[0] === '_') { dati[w.toLowerCase()] = [p[i + 1]]; i += 2; } else i++;
  }
  return dati;
}
const num = (v) => parseFloat(String(v).replace(/\(.*\)/, ''));
// «-x+1/2,y,z» → una funzione di (x, y, z)
function operazione(testo) {
  const parti = testo.replace(/\s/g, '').toLowerCase().split(',');
  const una = (t) => { const c = { x: 0, y: 0, z: 0, k: 0 }; for (const m of t.matchAll(/([+-]?)(\d+(?:\.\d+)?(?:\/\d+)?)?\*?([xyz])?/g)) { if (!m[0]) continue; const seg = m[1] === '-' ? -1 : 1;
      if (m[3]) c[m[3]] += seg * (m[2] ? eval_(m[2]) : 1); else if (m[2]) c.k += seg * eval_(m[2]); } return c; };
  const eval_ = (f) => { const [a, b] = f.split('/'); return b ? +a / +b : +a; };
  const C = parti.map(una); return (x, y, z) => C.map((c) => c.x * x + c.y * y + c.z * z + c.k);
}

export function reticolo(testo, { celle = 2, codice = '' } = {}) {
  const d = leggiCIF1(testo), v = (k) => num(d[k]?.[0]);
  const [a, b, c, al, be, ga] = ['_cell_length_a', '_cell_length_b', '_cell_length_c', '_cell_angle_alpha', '_cell_angle_beta', '_cell_angle_gamma'].map(v);
  if (![a, b, c].every((x) => x > 0)) throw new Error('il CIF non ha la cella');
  const R = Math.PI / 180, ca = Math.cos(al * R), cb = Math.cos(be * R), cg = Math.cos(ga * R), sg = Math.sin(ga * R);
  const vol = Math.sqrt(1 - ca * ca - cb * cb - cg * cg + 2 * ca * cb * cg);
  const cart = (f) => [a * f[0] + b * cg * f[1] + c * cb * f[2], b * sg * f[1] + c * (ca - cb * cg) / sg * f[2], c * vol / sg * f[2]];
  const ops = (d['_space_group_symop_operation_xyz'] || d['_symmetry_equiv_pos_as_xyz'] || ['x,y,z']).map(operazione);
  const fx = d['_atom_site_fract_x']; if (!fx) throw new Error('il CIF non ha le posizioni frazionarie');
  const fy = d['_atom_site_fract_y'], fz = d['_atom_site_fract_z'], tipi = d['_atom_site_type_symbol'], etich = d['_atom_site_label'] || [], occ = d['_atom_site_occupancy'];
  const elem = (k) => { const t = (tipi?.[k] || etich[k] || 'X').replace(/[^A-Za-z]/g, ''); return (t.length > 1 && /^[A-Z][a-z]/.test(t) ? t.slice(0, 2) : t.slice(0, 1)).toUpperCase(); };
  // la cella piena
  const nella = [];
  for (let k = 0; k < fx.length; k++) {
    if (occ && num(occ[k]) < 0.5) continue; // (i siti occupati meno di metà: disordine, si lasciano)
    const f0 = [num(fx[k]), num(fy[k]), num(fz[k])]; if (f0.some((x) => !Number.isFinite(x))) continue;
    for (const op of ops) { const f = op(...f0).map((x) => x - Math.floor(x + 1e-6));
      if (!nella.some((q) => q.e === elem(k) && q.f.every((x, j) => { const dd = Math.abs(x - f[j]); return Math.min(dd, 1 - dd) < 0.01; }))) nella.push({ e: elem(k), f, etichetta: etich[k] || elem(k) }); }
  }
  // le celle ripetute (con gli atomi sulle facce chiuse dall'altra parte: frazione 0 anche a «celle»)
  const at = [];
  for (let i = 0; i <= celle; i++) for (let j = 0; j <= celle; j++) for (let l = 0; l <= celle; l++) for (const q of nella) {
    const f = [q.f[0] + i, q.f[1] + j, q.f[2] + l]; if (f.some((x) => x > celle + 1e-3)) continue; at.push({ ...q, p: cart(f) });
  }
  const n = at.length, s = { titolo: (d['_chemical_name_common']?.[0] || d['_chemical_name_mineral']?.[0] || d['_chemical_formula_sum']?.[0] || 'cristallo').replace(/^'|'$/g, ''), codice, n,
    x: Float32Array.from(at, (q) => q.p[0]), y: Float32Array.from(at, (q) => q.p[1]), z: Float32Array.from(at, (q) => q.p[2]), elementi: at.map((q) => q.e), nomi: at.map((q) => q.etichetta),
    residui: new Array(n).fill('XTL'), catene: new Array(n).fill('A'), seq: new Int32Array(n).fill(1), het: new Uint8Array(n).fill(1), ss: new Uint8Array(n),
    cella: { a, b, c, alfa: al, beta: be, gamma: ga, operazioni: ops.length, nellaCella: nella.length, celle }, cristallo: true };
  s.legami = legamiDa(s);
  return s;
}

// sequenza.js — BIOMOLECOLE DA UNA SEQUENZA scritta a mano: una catena di amminoacidi o una doppia elica di DNA, con la
// geometria giusta dei residui. È GEOMETRIA, NON RIPIEGAMENTO: il ripiegamento vero di una proteina qualunque non si calcola
// qui (servono modelli addestrati come AlphaFold o ESMFold: vedi fonti.js); per le proteine note ci sono il PDB e l'AlphaFold DB.
//
// PROTEINE: la catena si costruisce atomo per atomo con le coordinate interne (il metodo NeRF, Parsons et al. 2005): legami,
// angoli e diedri. Lo scheletro con la geometria di Engh e Huber (1991): N–Cα 1,46 Å, Cα–C 1,52, C–N 1,33, C=O 1,23; ω = 180°.
// I diedri φ, ψ secondo la scelta: «elica» α (−57°, −47°) o «estesa» β (−139°, 135°). Le catene laterali con lunghezze e
// angoli tipici (come PeptideBuilder, Tien et al. 2013) e i rotameri più comuni (χ1 = −60° circa): non sono ottimizzate.
//
// DNA: la doppia elica B standard di Arnott (Arnott e Hukins 1972; Chandrasekaran e Arnott 1989): 10 coppie per giro, 36° e
// 3,38 Å per passo, le coppie di Watson e Crick sull'asse. Le basi sono quelle di riferimento di Olson et al. (2001, J. Mol.
// Biol. 313, 229: le coordinate standard di 3DNA); lo zucchero e il fosfato stanno nel riferimento della base come nella media
// dei 16 nucleotidi interni del dodecamero di Dickerson (PDB 1BNA, esempi/1bna.pdb; scarto delle basi 0,03 Å).
// L'RNA (U) si costruisce qui come DNA in forma B: la forma A dell'RNA non c'è ancora.
//
// Uso: proteina('MKTAYIAKQR', { forma: 'elica' }) → struttura (come pdb.js);  dna('ACGTACGT') → struttura con due catene
import { legami as legamiDa } from './pdb.js';

const RAD = Math.PI / 180;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
// NeRF: il punto D a distanza l da C, con angolo B–C–D = ang e diedro A–B–C–D = dih
export function nerf(A, B, C, l, ang, dih) {
  const bc = unit(sub(C, B)), n = unit(cross(sub(B, A), bc)), m = cross(n, bc), a = ang * RAD, d = dih * RAD;
  const d2 = [-l * Math.cos(a), l * Math.sin(a) * Math.cos(d), l * Math.sin(a) * Math.sin(d)];
  return [0, 1, 2].map((i) => C[i] + d2[0] * bc[i] + d2[1] * m[i] + d2[2] * n[i]);
}

const UNO = { A: 'ALA', R: 'ARG', N: 'ASN', D: 'ASP', C: 'CYS', Q: 'GLN', E: 'GLU', G: 'GLY', H: 'HIS', I: 'ILE', L: 'LEU', K: 'LYS', M: 'MET', F: 'PHE', P: 'PRO', S: 'SER', T: 'THR', W: 'TRP', Y: 'TYR', V: 'VAL' };
// le catene laterali: [nome, da (tre atomi già messi: A, B, C), lunghezza C–nome, angolo B–C–nome, diedro A–B–C–nome]
const Z = (s) => s.split(';').map((r) => { const [nome, a, b, c, l, ang, dih] = r.trim().split(/\s+/); return [nome, a, b, c, +l, +ang, +dih]; });
const LATI = {
  GLY: [], ALA: [],
  SER: Z('OG N CA CB 1.42 110.8 -60'), CYS: Z('SG N CA CB 1.81 113.8 -60'),
  THR: Z('OG1 N CA CB 1.43 109.2 60; CG2 N CA CB 1.53 111.1 -60'),
  VAL: Z('CG1 N CA CB 1.53 110.7 175; CG2 N CA CB 1.53 110.4 -62'),
  ILE: Z('CG1 N CA CB 1.53 110.4 -60; CG2 N CA CB 1.53 110.5 175; CD1 CA CB CG1 1.52 113.9 170'),
  LEU: Z('CG N CA CB 1.53 116.3 -60; CD1 CA CB CG 1.52 110.3 175; CD2 CA CB CG 1.52 110.6 -65'),
  MET: Z('CG N CA CB 1.52 113.7 -60; SD CA CB CG 1.81 112.7 180; CE CB CG SD 1.79 100.6 70'),
  PRO: Z('CG N CA CB 1.50 104.5 15; CD CA CB CG 1.51 105.5 -19'), // (χ1, χ2 scelti perché l'anello si chiuda: CD–N 1,47 Å),
  PHE: Z('CG N CA CB 1.50 113.8 -60; CD1 CA CB CG 1.39 120.8 90; CD2 CA CB CG 1.39 120.8 -90; CE1 CB CG CD1 1.39 120.0 180; CE2 CB CG CD2 1.39 120.0 180; CZ CG CD1 CE1 1.39 120.0 0'),
  TYR: Z('CG N CA CB 1.51 113.8 -60; CD1 CA CB CG 1.39 120.8 90; CD2 CA CB CG 1.39 120.8 -90; CE1 CB CG CD1 1.39 121.2 180; CE2 CB CG CD2 1.39 121.2 180; CZ CG CD1 CE1 1.39 119.6 0; OH CD1 CE1 CZ 1.38 119.9 180'),
  TRP: Z('CG N CA CB 1.50 114.1 -60; CD1 CA CB CG 1.37 127.0 90; CD2 CA CB CG 1.43 126.6 -90; NE1 CB CG CD1 1.38 110.2 180; CE2 CB CG CD2 1.41 107.2 180; CE3 CB CG CD2 1.40 133.9 0; CZ2 CG CD2 CE2 1.40 122.4 180; CZ3 CG CD2 CE3 1.39 118.7 180; CH2 CD2 CE2 CZ2 1.37 117.5 0'),
  HIS: Z('CG N CA CB 1.50 113.7 -60; ND1 CA CB CG 1.38 122.7 90; CD2 CA CB CG 1.36 131.0 -90; CE1 CB CG ND1 1.32 108.5 180; NE2 CB CG CD2 1.37 107.0 180'),
  ASP: Z('CG N CA CB 1.52 113.0 -60; OD1 CA CB CG 1.25 119.2 -30; OD2 CA CB CG 1.25 118.2 150'),
  ASN: Z('CG N CA CB 1.52 112.6 -60; OD1 CA CB CG 1.23 120.8 -60; ND2 CA CB CG 1.33 116.4 120'),
  GLU: Z('CG N CA CB 1.52 113.8 -60; CD CA CB CG 1.52 113.3 180; OE1 CB CG CD 1.25 119.0 0; OE2 CB CG CD 1.25 118.1 180'),
  GLN: Z('CG N CA CB 1.52 113.8 -60; CD CA CB CG 1.52 112.8 180; OE1 CB CG CD 1.23 120.9 0; NE2 CB CG CD 1.33 116.5 180'),
  LYS: Z('CG N CA CB 1.52 113.8 -60; CD CA CB CG 1.52 111.5 180; CE CB CG CD 1.52 111.6 180; NZ CG CD CE 1.49 111.9 180'),
  ARG: Z('CG N CA CB 1.52 113.8 -60; CD CA CB CG 1.52 111.8 180; NE CB CG CD 1.46 111.7 180; CZ CG CD NE 1.33 124.5 180; NH1 CD NE CZ 1.33 120.6 0; NH2 CD NE CZ 1.33 119.6 180'),
};
export const FORME = { elica: [-57, -47], estesa: [-139, 135] };

export function proteina(seq, { forma = 'elica' } = {}) {
  const s = String(seq).toUpperCase().replace(/[^A-Z]/g, ''), [phi, psi] = FORME[forma] || FORME.elica;
  if (!s.length) throw new Error('la sequenza è vuota');
  const bad = [...s].find((c) => !UNO[c]); if (bad) throw new Error(`«${bad}» non è un amminoacido (le 20 lettere: ${Object.keys(UNO).join('')})`);
  const at = []; const metti = (nome, p, res, i) => { at.push({ nome, el: nome[0], p, res, i }); return p; };
  let N = [0, 0, 0], CA = [1.458, 0, 0], C = nerf([0, 1, 0], N, CA, 1.525, 111.2, -60);
  for (let i = 0; i < s.length; i++) {
    const res = UNO[s[i]], pos = {};
    if (i > 0) { const [pN, pCA, pC] = [N, CA, C]; N = nerf(pN, pCA, pC, 1.329, 116.2, psi); CA = nerf(pCA, pC, N, 1.458, 121.7, 180); C = nerf(pC, N, CA, 1.525, 111.2, phi); }
    pos.N = metti('N', N, res, i); pos.CA = metti('CA', CA, res, i); pos.C = metti('C', C, res, i);
    const psiQui = i < s.length - 1 ? psi : 180; // (l'ultimo: O e OXT del carbossile)
    pos.O = metti('O', nerf(N, CA, C, 1.231, 120.5, psiQui + 180), res, i);
    if (i === s.length - 1) metti('OXT', nerf(N, CA, C, 1.25, 117, psiQui), res, i);
    if (res !== 'GLY') pos.CB = metti('CB', nerf(N, C, CA, 1.53, 110.1, 122.6), res, i); // (L: diedro N–C–Cα–Cβ = +122,6°)
    for (const [nome, a, b, c, l, ang, dih] of LATI[res]) pos[nome] = metti(nome, nerf(pos[a], pos[b], pos[c], l, ang, dih), res, i);
  }
  return struttura(at.map((a) => ({ ...a, cat: 'A' })), `proteina da sequenza (${s.length} residui, ${forma === 'estesa' ? 'catena estesa β' : 'elica α'}): geometria, non ripiegamento`);
}

// ---------- DNA in forma B
// le basi di riferimento (Olson et al. 2001), z = 0 nel piano della base
const BASI = {
  A: { "C1'": [-2.479, 5.346], N9: [-1.291, 4.498], C8: [0.024, 4.897], N7: [0.877, 3.902], C5: [0.071, 2.771], C6: [0.369, 1.398], N6: [1.611, 0.909], N1: [-0.668, 0.532], C2: [-1.912, 1.023], N3: [-2.320, 2.290], C4: [-1.267, 3.124] },
  G: { "C1'": [-2.477, 5.399], N9: [-1.289, 4.551], C8: [0.023, 4.962], N7: [0.870, 3.969], C5: [0.071, 2.833], C6: [0.424, 1.460], O6: [1.554, 0.955], N1: [-0.700, 0.641], C2: [-1.999, 1.087], N2: [-2.949, 0.139], N3: [-2.342, 2.364], C4: [-1.265, 3.177] },
  C: { "C1'": [-2.477, 5.402], N1: [-1.285, 4.542], C2: [-1.472, 3.158], O2: [-2.628, 2.709], N3: [-0.391, 2.344], C4: [0.837, 2.868], N4: [1.875, 2.027], C5: [1.056, 4.275], C6: [-0.023, 5.068] },
  T: { "C1'": [-2.481, 5.354], N1: [-1.284, 4.500], C2: [-1.462, 3.135], O2: [-2.562, 2.608], N3: [-0.298, 2.407], C4: [0.994, 2.897], O4: [1.944, 2.119], C5: [1.106, 4.338], C7: [2.466, 4.961], C6: [-0.024, 5.057] },
};
// lo zucchero e il fosfato nel riferimento della base (media di 1BNA, vedi sopra)
const SCHELETRO = { P: [-0.272, 9.444, -2.032], OP1: [-0.955, 10.691, -2.216], OP2: [0.958, 9.476, -1.265], "O5'": [-1.284, 8.45, -1.389], "C5'": [-2.527, 8.24, -1.999], "C4'": [-3.197, 7.186, -1.221], "O4'": [-2.395, 6.027, -1.295], "C3'": [-3.365, 7.477, 0.244], "O3'": [-4.663, 7.435, 0.644], "C2'": [-2.519, 6.471, 0.873] };
const COMPLEMENTO = { A: 'T', T: 'A', G: 'C', C: 'G' };
export const B_DNA = { passo: 3.38, giro: 36 };

export function dna(seq) {
  const s = String(seq).toUpperCase().replace(/[^A-Z]/g, '').replace(/U/g, 'T');
  if (!s.length) throw new Error('la sequenza è vuota');
  const bad = [...s].find((c) => !COMPLEMENTO[c]); if (bad) throw new Error(`«${bad}» non è un nucleotide (A C G T, o U)`);
  const at = [], n = s.length;
  // il nucleotide nel riferimento della coppia i: filamento I così com'è, filamento II girato di 180° attorno a x (y → −y, z → −z)
  const nucleotide = (b, i, cat, numero, secondo) => {
    const a = i * B_DNA.giro * RAD, c = Math.cos(a), sn = Math.sin(a), zz = i * B_DNA.passo;
    const metti = (nome, p) => { let [x, y, z] = [p[0], p[1], p[2] ?? 0]; if (secondo) { y = -y; z = -z; } at.push({ nome, el: nome[0], p: [c * x - sn * y, sn * x + c * y, z + zz], res: `D${b}`, i: numero, cat }); };
    for (const k in SCHELETRO) if (!(k.startsWith('P') || k.startsWith('OP')) || numero > 1) metti(k, SCHELETRO[k]); // (il primo nucleotide di ogni filamento senza fosfato, come in 1BNA)
    for (const k in BASI[b]) metti(k, BASI[b][k]);
  };
  for (let i = 0; i < n; i++) nucleotide(s[i], i, 'A', i + 1, false);
  for (let i = n - 1; i >= 0; i--) nucleotide(COMPLEMENTO[s[i]], i, 'B', n - i, true);
  // il fosfato medio di 1BNA sull'elica ideale lascia O3'(i)–P(i+1) a 1,31 Å: si sposta il gruppo PO₂ (P, OP1, OP2) finché
  // P sta a 1,60 Å sia da O3' del nucleotide prima sia da O5' del suo (proiezioni alterne sulle due distanze)
  const trova = (cat, i, nome) => at.find((a) => a.cat === cat && a.i === i && a.nome === nome);
  for (const cat of ['A', 'B']) for (let i = 2; i <= n; i++) {
    const P = trova(cat, i, 'P'), O3 = trova(cat, i - 1, "O3'"), O5 = trova(cat, i, "O5'"), gruppo = [P, trova(cat, i, 'OP1'), trova(cat, i, 'OP2')];
    for (let k = 0; k < 30; k++) for (const Q of [O3, O5]) { const d = sub(P.p, Q.p), l = Math.hypot(...d), f = (1.6 - l) / l; for (const g of gruppo) g.p = g.p.map((v, j) => v + f * d[j]); }
  }
  return struttura(at, `DNA da sequenza (${n} coppie, forma B di Arnott: ${B_DNA.giro}° e ${B_DNA.passo} Å per passo)`);
}

function struttura(at, titolo) {
  // (in ordine: gli atomi messi in fila per catena e residuo, come in un file del PDB)
  const n = at.length, x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n);
  at.forEach((a, k) => { x[k] = a.p[0]; y[k] = a.p[1]; z[k] = a.p[2]; });
  const ss = new Uint8Array(n);
  const s = { titolo, codice: '', n, x, y, z, elementi: at.map((a) => a.el), nomi: at.map((a) => a.nome), residui: at.map((a) => a.res), catene: at.map((a) => a.cat), seq: Int32Array.from(at.map((a) => (a.cat === 'A' && !a.res.startsWith('D') ? a.i + 1 : a.i))), het: new Uint8Array(n), ss };
  if (/elica α/.test(titolo)) ss.fill(1); else if (/estesa/.test(titolo)) ss.fill(2);
  s.legami = legamiDa(s);
  return s;
}

// pdb.js — LEGGERE LE STRUTTURE DEL PROTEIN DATA BANK (mmCIF e il vecchio formato PDB), scritto a mano.
//
// Queste molecole NON nascono dalla chimica dell'universo simulato: sono misure vere (cristallografia, NMR, crio-EM)
// depositate nel PDB (wwPDB, dati CC0). Qui si leggono e basta.
//
// Ciò che si tiene: il primo modello, per ogni atomo la prima posizione alternativa (altLoc vuota o la prima che compare);
// elemento, nome, residuo, catena, numero del residuo, se è HETATM; la struttura secondaria (HELIX/SHEET, o in mmCIF
// _struct_conf e _struct_sheet_range); i legami.
//
// I LEGAMI: dentro un residuo e tra gruppi eteroatomici dalle distanze (somma dei raggi covalenti + 0,45 Å, su una griglia);
// tra residui consecutivi della stessa catena dalle regole dei residui standard (il legame peptidico C–N, il legame
// fosfodiestere O3'–P), che valgono anche se la geometria è un poco storta.
//
// Uso: const m = leggiStruttura(testo)   (il formato si riconosce da sé)
//   → { titolo, codice, n, x, y, z (Float32Array, in Å), elementi[], nomi[], residui[], catene[], seq (Int32Array),
//       het (Uint8Array), ss (Uint8Array: 0 niente, 1 elica, 2 foglietto), legami (Uint32Array a coppie) }

// raggi di van der Waals (Bondi 1964; per i metalli valori tipici) e covalenti (Cordero et al. 2008), in Å
export const RAGGIO_VDW = { H: 1.10, C: 1.70, N: 1.55, O: 1.52, S: 1.80, P: 1.80, SE: 1.90, FE: 1.80, ZN: 1.39, MG: 1.73, CA: 1.80, NA: 2.27, K: 2.75, CL: 1.75, MN: 1.73, CU: 1.40 };
export const RAGGIO_COV = { H: 0.31, C: 0.76, N: 0.71, O: 0.66, S: 1.05, P: 1.07, SE: 1.20, FE: 1.32, ZN: 1.22, MG: 1.41, CA: 1.76, NA: 1.66, K: 2.03, CL: 1.02, MN: 1.39, CU: 1.32 };
export const vdw = (e) => RAGGIO_VDW[e] ?? 1.8;
const cov = (e) => RAGGIO_COV[e] ?? 1.2;

export const AMMINOACIDI = new Set('ALA ARG ASN ASP CYS GLN GLU GLY HIS ILE LEU LYS MET PHE PRO SER THR TRP TYR VAL SEC PYL MSE'.split(' '));
export const NUCLEOTIDI = new Set('A C G U T DA DC DG DT DU I DI'.split(' '));
export const ACQUA = new Set(['HOH', 'WAT', 'DOD', 'H2O']);

// l'elemento: dalla colonna apposita, altrimenti dal nome dell'atomo (le prime lettere che non sono cifre)
function elementoDa(simbolo, nome, residuo) {
  let e = (simbolo || '').trim().toUpperCase();
  if (!e) { const t = nome.trim().replace(/^[0-9]+/, ''); e = AMMINOACIDI.has(residuo) || NUCLEOTIDI.has(residuo) ? t[0] : t.slice(0, 2).replace(/[^A-Z]/gi, '').toUpperCase(); if (!(e in RAGGIO_VDW)) e = t[0]?.toUpperCase() || 'C'; }
  return e;
}

// ---------- il raccoglitore comune
function nuovo() { return { x: [], y: [], z: [], elementi: [], nomi: [], residui: [], catene: [], seq: [], het: [], eliche: [], foglietti: [], titolo: '', codice: '' }; }
function aggiungi(m, alt, vistiAlt, chiave, e, nome, res, cat, seq, het, x, y, z) {
  if (alt && alt !== '.' && alt !== '?') { const prima = vistiAlt.get(chiave); if (prima === undefined) vistiAlt.set(chiave, alt); else if (prima !== alt) return; }
  m.x.push(x); m.y.push(y); m.z.push(z); m.elementi.push(e); m.nomi.push(nome); m.residui.push(res); m.catene.push(cat); m.seq.push(seq); m.het.push(het ? 1 : 0);
}

// ---------- il formato PDB (colonne fisse)
export function leggiPDB(testo) {
  const m = nuovo(), vistiAlt = new Map(), righe = testo.split(/\r?\n/);
  for (const r of righe) {
    const tipo = r.slice(0, 6);
    if (tipo === 'HEADER') m.codice = r.slice(62, 66).trim();
    else if (tipo === 'TITLE ') m.titolo += (m.titolo ? ' ' : '') + r.slice(10).trim();
    else if (tipo === 'HELIX ') m.eliche.push([r[19], +r.slice(21, 25), r[31], +r.slice(33, 37)]);
    else if (tipo === 'SHEET ') m.foglietti.push([r[21], +r.slice(22, 26), r[32], +r.slice(33, 37)]);
    else if (tipo === 'ENDMDL') break;
    else if (tipo === 'ATOM  ' || tipo === 'HETATM') {
      const nome = r.slice(12, 16).trim(), res = r.slice(17, 20).trim(), cat = r[21] || ' ', seq = +r.slice(22, 26), ic = r[26] || ' ';
      aggiungi(m, r[16].trim(), vistiAlt, `${cat}|${seq}${ic}|${nome}`, elementoDa(r.slice(76, 78), r.slice(12, 16), res), nome, res, cat.trim() || 'A', seq, tipo === 'HETATM',
        +r.slice(30, 38), +r.slice(38, 46), +r.slice(46, 54));
    }
  }
  return chiudi(m);
}

// ---------- mmCIF: un lettore di parole (virgolette, campi di testo «;»), poi i loop_ che servono
export function parole(testo) {
  const out = []; let i = 0; const n = testo.length;
  while (i < n) {
    const c = testo[i];
    if (c === '#') { while (i < n && testo[i] !== '\n') i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n') { i++; continue; }
    if (c === ';' && (i === 0 || testo[i - 1] === '\n')) { const f = testo.indexOf('\n;', i + 1); out.push(testo.slice(i + 1, f).trim()); i = f + 2; continue; }
    if (c === "'" || c === '"') { let j = i + 1; while (j < n && !(testo[j] === c && (j + 1 >= n || /\s/.test(testo[j + 1])))) j++; out.push(testo.slice(i + 1, j)); i = j + 1; continue; }
    let j = i; while (j < n && !/\s/.test(testo[j])) j++; out.push(testo.slice(i, j)); i = j;
  }
  return out;
}
// le categorie come tabelle: { '_atom_site': { colonne: [...], righe: [[...]] } } (anche le coppie chiave–valore singole)
export function leggiCIFgrezzo(testo) {
  const p = parole(testo), cat = {}; let i = 0;
  const tab = (nome) => (cat[nome] ??= { colonne: [], righe: [] });
  while (i < p.length) {
    const w = p[i];
    if (w === 'loop_') {
      i++; const col = []; while (i < p.length && p[i][0] === '_') col.push(p[i++]);
      if (!col.length) continue; const nome = col[0].split('.')[0], t = tab(nome); t.colonne = col.map((c) => c.split('.')[1]);
      while (i < p.length && p[i][0] !== '_' && p[i] !== 'loop_' && !p[i].startsWith('data_')) { t.righe.push(p.slice(i, i + col.length)); i += col.length; }
    } else if (w[0] === '_') { const [nome, campo] = w.split('.'); const t = tab(nome); if (!t.righe.length) t.righe.push([]); t.colonne.push(campo); t.righe[0].push(p[i + 1]); i += 2; }
    else i++;
  }
  return cat;
}
export function leggiCIF(testo) {
  const c = leggiCIFgrezzo(testo), m = nuovo(), vistiAlt = new Map();
  const col = (t, k) => t.colonne.indexOf(k);
  m.codice = c._entry?.righe[0]?.[0] ?? ''; m.titolo = c._struct?.righe[0]?.[col(c._struct, 'title')] ?? '';
  const a = c._atom_site; if (!a) throw new Error('mmCIF senza _atom_site');
  const [G, E, N, ALT, RES, CAT, SEQ, X, Y, Z, MOD, IC] = ['group_PDB', 'type_symbol', 'label_atom_id', 'label_alt_id', 'label_comp_id', 'auth_asym_id', 'auth_seq_id', 'Cartn_x', 'Cartn_y', 'Cartn_z', 'pdbx_PDB_model_num', 'pdbx_PDB_ins_code'].map((k) => col(a, k));
  const primo = MOD >= 0 ? a.righe[0]?.[MOD] : null;
  for (const r of a.righe) {
    if (MOD >= 0 && r[MOD] !== primo) break;
    const nome = r[N], res = r[RES], cat = r[CAT], seq = +r[SEQ];
    aggiungi(m, r[ALT], vistiAlt, `${cat}|${seq}${IC >= 0 ? r[IC] : ''}|${nome}`, elementoDa(r[E], nome, res), nome, res, cat, seq, r[G] === 'HETATM', +r[X], +r[Y], +r[Z]);
  }
  const sc = c._struct_conf;
  if (sc) { const [t, bc, bs, ec, es] = ['conf_type_id', 'beg_auth_asym_id', 'beg_auth_seq_id', 'end_auth_asym_id', 'end_auth_seq_id'].map((k) => col(sc, k)); for (const r of sc.righe) if (/^HELX/.test(r[t])) m.eliche.push([r[bc], +r[bs], r[ec], +r[es]]); }
  const sr = c._struct_sheet_range;
  if (sr) { const [bc, bs, ec, es] = ['beg_auth_asym_id', 'beg_auth_seq_id', 'end_auth_asym_id', 'end_auth_seq_id'].map((k) => col(sr, k)); for (const r of sr.righe) m.foglietti.push([r[bc], +r[bs], r[ec], +r[es]]); }
  return chiudi(m);
}

export function leggiStruttura(testo) { return /^\s*data_/.test(testo) || /\n_atom_site\./.test(testo) ? leggiCIF(testo) : leggiPDB(testo); }

// ---------- la chiusura: array tipizzati, struttura secondaria per atomo, legami
function chiudi(m) {
  const n = m.x.length, ss = new Uint8Array(n);
  const segna = (tratti, v) => { for (const [c1, s1, , s2] of tratti) for (let i = 0; i < n; i++) if (m.catene[i] === c1 && m.seq[i] >= s1 && m.seq[i] <= s2 && !m.het[i]) ss[i] = v; };
  segna(m.eliche, 1); segna(m.foglietti, 2);
  const s = { titolo: m.titolo, codice: m.codice, n, x: Float32Array.from(m.x), y: Float32Array.from(m.y), z: Float32Array.from(m.z), elementi: m.elementi, nomi: m.nomi, residui: m.residui, catene: m.catene, seq: Int32Array.from(m.seq), het: Uint8Array.from(m.het), ss };
  s.legami = legami(s);
  return s;
}

// i legami: distanze su una griglia di 4 Å, dentro lo stesso residuo (o tra eteroatomi non d'acqua); regole tra residui consecutivi
export function legami(s) {
  const { n, x, y, z } = s, L = 4, griglia = new Map(), out = [];
  const k = (i, j, l) => `${i},${j},${l}`;
  for (let a = 0; a < n; a++) { const q = k(Math.floor(x[a] / L), Math.floor(y[a] / L), Math.floor(z[a] / L)); let c = griglia.get(q); if (!c) griglia.set(q, (c = [])); c.push(a); }
  const stessoResiduo = (a, b) => s.seq[a] === s.seq[b] && s.catene[a] === s.catene[b] && s.residui[a] === s.residui[b];
  for (let a = 0; a < n; a++) {
    if (ACQUA.has(s.residui[a])) continue;
    const gi = Math.floor(x[a] / L), gj = Math.floor(y[a] / L), gl = Math.floor(z[a] / L), ra = cov(s.elementi[a]);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (let dl = -1; dl <= 1; dl++) {
      const c = griglia.get(k(gi + di, gj + dj, gl + dl)); if (!c) continue;
      for (const b of c) {
        if (b <= a || ACQUA.has(s.residui[b])) continue;
        const dentro = stessoResiduo(a, b), etero = s.het[a] && s.het[b];
        if (!dentro && !etero) continue;
        const dx = x[a] - x[b], dy = y[a] - y[b], dz = z[a] - z[b], d2 = dx * dx + dy * dy + dz * dz, m = ra + cov(s.elementi[b]) + 0.45;
        if (d2 > 0.16 && d2 < m * m) out.push(a, b);
      }
    }
  }
  // le regole dei residui standard: C(i)–N(i+1) nelle proteine, O3'(i)–P(i+1) negli acidi nucleici (se non troppo lontani: 2,5 Å)
  const indice = new Map(); for (let a = 0; a < n; a++) indice.set(`${s.catene[a]}|${s.seq[a]}|${s.nomi[a]}`, a);
  for (let a = 0; a < n; a++) {
    const nome = s.nomi[a], dopo = nome === 'C' && AMMINOACIDI.has(s.residui[a]) ? 'N' : nome === "O3'" && NUCLEOTIDI.has(s.residui[a]) ? 'P' : null; if (!dopo) continue;
    const b = indice.get(`${s.catene[a]}|${s.seq[a] + 1}|${dopo}`); if (b === undefined) continue;
    const dx = x[a] - x[b], dy = y[a] - y[b], dz = z[a] - z[b]; if (dx * dx + dy * dy + dz * dz < 6.25) out.push(a, b);
  }
  return Uint32Array.from(out);
}

// i nodi della rete elastica: Cα per le proteine, P (o C4' in mancanza) per gli acidi nucleici; ogni atomo prende il nodo
// del suo residuo, gli eteroatomi (non acqua) il nodo più vicino. Se i nodi sono più di `massimo`, se ne tiene uno ogni k
// lungo la catena (grana più grossa) e ogni atomo va al nodo tenuto più vicino nella sua catena.
export function nodiRete(s, massimo = 360) {
  const perResiduo = new Map(), nodi = [];
  for (let a = 0; a < s.n; a++) {
    if (s.het[a] && !AMMINOACIDI.has(s.residui[a])) continue;
    const nm = s.nomi[a], r = s.residui[a], ok = (nm === 'CA' && AMMINOACIDI.has(r)) || (nm === 'P' && NUCLEOTIDI.has(r)) || (nm === "C4'" && NUCLEOTIDI.has(r));
    if (!ok) continue; const k = `${s.catene[a]}|${s.seq[a]}`;
    if (perResiduo.has(k)) { if (nm === 'P') nodi[perResiduo.get(k)] = a; continue; } // (il P è preferito al C4')
    perResiduo.set(k, nodi.length); nodi.push(a);
  }
  const passo = Math.max(1, Math.ceil(nodi.length / massimo)), tenuti = [];
  for (let i = 0; i < nodi.length; i += passo) tenuti.push(nodi[i]);
  const nodoDi = new Int32Array(s.n).fill(-1);
  const daIndice = (i) => { const j0 = Math.floor(i / passo); return Math.min(j0, tenuti.length - 1); };
  for (let a = 0; a < s.n; a++) {
    const k = perResiduo.get(`${s.catene[a]}|${s.seq[a]}`);
    if (k !== undefined && !ACQUA.has(s.residui[a])) { nodoDi[a] = daIndice(k); continue; }
    if (ACQUA.has(s.residui[a])) continue;
    let best = -1, bd = Infinity; for (let j = 0; j < tenuti.length; j++) { const b = tenuti[j], dx = s.x[a] - s.x[b], dy = s.y[a] - s.y[b], dz = s.z[a] - s.z[b], d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = j; } }
    nodoDi[a] = best;
  }
  const p = new Float64Array(tenuti.length * 3); tenuti.forEach((a, j) => { p[3 * j] = s.x[a]; p[3 * j + 1] = s.y[a]; p[3 * j + 2] = s.z[a]; });
  return { posizioni: p, nodoDi, passo, nNodi: tenuti.length, nResidui: nodi.length };
}

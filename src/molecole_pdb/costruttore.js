// costruttore.js — DAL GRAFO ALLO SPAZIO: qualunque molecola descritta da atomi, legami e cariche diventa una struttura 3D.
//
// Il lavoro lo fa openchemlib-js (cheminfo, licenza BSD-3-Clause, terzi/LICENZA_openchemlib.txt; github.com/cheminfo/openchemlib-js),
// copiato in terzi/ così com'è (versione 9.26.0, un solo modulo ES senza dipendenze: va nella pagina, nei fili e in node):
//   1. ConformerGenerator: aggiunge gli idrogeni e mette gli atomi con la GEOMETRIA DI DISTANZA delle lunghezze di legame e
//      delle torsioni più probabili misurate nei cristalli della COD (le tavole stanno in terzi/openchemlib_risorse.json);
//   2. ForceFieldMMFF94 ('MMFF94s+'): la minimizzazione con il campo di forze MMFF94s (Halgren 1996–99).
// Se openchemlib non sa costruirla (valenze strane, legami dativi, metalli), la forma la dà la chimica dell'universo stessa
// (camera/molecole_forma.js: VSEPR sulle regole di questo universo).
//
// LA CHIAVE della memoria è il grafo canonico: l'idcode di openchemlib (una stringa canonica come lo SMILES canonico: la
// stessa molecola, comunque scritta, dà lo stesso idcode). Il 3D sta nel deposito sotto quella chiave.
//
// Uso: costruisci('NCC(=O)O') → { n, x, y, z (Float32Array), elementi, legami (Uint32Array a coppie), ordini, cariche, chiave, smiles, metodo, energia }
//      daMolfile(testo, { costruisci3D }) → la stessa cosa da un molfile/SDF (con le sue coordinate se sono 3D)
//      comeStruttura(m, { titolo, codice }) → la forma che leggono resa.js e atlante.js (come pdb.js)
import * as OCL from './terzi/openchemlib.js';

let pronto = null;
export function prepara() {
  if (pronto) return pronto;
  const url = new URL('./terzi/openchemlib_risorse.json', import.meta.url);
  pronto = (async () => {
    let testo;
    if (url.protocol === 'file:') testo = (await import('node:fs')).readFileSync(url, 'utf8'); // (in node)
    else testo = await (await fetch(url)).text();
    OCL.Resources.register(testo);
  })();
  return pronto;
}

// gli SMILES dell'universo (molecole_grafo.js) hanno in più «->», «<-» (dativo) e «~» (ionico): per openchemlib il dativo
// diventa un legame semplice e lo ionico un punto (due pezzi accanto)
export const smilesStandard = (s) => String(s).trim().replace(/->|<-/g, '-').replace(/~/g, '.');

export function chiaveDi(testo) { const m = leggiMolecola(testo); return m.getIDCode(); }
function leggiMolecola(testo) {
  const t = String(testo);
  if (/\n\s*M\s+END|V2000|V3000/.test(t)) return OCL.Molecule.fromMolfile(t);
  return OCL.Molecule.fromSmiles(smilesStandard(t));
}

// il 3D dal grafo: geometria di distanza (ConformerGenerator) e poi MMFF94s
export async function costruisci(testo, { seme = 42 } = {}) {
  await prepara();
  const mol = leggiMolecola(testo); return dalla(mol, seme);
}
function dalla(mol, seme = 42) {
  const chiave = mol.getIDCode(), smiles = mol.toIsomericSmiles();
  let c = null, metodo = 'openchemlib: geometria di distanza + MMFF94s', energia = null;
  try { c = new OCL.ConformerGenerator(seme).getOneConformerAsMolecule(mol.getCompactCopy()); } catch { c = null; }
  if (c) { try { const ff = new OCL.ForceFieldMMFF94(c, 'MMFF94s+'); ff.minimise({ maxIts: 4000 }); energia = ff.getTotalEnergy(); } catch { metodo = 'openchemlib: geometria di distanza (MMFF94 non ha i parametri)'; } }
  if (!c) throw new Error('openchemlib non sa costruire questa molecola');
  return { ...daOCL(c), chiave, smiles, metodo, energia };
}
function daOCL(c) {
  const n = c.getAllAtoms(), x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n), elementi = [], cariche = new Int8Array(n);
  for (let i = 0; i < n; i++) { x[i] = c.getAtomX(i); y[i] = c.getAtomY(i); z[i] = c.getAtomZ(i); elementi.push(c.getAtomLabel(i).toUpperCase()); cariche[i] = c.getAtomCharge(i); }
  c.ensureHelpers?.(OCL.Molecule.cHelperRings); const nb = c.getAllBonds(), legami = new Uint32Array(2 * nb), ordini = new Uint8Array(nb), aromatici = new Uint8Array(nb);
  for (let b = 0; b < nb; b++) { legami[2 * b] = c.getBondAtom(0, b); legami[2 * b + 1] = c.getBondAtom(1, b); ordini[b] = c.getBondOrder(b); aromatici[b] = c.isAromaticBond(b) ? 1 : 0; }
  return { n, x, y, z, elementi, cariche, legami, ordini, aromatici };
}

// da un molfile / SDF (PubChem, il Chemical Component Dictionary): le sue coordinate se sono 3D, se no si costruiscono
export async function daMolfile(testo, { forza3D = false } = {}) {
  await prepara();
  const blocco = String(testo).split(/\$\$\$\$/)[0], mol = OCL.Molecule.fromMolfile(blocco);
  let tre = false; for (let i = 0; i < mol.getAllAtoms(); i++) if (Math.abs(mol.getAtomZ(i)) > 1e-3) { tre = true; break; }
  if (tre && !forza3D) { const titolo = blocco.split(/\r?\n/)[0].trim(); return { ...daOCL(mol), chiave: mol.getIDCode(), smiles: mol.toIsomericSmiles(), metodo: 'coordinate 3D del file', titolo }; }
  return dalla(mol);
}

// la forma dell'universo (molecole_forma.js) quando openchemlib non ce la fa
export async function dallUniverso(chiaveUniverso) {
  const { forma } = await import('../camera/molecole_forma.js'), { SIMBOLI } = await import('../camera/molecole_atomi.js');
  const f = forma(chiaveUniverso), n = f.n, x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n);
  for (let i = 0; i < n; i++) { x[i] = f.pos[3 * i]; y[i] = f.pos[3 * i + 1]; z[i] = f.pos[3 * i + 2]; }
  const legati = f.legami.filter((l) => l[2] > 0);
  return { n, x, y, z, elementi: f.Z.map((Z) => SIMBOLI[Z].toUpperCase()), cariche: new Int8Array(n), legami: Uint32Array.from(legati.flatMap((l) => [l[0], l[1]])), ordini: Uint8Array.from(legati.map((l) => Math.round(l[2]))), chiave: `universo:${chiaveUniverso}`, smiles: chiaveUniverso, metodo: 'la forma delle regole dell\'universo (VSEPR, molecole_forma.js)' };
}

// la struttura come la dà pdb.js: un solo «residuo» MOL, eteroatomi, i legami del grafo
export function comeStruttura(m, { titolo = '', codice = '' } = {}) {
  const n = m.n;
  return { titolo: titolo || m.titolo || m.smiles || '', codice, n, x: m.x, y: m.y, z: m.z, elementi: m.elementi, nomi: m.elementi.map((e, i) => `${e}${i + 1}`),
    residui: new Array(n).fill('MOL'), catene: new Array(n).fill('A'), seq: new Int32Array(n).fill(1), het: new Uint8Array(n).fill(1), ss: new Uint8Array(n), legami: m.legami, piccola: true, smiles: m.smiles, chiave: m.chiave, metodo: m.metodo };
}

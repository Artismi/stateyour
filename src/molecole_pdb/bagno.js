// bagno.js — IL BAGNO DI MOLECOLE DI UN PUNTO: la scena dei nanometri come funzione del luogo.
//
// Il luogo lo dà il livello padre (bagno_luogo.js lo legge dalla chimica del modello): temperatura, pressione e una lista
// di FASI, ciascuna con il suo stato (gas, liquido, solido), la frazione di volume che occupa qui e le specie in frazione
// molare (o il minerale). La regola è una sola e legge le fasi presenti, qualunque sia il contesto:
//   · GAS e LIQUIDI: la densità numerica dall'equazione di stato (sotto); le specie si contano nelle frazioni molari del
//     luogo (resti più grandi: la somma torna), ciascuna si costruisce in 3D (costruttore.js, openchemlib + MMFF94s; in
//     memoria per grafo) e si dispone alla Packmol senza sovrapposizioni (bagno_moto.js).
//   · SOLIDI: la cella vera del minerale (minerali_celle.js) chiusa con le operazioni del gruppo spaziale, girata e
//     tagliata a caso (serie) come un grano qualunque; se la tabella ha la cella ma non le posizioni, gli atomi della
//     composizione alla densità vera (etichettato); se non ha niente, gli atomi della formula alla densità data.
//   · INTERFACCE: le fasi si mettono a strati lungo z nelle proporzioni di volume del luogo (solido sotto, poi liquido,
//     poi gas): pori, superfici minerale/acqua e acqua/aria dove il padre le ha.
//
// L'EQUAZIONE DI STATO
//   gas: n = P / (Z k T), con Z = 1 + B P/(R T) e B dalla correlazione di Pitzer per il secondo coefficiente del viriale
//     nella forma di Abbott (Smith, Van Ness e Abbott, Introduction to Chemical Engineering Thermodynamics, eq. 3.65–3.66):
//     B·Pc/(R·Tc) = B⁰ + ω·B¹, B⁰ = 0,083 − 0,422/Tr^1,6, B¹ = 0,139 − 0,172/Tr^4,2; B della miscela = Σ yᵢ Bᵢ.
//     Tc, Pc, ω: Poling, Prausnitz e O'Connell, The Properties of Gases and Liquids (5ª ed., app. A) [a memoria].
//   liquidi: la densità che dà il modello (mare.js densita per l'acqua del luogo); altrimenti per le specie molecolari il
//     volume di saturazione di Rackett (1970) con lo Zc di Yamada e Gunn (1973), Zra = 0,29056 − 0,08775 ω, miscela ideale;
//     per i fusi silicatici i volumi molari parziali degli ossidi di Lange e Carmichael (1987, Geochim. Cosmochim. Acta
//     51:2931) [a memoria]; per il ferro fuso ρ = 7035 − 0,926 (T − 1811) kg/m³ (Assael e altri 2006, J. Phys. Chem. Ref.
//     Data 35:285) [a memoria].
import { costruisci } from './costruttore.js';
import { cellaDi } from './minerali_celle.js';
import { SMILES_ORGANICI } from './organica_suolo.js';
import { SMILES_CITOPLASMA } from './citoplasma.js';
import { PRONTE } from './organica_suolo_3d.js';
import { impacchetta, quaternioneCaso, ruota, minimoRelativo, coordinate } from './bagno_moto.js';
import { serie, pesoDiscreto, separa } from '../camera/eredita.js';
import { ELEMENTI as EL } from '../camera/elementi.js';

const NA = 6.02214076e23, R = 8.314462618;
const massa = (e) => EL[e[0] + e.slice(1).toLowerCase()]?.massa ?? { H: 1.008 }[e] ?? 12;
// i raggi di van der Waals (Bondi 1964; H di Rowland e Taylor 1996; i metalli di Mantina e altri 2009) [a memoria], in Å
export const RAGGIO = { H: 1.10, HE: 1.40, C: 1.70, N: 1.55, O: 1.52, F: 1.47, NE: 1.54, NA: 2.27, MG: 1.73, AL: 1.84, SI: 2.10, P: 1.80, S: 1.80, CL: 1.75, AR: 1.88, K: 2.75, CA: 2.31, FE: 2.04, BR: 1.85, KR: 2.02, XE: 2.16, TI: 2.11, NI: 1.97, CU: 1.96, ZN: 2.01 };
const raggio = (e) => RAGGIO[e] ?? 1.9;

// ---------- le specie: dalla formula del modello al grafo
export const SMILES = { N2: 'N#N', O2: 'O=O', CO2: 'O=C=O', H2O: 'O', CH4: 'C', NH3: 'N', H2: '[H][H]', CO: '[C-]#[O+]', SO2: 'O=S=O', H2S: 'S', HCN: 'C#N',
  C2H6: 'CC', C2H4: 'C=C', C2H2: 'C#C', C3H8: 'CCC', N2O: 'N#[N+][O-]', O3: '[O-][O+]=O', HCl: 'Cl', CH3OH: 'CO', HCHO: 'C=O', CH2O: 'C=O', H2CO: 'C=O', CS2: 'S=C=S', COS: 'O=C=S', OCS: 'O=C=S',
  'SO42-': '[O-]S(=O)(=O)[O-]', SO4: '[O-]S(=O)(=O)[O-]', 'HSO4-': 'OS(=O)(=O)[O-]', 'HCO3-': 'OC(=O)[O-]', 'CO32-': '[O-]C(=O)[O-]', 'OH-': '[OH-]', 'H3O+': '[OH3+]', 'NO3-': '[O-][N+](=O)[O-]',
  'NH4+': '[NH4+]', H4SiO4: 'O[Si](O)(O)O', 'H3SiO4-': 'O[Si](O)(O)[O-]', 'HPO42-': 'OP(=O)([O-])[O-]', 'H2PO4-': 'OP(=O)(O)[O-]', 'B(OH)3': 'OB(O)O', 'B(OH)4-': 'O[B-](O)(O)O',
  // i soluti che la vita del luogo tiene nei pori (vita/microbioma.js luogo.pori): lo zucchero degli essudati, i prodotti della fermentazione e della scala redox
  C6H12O6: 'OC[C@H]1OC(O)[C@H](O)[C@@H](O)[C@@H]1O', 'CH3COO-': 'CC(=O)[O-]', CH3COOH: 'CC(=O)O', 'NO2-': 'N(=O)[O-]', 'HS-': '[SH-]' };
Object.assign(SMILES, SMILES_ORGANICI, SMILES_CITOPLASMA); // (le molecole della sostanza organica legata ai minerali: organica_suolo.js)
// «Na+», «Mg2+», «Cl-», «Ar», «Fe»: un atomo solo
const MONO = /^([A-Z][a-z]?)(\d?)([+-]?)$/;
const memoria = new Map();
export async function specie3D(nome) {
  if (memoria.has(nome)) return memoria.get(nome);
  const p = (async () => {
    const m = MONO.exec(nome);
    if (m && !SMILES[nome]) { const z = (m[3] === '-' ? -1 : m[3] === '+' ? 1 : 0) * (+m[2] || 1); return { nome, n: 1, b: [0, 0, 0], el: [m[1].toUpperCase()], cariche: [z], metodo: 'un atomo', chiave: nome }; }
    const sm = SMILES[nome]; if (!sm) throw new Error(`bagno: la specie «${nome}» non ha un grafo (aggiungerla a SMILES)`);
    if (sm === '[H][H]') return { nome, n: 2, b: [-0.3705, 0, 0, 0.3705, 0, 0], el: ['H', 'H'], cariche: [0, 0], metodo: 'H–H 0,741 Å (Huber e Herzberg 1979)', chiave: sm };
    const P = PRONTE[sm], c = P ? { ...P, x: Float32Array.from(P.x), y: Float32Array.from(P.y), z: Float32Array.from(P.z), cariche: Int8Array.from(P.cariche), legami: Uint32Array.from(P.legami), ordini: Uint8Array.from(P.ordini), aromatici: Uint8Array.from(P.aromatici) } : await costruisci(sm), b = []; /* (quelle già calcolate: organica_suolo_3d.js) */ let cx = 0, cy = 0, cz = 0, mt = 0;
    for (let i = 0; i < c.n; i++) { const w = massa(c.elementi[i]); cx += w * c.x[i]; cy += w * c.y[i]; cz += w * c.z[i]; mt += w; }
    for (let i = 0; i < c.n; i++) b.push(c.x[i] - cx / mt, c.y[i] - cy / mt, c.z[i] - cz / mt);
    return { nome, n: c.n, b, el: c.elementi, cariche: Array.from(c.cariche), legami: c.legami, metodo: c.metodo, chiave: c.chiave };
  })();
  memoria.set(nome, p); return p;
}
const massaSpecie = (s) => s.el.reduce((a, e) => a + massa(e), 0);

// ---------- l'equazione di stato
export const CRITICI = { // Tc (K), Pc (bar), ω — Poling, Prausnitz e O'Connell (5ª ed.) [a memoria]
  N2: [126.2, 33.98, 0.037], O2: [154.58, 50.43, 0.022], Ar: [150.86, 48.98, 0], CO2: [304.12, 73.74, 0.225], H2O: [647.14, 220.64, 0.344], CH4: [190.56, 45.99, 0.011],
  H2: [33.19, 13.13, -0.216], He: [5.19, 2.27, -0.39], Ne: [44.4, 27.6, -0.016], NH3: [405.4, 113.53, 0.257], SO2: [430.8, 78.84, 0.245], CO: [132.85, 34.94, 0.045],
  C2H6: [305.32, 48.72, 0.099], C3H8: [369.83, 42.48, 0.152], H2S: [373.4, 89.63, 0.09], HCN: [456.7, 53.9, 0.388], N2O: [309.6, 72.55, 0.165], Kr: [209.4, 55.0, 0], Xe: [289.7, 58.4, 0] };
export function zGas(specie, T, P) {
  let B = 0; for (const [s, y] of Object.entries(specie)) { const c = CRITICI[s]; if (!c) continue; const Tr = T / c[0], B0 = 0.083 - 0.422 / Tr ** 1.6, B1 = 0.139 - 0.172 / Tr ** 4.2; B += y * ((B0 + c[2] * B1) * R * c[0]) / (c[1] * 1e5); }
  return Math.min(1.5, Math.max(0.5, 1 + (B * P) / (R * T))); // (fuori da 0,5–1,5 il viriale troncato non vale più: si ferma lì)
}
export function volumeRackett(s, T) { const c = CRITICI[s]; if (!c) return null; const Tr = Math.min(T / c[0], 0.99), Zra = 0.29056 - 0.08775 * c[2]; return ((R * c[0]) / (c[1] * 1e5)) * Zra ** (1 + (1 - Tr) ** (2 / 7)); }
// i volumi molari parziali degli ossidi nei fusi silicatici a 1673 K (cm³/mol) e dV/dT (10⁻³ cm³/mol/K), Lange e Carmichael 1987 [a memoria]
export const LANGE_CARMICHAEL = { SiO2: [26.90, 0], TiO2: [23.16, 7.24], Al2O3: [37.42, 2.62], Fe2O3: [42.13, 9.09], FeO: [13.65, 2.92], MgO: [11.45, 2.62], CaO: [16.57, 2.92], Na2O: [28.78, 7.41], K2O: [45.84, 11.91] };
// → molecole (o unità di formula) per Å³, e la massa media (u)
export function densitaNumerica(fase, T, P, specie) {
  const y = fase.specie || {}, mMedia = Object.entries(y).reduce((a, [s, x]) => a + x * massaSpecie(specie[s]), 0);
  if (fase.n > 0) return { n: fase.n * 1e-30, mMedia, legge: `densità numerica data dal padre, ${fase.n.toExponential(3)} /m³` };
  if (fase.stato === 'gas') { const Z = zGas(y, T, P); return { n: (P / (Z * 1.380649e-23 * T)) * 1e-30, mMedia, Z, legge: `gas reale al secondo viriale (Pitzer–Abbott), Z = ${Z.toFixed(4)}` }; }
  if (fase.densita > 0) return { n: ((fase.densita * NA) / (mMedia * 1e-3)) * 1e-30, mMedia, legge: `densità del modello, ${fase.densita.toFixed(1)} kg/m³` };
  if (fase.ossidi) { let V = 0, M = 0; for (const [o, x] of Object.entries(fase.ossidi)) { const l = LANGE_CARMICHAEL[o]; if (l) { V += x * (l[0] + l[1] * 1e-3 * (T - 1673)); M += x * massaFormula(o); } } return { n: NA / (V * 1e24), mMedia: M, legge: 'Lange e Carmichael 1987' }; }
  if (Object.keys(y).length === 1 && /^Fe$/.test(Object.keys(y)[0])) { const rho = 7035 - 0.926 * (T - 1811); return { n: ((rho * NA) / (55.845e-3)) * 1e-30, mMedia: 55.845, legge: 'ferro fuso, Assael e altri 2006' }; }
  let V = 0; for (const [s, x] of Object.entries(y)) { const v = volumeRackett(s, T); if (!v) throw new Error(`bagno: per il liquido «${s}» non c'è densità (né del modello né di Rackett)`); V += x * v; }
  return { n: (NA / V) * 1e-30, mMedia, legge: 'Rackett (Yamada–Gunn), miscela ideale' };
}
export function formulaAtomi(f) { const o = {}; for (const m of String(f).matchAll(/([A-Z][a-z]?)(\d*)/g)) if (m[1]) o[m[1]] = (o[m[1]] || 0) + (+m[2] || 1); return o; }
const massaFormula = (f) => Object.entries(formulaAtomi(f)).reduce((a, [e, k]) => a + k * massa(e), 0);

// i conteggi interi nelle frazioni date (resti più grandi, a parità decide serie): la somma è esattamente N
export function conta(frazioni, N, s) {
  const voci = Object.entries(frazioni).filter(([, x]) => x > 0), tot = voci.reduce((a, [, x]) => a + x, 0), out = {}; let usati = 0;
  const resti = voci.map(([k, x], i) => { const e = (x / tot) * N, f = Math.floor(e); out[k] = f; usati += f; return [k, e - f + 1e-9 * s(i)]; }).sort((a, b) => b[1] - a[1]);
  for (let i = 0; i < N - usati; i++) out[resti[i][0]]++;
  return out;
}

// ---------- i cristalli: le operazioni del gruppo (chiusura dei generatori) e la cella piena
function operazione(t) {
  const parti = t.replace(/\s/g, '').toLowerCase().split(','), M = [], v = [];
  for (const p of parti) { const r = [0, 0, 0]; let k = 0; for (const m of p.matchAll(/([+-]?)(\d+(?:\/\d+)?)?([xyz])?/g)) { if (!m[0]) continue; const s = m[1] === '-' ? -1 : 1, q = m[2] ? m[2].split('/').reduce((a, b) => a / b) : 1; if (m[3]) r['xyz'.indexOf(m[3])] += s * q; else k += s * q; } M.push(r); v.push(k); }
  return { M, v };
}
const comp = (a, b) => ({ M: a.M.map((r) => [0, 1, 2].map((j) => r[0] * b.M[0][j] + r[1] * b.M[1][j] + r[2] * b.M[2][j])), v: a.M.map((r, i) => r[0] * b.v[0] + r[1] * b.v[1] + r[2] * b.v[2] + a.v[i]) });
const mod1 = (x) => { const y = x - Math.floor(x); return y < 1e-9 || y > 1 - 1e-9 ? 0 : y; };
const chiaveOp = (o) => o.M.flat().map((v) => v || 0).join(',') + '|' + o.v.map((x) => mod1(x).toFixed(4)).join(',');
export function chiudi(generatori, centratura = []) {
  const gen = [...generatori, ...centratura.map((t) => { const [a, b, c] = t.split(','); return `x+${a},y+${b},z+${c}`; })].map(operazione), id = operazione('x,y,z'), viste = new Map([[chiaveOp(id), id]]), coda = [id];
  while (coda.length) { const a = coda.pop(); for (const g of gen) { const c = comp(g, a); c.v = c.v.map(mod1); const k = chiaveOp(c); if (!viste.has(k)) { viste.set(k, c); coda.push(c); if (viste.size > 400) throw new Error('chiudi: gruppo infinito?'); } } }
  return [...viste.values()];
}
export function matriceCella([a, b, c, al, be, ga]) {
  const r = Math.PI / 180, ca = Math.cos(al * r), cb = Math.cos(be * r), cg = Math.cos(ga * r), sg = Math.sin(ga * r), v = Math.sqrt(1 - ca * ca - cb * cb - cg * cg + 2 * ca * cb * cg);
  return { A: [[a, b * cg, c * cb], [0, b * sg, (c * (ca - cb * cg)) / sg], [0, 0, (c * v) / sg]], V: a * b * c * v };
}
// gli atomi di una cella (frazionari) dalla tabella
export function cellaPiena(t) {
  const ops = chiudi(t.generatori, t.centratura), dentro = [];
  for (const [e, ...f0] of t.atomi) for (const o of ops) { const f = [0, 1, 2].map((i) => mod1(o.M[i][0] * f0[0] + o.M[i][1] * f0[1] + o.M[i][2] * f0[2] + o.v[i]));
    if (!dentro.some((q) => q.e === e && q.f.every((x, j) => { const d = Math.abs(x - f[j]); return Math.min(d, 1 - d) < 2e-3; }))) dentro.push({ e, f }); }
  return { atomi: dentro, operazioni: ops.length };
}
// il grano: la cella ripetuta, girata e spostata a caso (è un grano qualunque), tagliata sulla regione
function grano(t, reg, s, { xFe = 0 } = {}) {
  const { atomi } = cellaPiena(t), { A } = matriceCella(t.cella), q = quaternioneCaso(s(0), s(1), s(2)), off = [s(3), s(4), s(5)];
  const c0 = [0, 1, 2].map((e) => (reg[0][e] + reg[1][e]) / 2), mezzo = Math.hypot(...[0, 1, 2].map((e) => reg[1][e] - reg[0][e])) / 2 + 3;
  const col = (i) => [A[0][i], A[1][i], A[2][i]], cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], V = matriceCella(t.cella).V;
  const nMax = [0, 1, 2].map((i) => Math.ceil(mezzo / (V / Math.hypot(...cr(col((i + 1) % 3), col((i + 2) % 3))))) + 1); // (le altezze della cella)
  const out = { el: [], x: [], y: [], z: [] }, sost = t.sostituibile ? Object.entries(t.sostituibile) : []; let k = 0;
  for (let i = -nMax[0]; i <= nMax[0]; i++) for (let j = -nMax[1]; j <= nMax[1]; j++) for (let l = -nMax[2]; l <= nMax[2]; l++) for (const a of atomi) {
    const f = [a.f[0] + i - off[0], a.f[1] + j - off[1], a.f[2] + l - off[2]], p0 = [0, 1, 2].map((r) => A[r][0] * f[0] + A[r][1] * f[1] + A[r][2] * f[2]), p = ruota(q, ...p0).map((v, e) => v + c0[e]);
    if (p.some((v, e) => v < reg[0][e] || v >= reg[1][e])) continue;
    let e = a.e; for (const [da, a2] of sost) if (e === da && xFe > 0 && s(10 + k++) < xFe) e = a2; // (soluzione solida: Fe al posto di Mg nella frazione del luogo)
    out.el.push(e.toUpperCase()); out.x.push(p[0]); out.y.push(p[1]); out.z.push(p[2]);
  }
  if (t.protoni === 'Bernal-Fowler') protoniDelGhiaccio(out, s);
  return out;
}
// i protoni del ghiaccio: ogni legame O···O (≤ 3 Å) ha un protone a 0,96 Å da uno dei due ossigeni, ogni ossigeno ne tiene
// due (Bernal e Fowler 1933). Si assegnano i legami in ordine casuale all'ossigeno che ne ha meno (a parità, il caso);
// ai bordi del grano, dove mancano vicini, l'acqua si completa lungo le direzioni tetraedriche libere.
function protoniDelGhiaccio(o, s) {
  const n = o.el.length, vic = Array.from({ length: n }, () => []), leg = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const d = Math.hypot(o.x[b] - o.x[a], o.y[b] - o.y[a], o.z[b] - o.z[a]); if (d < 3.0) { leg.push([a, b]); vic[a].push(b); vic[b].push(a); } }
  const h = new Int8Array(n), ordine = leg.map((l, i) => [s(1000 + i), l]).sort((x, y) => x[0] - y[0]).map((x) => x[1]), metti = (a, dx, dy, dz) => { const d = Math.hypot(dx, dy, dz); o.el.push('H'); o.x.push(o.x[a] + (0.96 * dx) / d); o.y.push(o.y[a] + (0.96 * dy) / d); o.z.push(o.z[a] + (0.96 * dz) / d); h[a]++; };
  for (const [a, b] of ordine) { const da = a, db = b; let chi = h[da] < h[db] ? da : h[db] < h[da] ? db : s(5000 + a + b) < 0.5 ? da : db; const altro = chi === da ? db : da; if (h[chi] >= 2) { if (h[altro] >= 2) continue; chi = altro; } const al = chi === da ? db : da; metti(chi, o.x[al] - o.x[chi], o.y[al] - o.y[chi], o.z[al] - o.z[chi]); }
  for (let a = 0; a < n; a++) while (h[a] < 2) { const u = [s(9000 + 3 * a + h[a]) - 0.5, s(9001 + 3 * a + h[a]) - 0.5, s(9002 + 3 * a + h[a]) - 0.5]; metti(a, ...u); }
}
// gli atomi della composizione alla densità vera, senza sovrapposizioni (quando mancano le posizioni): corpi di un atomo
function amorfo(formula, Z, Vcella, reg, s) {
  const V = [0, 1, 2].reduce((a, e) => a * (reg[1][e] - reg[0][e]), 1), unita = (Z * V) / Vcella, totali = Object.values(formula).reduce((a, b) => a + b, 0);
  const N = Math.round(unita * totali), k = conta(formula, N, s), el = []; for (const [e, c] of Object.entries(k)) for (let i = 0; i < c; i++) el.push(e.toUpperCase());
  return el;
}

// ---------- LA SCENA
// luogo: { indirizzo, T (K), P (Pa), lato (Å), fasi: [{ nome, stato, volume, specie?, densita?, minerale?, xFe? }], coloreSopra? }
export async function bagno(luogo, { passi = 400 } = {}) {
  const { indirizzo, T, P, lato } = luogo, fasi = luogo.fasi.filter((f) => f.volume > 0), ordine = { solido: 0, liquido: 1, gas: 2 };
  fasi.sort((a, b) => ordine[a.stato] - ordine[b.stato]);
  const totV = fasi.reduce((a, f) => a + f.volume, 0); let z = 0;
  const S = { scatola: [lato, lato, lato], corpi: [], nCorpi: 0, nFissi: 0, fissi: null, raggio: null, proprietario: null, fattore: 0.72, passoGriglia: 2 * 0.72 * 2.75, fasi: [], indirizzo };
  const fissi = { el: [], x: [], y: [], z: [], m: [], fase: [], thetaD: 500 }, corpiEl = [];
  for (const f of fasi) {
    const h = (lato * f.volume) / totV, reg = [[0, 0, z], [lato, lato, z + h]], Vreg = lato * lato * h, s = serie(indirizzo, `bagno/${f.nome}`), info = { nome: f.nome, stato: f.stato, regione: reg, volume: Vreg };
    z += h; S.fasi.push(info);
    if (f.stato === 'solido') {
      const t = cellaDi(f.minerale);
      let g;
      if (t?.atomi) { g = grano(t, reg, s, f); info.struttura = `cella vera: ${t.minerale}, ${t.gruppo} (${t.fonte})`; }
      else if (t) { const el = amorfo(t.formula, t.Z, matriceCella(t.cella).V, reg, s); g = { el, x: [], y: [], z: [] }; info.struttura = `cella vera di ${t.minerale} (${t.fonte}), atomi dalla composizione: posizioni non in tabella`; info.amorfo = true; }
      else { if (!f.formula || !(f.densita > 0)) throw new Error(`bagno: il minerale «${f.minerale}» non è in tabella e non ha formula e densità`); const fo = formulaAtomi(f.formula), M = massaFormula(f.formula), Vu = (M * 1e-3) / (f.densita * NA) * 1e30;
        g = { el: amorfo(fo, 1, Vu, reg, s), x: [], y: [], z: [] }; info.struttura = `${f.minerale}: nessuna cella in tabella, atomi della formula ${f.formula} alla densità data`; info.amorfo = true; }
      info.cella = t ? { minerale: t.minerale, gruppo: t.gruppo, cella: t.cella, Z: t.Z, densita: t.densita, fonte: t.fonte } : null;
      if (info.amorfo) { // corpi di un atomo, impacchettati come un fluido denso (contatto più stretto: legami)
        for (let i = 0; i < g.el.length; i++) corpiEl.push({ specie: { nome: g.el[i], n: 1, b: [0, 0, 0], el: [g.el[i]], cariche: [0] }, reg, fase: info, s, k: i, rete: true });
        info.conteggi = conta(t?.formula || formulaAtomi(f.formula), g.el.length, s);
      } else { for (let i = 0; i < g.el.length; i++) { fissi.el.push(g.el[i]); fissi.x.push(g.x[i]); fissi.y.push(g.y[i]); fissi.z.push(g.z[i]); fissi.m.push(massa(g.el[i])); fissi.fase.push(S.fasi.length - 1); } info.atomi = g.el.length; }
      continue;
    }
    // gas e liquidi
    const sp = {}; for (const nome of Object.keys(f.specie)) sp[nome] = await specie3D(nome);
    const d = densitaNumerica(f, T, P, sp), atteso = d.n * Vreg, N = Math.round(atteso), cont = conta(f.specie, N, s);
    Object.assign(info, { densitaNumerica: d.n, legge: d.legge, molecoleAttese: atteso, conteggi: cont, massaMedia: d.mMedia, specie: Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, { chiave: v.chiave, metodo: v.metodo, atomi: v.n }])) });
    const lista = []; for (const [nome, c] of Object.entries(cont)) for (let i = 0; i < c; i++) lista.push(nome);
    const mescola = lista.map((nm, i) => [s(100000 + i), nm]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    mescola.forEach((nm, i) => corpiEl.push({ specie: sp[nm], reg, fase: info, s, k: i, gamma: f.stato === 'liquido' ? 1e-3 : 0 }));
  }
  // i corpi: posti su un reticolo della loro regione (siti in ordine mescolato), girati a caso
  const perFase = new Map(); for (const c of corpiEl) { if (!perFase.has(c.fase)) perFase.set(c.fase, []); perFase.get(c.fase).push(c); }
  let primo = 0;
  for (const [fase, lista] of perFase) {
    const reg = fase.regione, dim = [0, 1, 2].map((e) => reg[1][e] - reg[0][e]), passo = Math.cbrt((dim[0] * dim[1] * dim[2]) / lista.length), n = dim.map((x) => Math.max(1, Math.round(x / passo)));
    while (n[0] * n[1] * n[2] < lista.length) { const e = [0, 1, 2].sort((a, b) => dim[b] / n[b] - dim[a] / n[a])[0]; n[e]++; }
    const siti = []; for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let l = 0; l < n[2]; l++) siti.push([i, j, l]);
    const s = lista[0].s, scelti = siti.map((x, i) => [s(200000 + i), x]).sort((a, b) => a[0] - b[0]).slice(0, lista.length).map((x) => x[1]);
    lista.forEach((c, i) => { const sp = c.specie, b = Float64Array.from(sp.b); let r2 = 0, rag = 0; for (let a = 0; a < sp.n; a++) { const q = b[3 * a] ** 2 + b[3 * a + 1] ** 2 + b[3 * a + 2] ** 2; r2 += q; rag = Math.max(rag, Math.sqrt(q)); }
      const k = 300000 + 6 * i, cen = [0, 1, 2].map((e) => reg[0][e] + ((scelti[i][e] + 0.5 + 0.3 * (s(k + e) - 0.5)) * dim[e]) / n[e]);
      S.corpi.push({ nome: sp.nome, n: sp.n, b, el: sp.el, primo, c: cen, q: quaternioneCaso(s(k + 3), s(k + 4), s(k + 5)), r2: sp.n > 1 ? r2 / sp.n : 1, rag: Math.min(rag, 0.45 * Math.min(...dim)), regione: reg, m: massaSpecie(sp), gamma: c.gamma || 0, fase: S.fasi.indexOf(fase), rete: !!c.rete });
      primo += sp.n; });
  }
  S.nCorpi = primo; S.nFissi = fissi.el.length;
  S.fissi = { x: Float64Array.from(fissi.x), y: Float64Array.from(fissi.y), z: Float64Array.from(fissi.z), m: Float64Array.from(fissi.m), thetaD: 500 };
  const N = S.nCorpi + S.nFissi; S.raggio = new Float64Array(N); S.proprietario = new Int32Array(N); S.elementi = new Array(N); S.faseAtomo = new Int16Array(N);
  S.corpi.forEach((k, o) => { for (let i = 0; i < k.n; i++) { S.raggio[k.primo + i] = k.rete ? 0.5 : raggio(k.el[i]); S.proprietario[k.primo + i] = o; S.elementi[k.primo + i] = k.el[i]; S.faseAtomo[k.primo + i] = k.fase; } });
  for (let a = 0; a < S.nFissi; a++) { const j = S.nCorpi + a; S.raggio[j] = raggio(fissi.el[a]); S.proprietario[j] = -1 - fissi.fase[a]; S.elementi[j] = fissi.el[a]; S.faseAtomo[j] = fissi.fase[a]; }
  // (gli atomi delle reti amorfe hanno raggio di contatto 0,5 fra loro e col resto: 0,72·(0,5+0,5) = 0,72… troppo poco: lo
  //  si porta alla distanza del legame più corto, 1,6 Å, con raggio 1,11 → 0,72·2,22)
  S.corpi.forEach((k) => { if (k.rete) S.raggio[k.primo] = 1.11; });
  S.impacchettamento = impacchetta(S, { passi });
  S.X = null; S.X = coordinate(S);
  return S;
}

// ---------- le prove: composizione, densità, sovrapposizioni
export function verifica(S, luogo) {
  const out = [];
  S.fasi.forEach((f, i) => {
    if (f.stato === 'solido' && f.cella && !f.amorfo) { // la cella: formula e densità dalle posizioni
      const t = cellaDi(luogo.fasi.find((x) => x.nome === f.nome).minerale), { atomi } = cellaPiena(t), c = {}; for (const a of atomi) c[a.e] = (c[a.e] || 0) + 1;
      if (t.protoni) c.H = 2 * (c.O || 0);
      const M = Object.entries(c).reduce((a, [e, k]) => a + k * massa(e), 0), rho = M / (NA * matriceCella(t.cella).V * 1e-24);
      const Zc = Object.entries(t.formula).map(([e, k]) => (c[e] || 0) / k);
      out.push({ fase: f.nome, tipo: 'cella', densita: rho, attesa: t.densita, errDensita: rho / t.densita - 1, Z: Zc, Zatteso: t.Z, formulaGiusta: Zc.every((z) => Math.abs(z - t.Z) < 1e-6) && Object.keys(c).every((e) => e in t.formula) });
      return; }
    const att = f.molecoleAttese ?? null, cont = {}; S.corpi.forEach((k) => { if (k.fase === i) cont[k.nome] = (cont[k.nome] || 0) + 1; });
    const n = Object.values(cont).reduce((a, b) => a + b, 0), fr = luogo.fasi.find((x) => x.nome === f.nome).specie || f.conteggi || {}, tot = Object.values(fr).reduce((a, b) => a + b, 0);
    const specie = Object.entries(fr).map(([k, x]) => { const e = (x / tot) * n, v = cont[k] || 0; return { specie: k, attese: e, trovate: v, err: e >= 20 ? v / e - 1 : null, scarto: v - e }; });
    out.push({ fase: f.nome, tipo: f.stato, molecole: n, attese: att, errDensita: att ? n / att - 1 : null, specie, legge: f.legge });
  });
  return { fasi: out, ...minimoRelativo(S) };
}

// ---------- la continuità con lo zoom (eredita.js): sopra il pixel gli atomi, sotto il colore della finestra di sopra
// pixelA: quanti Å copre un pixel. Ogni atomo ha peso w = pesoDiscreto(diametro/pixel): il suo colore è w·proprio +
// (1 − w)·coloreSopra, e il fondo è coloreSopra. Quando gli atomi stanno sotto il pixel (lo strato più grande della scala
// molecolare) tutto è coloreSopra: lo stesso colore medio della finestra sopra; quando crescono, i colori propri entrano.
export function coloriContinui(S, { pixelA, coloreSopra, coloreAtomo }) {
  const N = S.nCorpi + S.nFissi, out = new Uint8Array(4 * N), og = Array.from({ length: N }, (_, a) => a);
  const { singoli, sotto, discreto, continuo } = separa(og, { grandezza: (a) => 2 * S.raggio[a], pixel: pixelA });
  const w = new Float32Array(N); for (const q of singoli) w[q.indice] = q.peso;
  for (let a = 0; a < N; a++) { const c = coloreAtomo(S.elementi[a]); for (let e = 0; e < 3; e++) out[4 * a + e] = Math.round(w[a] * c[e] + (1 - w[a]) * coloreSopra[e]); out[4 * a + 3] = 255; }
  return { colori: out, fondo: coloreSopra, discreto, continuo, sotto: sotto.length, pesoMedio: discreto / N };
}
export { pesoDiscreto };

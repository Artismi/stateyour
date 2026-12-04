// bagno_pieno.js — IL MEZZO PIENO E SENZA BORDI: il bagno molecolare (bagno.js) non più in una scatola ma in tutto lo spazio,
// generato a CELLE CUBICHE per indirizzo. L'occhio sta dentro il mezzo; si generano solo le celle che servono (vista_pieno.js
// sceglie quelle nel campo visivo e vicine) e la stessa cella, chiesta da chiunque e in qualunque ordine, è sempre uguale.
//
// LA GEOMETRIA DEL LUOGO (una funzione dello spazio, la stessa per tutte le celle, nelle coordinate globali in Å, origine nel
// punto del padre):
//   · i SOLIDI sono un reticolo continuo: ogni grano ha un seme (una griglia di passo «grano», col caso di serie), un
//     orientamento e uno scarto; un punto appartiene al grano del seme più vicino (Voronoi). Il reticolo di un grano ha le
//     stesse coordinate globali in tutte le celle: tra due celle non c'è cucitura. Il passo dei grani è quello della tessitura
//     del padre (luogo.granoM, grani.js) e il grano del punto ha l'orientamento che il padre gli dà (luogo.orientamento); ai
//     confini di grano si lascia un vuoto di 2·0,8 Å (gli atomi più vicini di 0,8 Å al piano bisettore non ci sono);
//   · i PORI (porosità φ del padre) sono sfere, una per cella di una griglia di passo poroA, col centro spostato a caso: raggio
//     rp = poroA·∛(3φ/4π), così il volume dei pori è φ. Nel poro il liquido riveste la parete (lo spessore dà la saturazione
//     del padre) e il gas sta nel mezzo: le interfacce minerale/acqua e acqua/aria;
//   · senza solido, due fluidi si dividono sul piano z = 0 (il liquido sotto); un fluido solo riempie tutto.
// LE MOLECOLE di una cella: il numero atteso è n·V (n dall'equazione di stato di bagno.js, V il volume della cella che sta in
// quella fase, misurato su una griglia 6³); il conteggio è l'intero sotto più uno con probabilità pari al resto (atteso
// esatto, nessuna periodicità); la specie si tira nelle frazioni molari. Partono da una griglia scossa della cella e si
// impacchettano alla Packmol (bagno_moto.js impacchetta) con il centro chiuso nella cella (ogni molecola appartiene alla
// cella del suo centro) e, come ostacoli fermi, gli atomi dei solidi e le molecole di partenza delle 26 celle vicine.
// L'ESCLUSIONE AI BORDI: dopo l'impacchettamento ogni cella guarda le vicine impacchettate; se due molecole si toccano sotto
// la soglia (sogliaPotatura della somma dei raggi) resta quella di priorità più alta (la priorità è un numero di serie della
// molecola). La regola è simmetrica e locale: la cella A e la cella B decidono la stessa cosa sulla stessa coppia, senza
// catene, in qualunque ordine le si generi. Il prezzo: le coppie tolte (qualche per cento vicino alle facce), misurate.
import { specie3D, densitaNumerica, formulaAtomi, matriceCella, cellaPiena, RAGGIO } from './bagno.js';
import { cellaDi } from './minerali_celle.js';
import { impacchetta, quaternioneCaso, ruota } from './bagno_moto.js';
import { serie } from '../camera/eredita.js';
import { ELEMENTI as EL } from '../camera/elementi.js';
import { BANDE, ACQUA_PURA } from '../camera/colore_acqua.js';
import { TEMPLATE_MW } from '../camera/acqua_mw.js';

// I SITI DEI LIQUIDI D'ACQUA DALL'EQUILIBRIO (PROGETTO_DINAMICA.md, regime B): invece di una griglia scossa e impacchettata
// (che non è la struttura dell'acqua: accesa la dinamica di mW la cella si scaldava a ~1700 K), i centri delle molecole di
// una fase liquida che contiene acqua sono i siti della scatola d'equilibrio di mW (acqua_mw.js: Monte Carlo a 298,15 K,
// Molinero e Moore 2009), ripetuta in tutto lo spazio come un reticolo (continua fra le celle, senza cuciture), con uno
// scarto del luogo e scalata alla densità della fase (lato·∛(n_scatola/n)). La specie di ogni sito si tira nelle frazioni
// molari come prima: gli ioni prendono un sito d'acqua. LIMITE: la scatola si ripete ogni ~3 nm (scalata).
const SITI_MW = (() => { const T = TEMPLATE_MW, L = T.latoNm * 10, b = typeof Buffer !== 'undefined' ? Uint8Array.from(Buffer.from(T.posizioni, 'base64')) : Uint8Array.from(atob(T.posizioni), (c) => c.charCodeAt(0));
  const q = new Int16Array(b.buffer); return { L, n: T.N / L ** 3, f: Float64Array.from(q, (v) => (v + 32768) / 65536) }; })();
const conAcqua = (F) => F.stato === 'liquido' && F.specie?.some((x) => x.nome === 'H2O');
function sitiAcqua(M, f, b0, b1) {
  const F = M.fasi[f], Lt = SITI_MW.L * Math.cbrt(SITI_MW.n / F.n), s = serie(M.indirizzo, `pieno/acqua ${f}`), o = [s(0) * Lt, s(1) * Lt, s(2) * Lt], siti = [], N = SITI_MW.f.length / 3;
  const t0 = [0, 1, 2].map((e) => Math.floor((b0[e] - o[e]) / Lt)), t1 = [0, 1, 2].map((e) => Math.floor((b1[e] - o[e]) / Lt));
  for (let c = t0[2]; c <= t1[2]; c++) for (let b = t0[1]; b <= t1[1]; b++) for (let a = t0[0]; a <= t1[0]; a++) for (let m = 0; m < N; m++) {
    const p = [o[0] + (a + SITI_MW.f[3 * m]) * Lt, o[1] + (b + SITI_MW.f[3 * m + 1]) * Lt, o[2] + (c + SITI_MW.f[3 * m + 2]) * Lt];
    if (p[0] >= b0[0] && p[0] < b1[0] && p[1] >= b0[1] && p[1] < b1[1] && p[2] >= b0[2] && p[2] < b1[2] && faseIn(M, ...p) === f) siti.push(p); }
  return siti;
}

const NA = 6.02214076e23;
const massa = (e) => EL[e[0] + e.slice(1).toLowerCase()]?.massa ?? { H: 1.008 }[e] ?? 12;
const raggioDi = (e) => RAGGIO[e] ?? 1.9;
// LE IMPOSTAZIONI (dichiarate, a mano): il tetto di atomi disegnati, la grandezza delle celle, i passi dell'impacchettamento
export const IMPOSTAZIONI = {
  tettoAtomi: 250000, // atomi disegnati al più (sfere impostore istanziate): l'orizzonte della profondità si ferma lì
  atomiPerCella: 700, // la cella si sceglie perché ne contenga tanti (lato tra 12 e 300 Å)
  celleMassime: 1200, // celle caricate al più (conta nei gas, dove gli atomi sono pochi)
  raggioMoto: 30, // Å: le molecole entro questo raggio dal punto guardato si muovono (rampa liscia fino a 0,6 di esso)
  sovracampiona: 1.5, // la tela interna è più fitta dei pixel del dispositivo di tanto: poi la media per area (niente scintillio)
  fattore: 0.72, sogliaPotatura: 0.62, passiImpacchetta: 60,
  poroA: 400, granoA: 1e4, // (A MANO, dichiarato: i pori di 40 nm; il grano di 1 µm se il padre non dà la sua tessitura)
};

// ---------- algebra piccola
const inversa = (A) => { const [a, b, c] = A[0], [d, e, f] = A[1], [g, h, i] = A[2], D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  return [[(e * i - f * h) / D, (c * h - b * i) / D, (b * f - c * e) / D], [(f * g - d * i) / D, (a * i - c * g) / D, (c * d - a * f) / D], [(d * h - e * g) / D, (b * g - a * h) / D, (a * e - b * d) / D]]; };
const matriceQ = (q) => { const [w, x, y, z] = q; return [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]]; };
const chiave = (i, j, k) => `${i},${j},${k}`;

// ---------- 1. il mezzo dal luogo (bagno_luogo.js)
export async function preparaMezzo(luogo, opz = {}) {
  const I = { ...IMPOSTAZIONI, ...opz }, { indirizzo, T, P } = luogo, fasi = [];
  for (const f of luogo.fasi.filter((x) => x.volume > 0)) {
    const x = { nome: f.nome, stato: f.stato, volume: f.volume }, t = f.stato === 'solido' ? cellaDi(f.minerale) : null;
    if (t?.atomi) { const { A, V } = matriceCella(t.cella), at = cellaPiena(t).atomi.map((a) => ({ e: a.e.toUpperCase(), f: a.f })), gh = t.protoni === 'Bernal-Fowler';
      x.reticolo = { atomi: at, A, Ainv: inversa(A), ghiaccio: gh }; x.atomiPerA3 = (at.length * (gh ? 3 : 1)) / V; x.struttura = `cella vera: ${t.minerale}, ${t.gruppo} (${t.fonte})`;
      x.composizione = {}; for (const a of at) x.composizione[a.e] = (x.composizione[a.e] || 0) + 1 / V; if (gh) x.composizione.H = 2 * x.composizione.O; }
    else if (f.stato === 'solido') { // senza posizioni: gli atomi della composizione alla densità vera, come un fluido denso di corpi di un atomo (bagno.js)
      const fo = t ? t.formula : formulaAtomi(f.formula), tot = Object.values(fo).reduce((a, b) => a + b, 0), M = Object.entries(fo).reduce((a, [e, k]) => a + k * massa(e.toUpperCase()), 0);
      const Vu = t ? matriceCella(t.cella).V / t.Z : ((M * 1e-3) / (f.densita * NA)) * 1e30; x.n = tot / Vu; x.rete = true;
      x.specie = Object.entries(fo).map(([e, k]) => ({ nome: e, y: k / tot, sp: { nome: e, n: 1, b: [0, 0, 0], el: [e.toUpperCase()] } })); x.struttura = `${f.minerale}: atomi della composizione alla densità vera (posizioni non in tabella)`; }
    else { const sp = {}; for (const nome of Object.keys(f.specie)) if (f.specie[nome] > 0) sp[nome] = await specie3D(nome);
      const d = densitaNumerica(f, T, P, sp), tot = Object.keys(sp).reduce((a, k) => a + f.specie[k], 0); x.n = d.n; x.legge = d.legge;
      x.specie = Object.keys(sp).map((nome) => ({ nome, y: f.specie[nome] / tot, sp: sp[nome] })); }
    if (x.specie) { let c = 0; for (const s of x.specie) { c += s.y; s.cum = c; s.m = s.sp.el.reduce((a, e) => a + massa(e), 0); }
      x.atomiPerA3 = x.n * x.specie.reduce((a, s) => a + s.y * s.sp.n, 0); x.composizione = {}; for (const s of x.specie) for (const e of s.sp.el) x.composizione[e] = (x.composizione[e] || 0) + x.n * s.y; }
    fasi.push(x);
  }
  const solido = fasi.findIndex((f) => f.reticolo || (f.stato === 'solido')), tot = fasi.reduce((a, f) => a + f.volume, 0);
  const fluidi = fasi.map((_, i) => i).filter((i) => i !== solido).sort((a, b) => (fasi[a].stato === 'liquido' ? 0 : 1) - (fasi[b].stato === 'liquido' ? 0 : 1));
  const phi = solido >= 0 ? 1 - fasi[solido].volume / tot : 1, vF = fluidi.reduce((a, i) => a + fasi[i].volume, 0), sat = vF > 0 ? fluidi.filter((i) => fasi[i].stato === 'liquido').reduce((a, i) => a + fasi[i].volume, 0) / vF : 0;
  const rho = fasi.reduce((a, f) => a + (f.volume / tot) * f.atomiPerA3, 0), L = Math.max(12, Math.min(300, Math.cbrt(I.atomiPerCella / Math.max(rho, 1e-12))));
  const rp = solido >= 0 && phi > 0 && fluidi.length ? I.poroA * Math.cbrt((3 * Math.min(phi, 0.5)) / (4 * Math.PI)) : 0;
  const M = { luogo, I, indirizzo, T, P, fasi, solido, fluidi, phi, sat, rho, L, rp, rw: rp * Math.cbrt(Math.max(0, 1 - sat)), Lp: I.poroA, Lg: luogo.granoM > 0 ? Math.max(200, luogo.granoM * 1e10) : I.granoA,
    pori: new Map(), grani: new Map(), iniziali: new Map(), rilassate: new Map(), finite: new Map() };
  // il grano del punto ha l'orientamento del padre (una rotazione attorno alla verticale della vista, z)
  if (solido >= 0) M.granoOrigine = semeVicino(M, 0, 0, 0).k;
  return M;
}
// la densità media di atomi (per Å³) e il lato della cella, per chi sceglie le celle
export const descrivi = (M) => ({ L: M.L, rho: M.rho, phi: M.phi, sat: M.sat, rp: M.rp, fasi: M.fasi.map((f) => ({ nome: f.nome, stato: f.stato, legge: f.legge, struttura: f.struttura, n: f.n })) });

// ---------- 2. la geometria: pori, grani, fasi
function poro(M, a, b, c) {
  const k = chiave(a, b, c); let p = M.pori.get(k); if (p) return p;
  const s = serie(M.indirizzo, `pieno/poro ${k}`); p = [(a + 0.5 + 0.5 * (s(0) - 0.5)) * M.Lp, (b + 0.5 + 0.5 * (s(1) - 0.5)) * M.Lp, (c + 0.5 + 0.5 * (s(2) - 0.5)) * M.Lp];
  if (M.pori.size > 50000) M.pori.clear(); M.pori.set(k, p); return p;
}
// la distanza dal centro del poro più vicino
export function distanzaPoro(M, x, y, z) {
  const a = Math.floor(x / M.Lp), b = Math.floor(y / M.Lp), c = Math.floor(z / M.Lp); let d = Infinity;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) { const p = poro(M, a + i, b + j, c + l), q = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2; if (q < d) d = q; }
  return Math.sqrt(d);
}
export function faseIn(M, x, y, z) {
  if (M.solido < 0) return M.fluidi.length > 1 ? (z < 0 ? M.fluidi[0] : M.fluidi[1]) : M.fluidi[0];
  if (!(M.rp > 0)) return M.solido;
  const d = distanzaPoro(M, x, y, z); if (d >= M.rp) return M.solido;
  return M.fluidi.length > 1 && d < M.rw ? M.fluidi[1] : M.fluidi[0];
}
function grano(M, a, b, c) {
  const k = chiave(a, b, c); let g = M.grani.get(k); if (g) return g;
  const s = serie(M.indirizzo, `pieno/grano ${k}`), L = M.Lg, th = M.luogo.orientamento;
  const q = k === M.granoOrigine && th != null ? [Math.cos(th / 2), 0, 0, Math.sin(th / 2)] : quaternioneCaso(s(0), s(1), s(2));
  g = { k, seme: [(a + 0.5 + 0.8 * (s(3) - 0.5)) * L, (b + 0.5 + 0.8 * (s(4) - 0.5)) * L, (c + 0.5 + 0.8 * (s(5) - 0.5)) * L], R: matriceQ(q), off: [s(6), s(7), s(8)], ijk: [a, b, c], s };
  if (M.grani.size > 20000) M.grani.clear(); M.grani.set(k, g); return g;
}
function semeVicino(M, x, y, z) {
  const L = M.Lg, a = Math.floor(x / L), b = Math.floor(y / L), c = Math.floor(z / L); let m = Infinity, best = null;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) { const g = grano(M, a + i, b + j, c + l), d = (g.seme[0] - x) ** 2 + (g.seme[1] - y) ** 2 + (g.seme[2] - z) ** 2; if (d < m) { m = d; best = g; } }
  return best;
}

// ---------- 3. gli atomi del reticolo in una scatola (coordinate globali)
const MARGINE_GRANO = 0.8;
export function atomiReticolo(M, b0, b1, { conIdrogeni = true } = {}) {
  const F = M.fasi[M.solido], R = F.reticolo, out = { el: [], x: [], y: [], z: [] };
  const cand = new Map(); for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) for (let l = 0; l <= 2; l++) { const g = semeVicino(M, b0[0] + ((b1[0] - b0[0]) * i) / 2, b0[1] + ((b1[1] - b0[1]) * j) / 2, b0[2] + ((b1[2] - b0[2]) * l) / 2); cand.set(g.k, g); }
  const centro = [0, 1, 2].map((e) => (b0[e] + b1[e]) / 2), mezzaDiag = Math.hypot(b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]) / 2;
  for (const G of cand.values()) {
    // i semi che possono tagliare la scatola (il piano bisettore passa entro mezza diagonale dal centro)
    const altri = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let l = -1; l <= 1; l++) { if (!i && !j && !l) continue; const H = grano(M, G.ijk[0] + i, G.ijk[1] + j, G.ijk[2] + l), n = [0, 1, 2].map((e) => H.seme[e] - G.seme[e]), nn = Math.hypot(...n);
      const m = [0, 1, 2].map((e) => (H.seme[e] + G.seme[e]) / 2), dist = ((centro[0] - m[0]) * n[0] + (centro[1] - m[1]) * n[1] + (centro[2] - m[2]) * n[2]) / nn; if (dist > -mezzaDiag - MARGINE_GRANO) altri.push({ n: n.map((v) => v / nn), m }); }
    if (altri.some((h) => ((centro[0] - h.m[0]) * h.n[0] + (centro[1] - h.m[1]) * h.n[1] + (centro[2] - h.m[2]) * h.n[2]) > mezzaDiag + MARGINE_GRANO)) continue; // (la scatola sta tutta in un altro grano)
    const Rg = G.R, fr = (p) => { const d = [0, 1, 2].map((e) => p[e] - G.seme[e]), l = [0, 1, 2].map((r) => Rg[0][r] * d[0] + Rg[1][r] * d[1] + Rg[2][r] * d[2]); return [0, 1, 2].map((r) => R.Ainv[r][0] * l[0] + R.Ainv[r][1] * l[1] + R.Ainv[r][2] * l[2] + G.off[r]); };
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let c = 0; c < 8; c++) { const f = fr([c & 1 ? b1[0] : b0[0], c & 2 ? b1[1] : b0[1], c & 4 ? b1[2] : b0[2]]); for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], f[e]); hi[e] = Math.max(hi[e], f[e]); } }
    const O = []; // (gli ossigeni del ghiaccio, per i protoni)
    for (let n0 = Math.floor(lo[0]) - 1; n0 <= Math.ceil(hi[0]); n0++) for (let n1 = Math.floor(lo[1]) - 1; n1 <= Math.ceil(hi[1]); n1++) for (let n2 = Math.floor(lo[2]) - 1; n2 <= Math.ceil(hi[2]); n2++) for (let a = 0; a < R.atomi.length; a++) {
      const at = R.atomi[a], f = [at.f[0] + n0 - G.off[0], at.f[1] + n1 - G.off[1], at.f[2] + n2 - G.off[2]], l = [0, 1, 2].map((r) => R.A[r][0] * f[0] + R.A[r][1] * f[1] + R.A[r][2] * f[2]);
      const p = [0, 1, 2].map((r) => Rg[r][0] * l[0] + Rg[r][1] * l[1] + Rg[r][2] * l[2] + G.seme[r]);
      if (p[0] < b0[0] || p[0] >= b1[0] || p[1] < b0[1] || p[1] >= b1[1] || p[2] < b0[2] || p[2] >= b1[2]) continue;
      if (altri.some((h) => (p[0] - h.m[0]) * h.n[0] + (p[1] - h.m[1]) * h.n[1] + (p[2] - h.m[2]) * h.n[2] > -MARGINE_GRANO)) continue; // (fuori dal grano, o a meno di 0,8 Å dal confine)
      if (M.rp > 0 && distanzaPoro(M, p[0], p[1], p[2]) < M.rp) continue; // (il poro)
      out.el.push(at.e); out.x.push(p[0]); out.y.push(p[1]); out.z.push(p[2]); if (R.ghiaccio && at.e === 'O') O.push({ p, id: ((n0 * 4099 + n1) * 4099 + n2) * 64 + a });
    }
    // I PROTONI DEL GHIACCIO, cella per cella: due dei quattro legami O···O di ogni ossigeno, scelti con la serie del grano.
    // (Le regole di Bernal e Fowler chiederebbero un'assegnazione globale: qui ogni ossigeno sceglie da sé, e un legame su
    // quattro circa ha due protoni o nessuno. Dichiarato.)
    if (R.ghiaccio && conIdrogeni && O.length) { const vic = atomiReticolo(M, b0.map((v) => v - 3.2), b1.map((v) => v + 3.2), { conIdrogeni: false });
      for (const o of O) { const leg = []; for (let q = 0; q < vic.el.length; q++) { const d = [vic.x[q] - o.p[0], vic.y[q] - o.p[1], vic.z[q] - o.p[2]], r = Math.hypot(...d); if (r > 2 && r < 3.0) leg.push(d.map((v) => v / r)); }
        leg.map((d, i) => [G.s(1e6 + 5 * (o.id % 2e8) + i), d]).sort((u, v) => u[0] - v[0]).slice(0, 2).forEach(([, d]) => { out.el.push('H'); out.x.push(o.p[0] + 0.96 * d[0]); out.y.push(o.p[1] + 0.96 * d[1]); out.z.push(o.p[2] + 0.96 * d[2]); }); } }
  }
  return out;
}

// ---------- 4. la cella: di partenza, impacchettata, finita
const caselle = (M, i, j, k) => [[i * M.L, j * M.L, k * M.L], [(i + 1) * M.L, (j + 1) * M.L, (k + 1) * M.L]];
export function cellaIniziale(M, i, j, k) {
  const ch = chiave(i, j, k); if (M.iniziali.has(ch)) return M.iniziali.get(ch);
  const [b0, b1] = caselle(M, i, j, k), L = M.L, s = serie(M.indirizzo, `pieno/cella ${ch}`), C = { ch, i, j, k, mol: [], solidi: M.solido >= 0 && M.fasi[M.solido].reticolo ? atomiReticolo(M, b0, b1) : null };
  // le fasi fatte di corpi (fluidi, e i solidi senza posizioni): il volume di ognuna nella cella, su una griglia 6³
  const conta = new Map(), G = 6; for (let a = 0; a < G; a++) for (let b = 0; b < G; b++) for (let c = 0; c < G; c++) { const f = faseIn(M, b0[0] + ((a + 0.5) * L) / G, b0[1] + ((b + 0.5) * L) / G, b0[2] + ((c + 0.5) * L) / G); conta.set(f, (conta.get(f) || 0) + 1); }
  let tiro = 100;
  for (const [f, nc] of conta) { const F = M.fasi[f]; if (!F.specie) continue;
    if (conAcqua(F)) { const siti = sitiAcqua(M, f, b0, b1); // (il numero è quello dei siti: in media n·V esatto)
      for (const p of siti) { const u = s(2e6 + tiro), sp = F.specie.find((x) => u < x.cum) || F.specie[F.specie.length - 1];
        C.mol.push({ fase: f, sp: sp.sp, c: p, q: quaternioneCaso(s(3e6 + 3 * tiro), s(3e6 + 3 * tiro + 1), s(3e6 + 3 * tiro + 2)), m: sp.m, rete: !!F.rete, pr: s(4e6 + tiro) }); tiro++; }
      C.attese = (C.attese || 0) + F.n * L ** 3 * (nc / G ** 3); continue; }
    const E = F.n * L ** 3 * (nc / G ** 3), N = Math.floor(E) + (s(10 + f) < E - Math.floor(E) ? 1 : 0), m = Math.max(1, Math.ceil(Math.cbrt(F.n * L ** 3) * 1.08)), passo = L / m;
    const siti = []; for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) for (let c = 0; c < m; c++) { const r = 3 * (siti.length + 1) + 1000 * f, p = [b0[0] + (a + 0.5 + 0.6 * (s(r) - 0.5)) * passo, b0[1] + (b + 0.5 + 0.6 * (s(r + 1) - 0.5)) * passo, b0[2] + (c + 0.5 + 0.6 * (s(r + 2) - 0.5)) * passo];
      if (faseIn(M, ...p) === f) siti.push(p); }
    const ordine = siti.map((p, q) => [s(5e5 + 1000 * f + q), p]).sort((u, v) => u[0] - v[0]);
    for (let q = 0; q < Math.min(N, ordine.length); q++) { const u = s(2e6 + tiro), sp = F.specie.find((x) => u < x.cum) || F.specie[F.specie.length - 1];
      C.mol.push({ fase: f, sp: sp.sp, c: ordine[q][1].slice(), q: quaternioneCaso(s(3e6 + 3 * tiro), s(3e6 + 3 * tiro + 1), s(3e6 + 3 * tiro + 2)), m: sp.m, rete: !!F.rete, pr: s(4e6 + tiro) }); tiro++; }
    C.attese = (C.attese || 0) + E;
  }
  if (M.iniziali.size > 4000) M.iniziali.clear(); M.iniziali.set(ch, C); return C;
}
const atomiDi = (m, f) => { for (let a = 0; a < m.sp.n; a++) { const p = ruota(m.q, m.sp.b[3 * a], m.sp.b[3 * a + 1], m.sp.b[3 * a + 2]); f(m.c[0] + p[0], m.c[1] + p[1], m.c[2] + p[2], m.rete ? 1.11 : raggioDi(m.sp.el[a]), a); } };
const VICINE = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a || b || c) VICINE.push([a, b, c]);
export function cellaRilassata(M, i, j, k) {
  const ch = chiave(i, j, k); if (M.rilassate.has(ch)) return M.rilassate.get(ch);
  const C0 = cellaIniziale(M, i, j, k), C = { ...C0, mol: C0.mol.map((m) => ({ ...m, c: m.c.slice(), q: m.q.slice() })) };
  if (C.mol.length) {
    const g = 4, L = M.L, o = [i * L - g, j * L - g, k * L - g], dentro = (x, y, z) => x >= o[0] && x < o[0] + L + 2 * g && y >= o[1] && y < o[1] + L + 2 * g && z >= o[2] && z < o[2] + L + 2 * g;
    const fx = [], fy = [], fz = [], fr = [];
    const fisso = (x, y, z, r) => { if (dentro(x, y, z)) { fx.push(x - o[0]); fy.push(y - o[1]); fz.push(z - o[2]); fr.push(r); } };
    for (const [a, b, c] of [[0, 0, 0], ...VICINE]) { const V = cellaIniziale(M, i + a, j + b, k + c);
      if (V.solidi) for (let q = 0; q < V.solidi.el.length; q++) fisso(V.solidi.x[q], V.solidi.y[q], V.solidi.z[q], raggioDi(V.solidi.el[q]));
      if (a || b || c) for (const m of V.mol) atomiDi(m, (x, y, z, r) => fisso(x, y, z, r)); }
    const S = { scatola: [L + 2 * g, L + 2 * g, L + 2 * g], corpi: [], fattore: M.I.fattore, passoGriglia: 2 * 0.72 * 2.75 }; let primo = 0;
    const reg = [[g, g, g], [g + L, g + L, g + L]];
    for (const m of C.mol) { const b = Float64Array.from(m.sp.b); let r2 = 0; for (let a = 0; a < m.sp.n; a++) r2 += b[3 * a] ** 2 + b[3 * a + 1] ** 2 + b[3 * a + 2] ** 2;
      S.corpi.push({ n: m.sp.n, b, el: m.sp.el, primo, c: [m.c[0] - o[0], m.c[1] - o[1], m.c[2] - o[2]], q: m.q, r2: m.sp.n > 1 ? r2 / m.sp.n : 1, rag: 0, regione: reg, m: m.m, rete: m.rete }); primo += m.sp.n; }
    S.nCorpi = primo; S.nFissi = fx.length; S.fissi = { x: Float64Array.from(fx), y: Float64Array.from(fy), z: Float64Array.from(fz) };
    const N = S.nCorpi + S.nFissi; S.raggio = new Float64Array(N); S.proprietario = new Int32Array(N);
    S.corpi.forEach((kk, q) => { for (let a = 0; a < kk.n; a++) { S.raggio[kk.primo + a] = kk.rete ? 1.11 : raggioDi(kk.el[a]); S.proprietario[kk.primo + a] = q; } });
    for (let a = 0; a < S.nFissi; a++) { S.raggio[S.nCorpi + a] = fr[a]; S.proprietario[S.nCorpi + a] = -1; }
    C.impacchettamento = impacchetta(S, { passi: M.I.passiImpacchetta });
    S.corpi.forEach((kk, q) => { C.mol[q].c = [kk.c[0] + o[0], kk.c[1] + o[1], kk.c[2] + o[2]]; C.mol[q].q = kk.q; });
  }
  if (M.rilassate.size > 3000) M.rilassate.clear(); M.rilassate.set(ch, C); return C;
}
// la cella finita: le molecole impacchettate meno quelle che perdono una coppia ai bordi (la regola della priorità), più il solido.
// → { ch, i, j, k, n, pos (Float32 3n, Å), el, raggio, fase (Uint8), corpo (Int32: −1 il solido), corpi: [{ primo, n, c, q, b, m, fase, rete }], tolte }
export function cella(M, i, j, k) {
  const ch = chiave(i, j, k); if (M.finite.has(ch)) return M.finite.get(ch);
  const C = cellaRilassata(M, i, j, k), L = M.L, h = 3.2, b0 = [i * L - h, j * L - h, k * L - h], b1 = [(i + 1) * L + h, (j + 1) * L + h, (k + 1) * L + h];
  // gli atomi attorno (molecole impacchettate delle vicine e il solido), in una griglia di passo 3,2 Å
  const griglia = new Map(), gk = (x, y, z) => `${Math.floor(x / h)},${Math.floor(y / h)},${Math.floor(z / h)}`, metti = (x, y, z, r, pr, chi) => { if (x < b0[0] || x >= b1[0] || y < b0[1] || y >= b1[1] || z < b0[2] || z >= b1[2]) return; const q = gk(x, y, z); let l = griglia.get(q); if (!l) griglia.set(q, (l = [])); l.push([x, y, z, r, pr, chi]); };
  for (const [a, b, c] of [[0, 0, 0], ...VICINE]) { const V = cellaRilassata(M, i + a, j + b, k + c);
    if (V.solidi) for (let q = 0; q < V.solidi.el.length; q++) metti(V.solidi.x[q], V.solidi.y[q], V.solidi.z[q], raggioDi(V.solidi.el[q]), Infinity, -1);
    V.mol.forEach((m, q) => atomiDi(m, (x, y, z, r) => metti(x, y, z, r, m.pr, a || b || c ? -2 : q))); }
  const tieni = C.mol.map((m, q) => { let ok = true;
    atomiDi(m, (x, y, z, r) => { if (!ok) return; const a0 = Math.floor(x / h), b0_ = Math.floor(y / h), c0 = Math.floor(z / h);
      for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) for (let c = -1; c <= 1 && ok; c++) { const l = griglia.get(`${a0 + a},${b0_ + b},${c0 + c}`); if (!l) continue;
        for (const e of l) { if (e[5] === q) continue; const d2 = (e[0] - x) ** 2 + (e[1] - y) ** 2 + (e[2] - z) ** 2, s = M.I.sogliaPotatura * (r + e[3]); if (d2 < s * s && e[4] > m.pr) { ok = false; break; } } } });
    return ok; });
  const mol = C.mol.filter((_, q) => tieni[q]), nS = C.solidi ? C.solidi.el.length : 0; let n = nS; for (const m of mol) n += m.sp.n;
  const out = { ch, i, j, k, n, pos: new Float32Array(3 * n), el: new Array(n), raggio: new Float32Array(n), fase: new Uint8Array(n), corpo: new Int32Array(n), corpi: [], tolte: C.mol.length - mol.length, molecole: mol.length, attese: C.attese || 0 };
  let a = 0; mol.forEach((m, q) => { out.corpi.push({ primo: a, n: m.sp.n, c: m.c, q: m.q, b: Array.from(m.sp.b), m: m.m, fase: m.fase, rete: m.rete });
    atomiDi(m, (x, y, z, r, t) => { out.pos[3 * a] = x; out.pos[3 * a + 1] = y; out.pos[3 * a + 2] = z; out.el[a] = m.sp.el[t]; out.raggio[a] = m.rete ? raggioDi(m.sp.el[t]) : r; out.fase[a] = m.fase; out.corpo[a] = q; a++; }); });
  for (let q = 0; q < nS; q++, a++) { out.pos[3 * a] = C.solidi.x[q]; out.pos[3 * a + 1] = C.solidi.y[q]; out.pos[3 * a + 2] = C.solidi.z[q]; out.el[a] = C.solidi.el[q]; out.raggio[a] = raggioDi(C.solidi.el[q]); out.fase[a] = M.solido; out.corpo[a] = -1; }
  if (M.finite.size > 2000) M.finite.clear(); M.finite.set(ch, out); return out;
}

// ---------- 5. IL COLORE DALL'OTTICA DEL MATERIALE DI SOPRA
// Il colore di un atomo non è quello convenzionale (CPK): è la parte che quell'atomo ha nel colore del materiale visto da
// lontano, la finestra di sopra (coloreSopra, sRGB). Da lontano ogni pixel vede l'atomo più vicino, e la parte di pixel di
// ogni elemento è la sua sezione: nₑ·rₑ² (n per Å³ nella sua fase, pesato col volume della fase). L'ASSORBIMENTO SI RIPARTISCE
// SUGLI ATOMI CHE LO CAUSANO: il ferro (Fe³⁺/Fe²⁺: il trasferimento di carica O→Fe assorbe il blu e il verde, Sherman e Waite
// 1985 [a memoria]: per questo l'ematite è rossa), il manganese, il rame, il nichel, il cromo; nell'acqua l'O–H (sull'ossigeno, e per 0,4 sull'idrogeno: A MANO, dichiarato), il cui
// spettro è quello di colore_acqua.js (Pope e Fry 1997, ACQUA_PURA) a 650, 550 e 450 nm. Gli altri atomi diffondono senza
// assorbire. Colore grezzo per canale: 1 − α·aₑ (α = 0,7, A MANO: quanto il colore si concentra sugli assorbitori); poi un
// guadagno per canale, in luce lineare, rende la media pesata ESATTAMENTE quella della finestra di sopra (se un canale satura,
// il resto si ridistribuisce sugli altri). Così la media vista da lontano è il colore di sopra, per costruzione.
const bandaA = (l) => { const x = (l - BANDE[0]) / (BANDE[1] - BANDE[0]), i = Math.min(BANDE.length - 2, Math.floor(x)); return ACQUA_PURA[i] + (x - i) * (ACQUA_PURA[i + 1] - ACQUA_PURA[i]); };
const ACQUA_RGB = (() => { const a = [650, 550, 450].map(bandaA), m = Math.max(...a); return a.map((v) => v / m); })();
export const ASSORBE = { FE: [0.12, 0.62, 0.92], MN: [0.3, 0.6, 0.45], CU: [0.75, 0.25, 0.35], NI: [0.45, 0.2, 0.5], CR: [0.5, 0.2, 0.6], TI: [0.1, 0.15, 0.35], S: [0.0, 0.05, 0.4] };
export const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const srgb = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
export function tavolozzaOttica(M, coloreSopra) {
  const voci = [], tot = M.fasi.reduce((a, f) => a + f.volume, 0);
  M.fasi.forEach((F, f) => { const acqua = F.specie?.some((s) => s.nome === 'H2O');
    for (const [e, n] of Object.entries(F.composizione || {})) { const E = e.toUpperCase(), a = acqua && E === 'O' ? ACQUA_RGB : acqua && E === 'H' ? ACQUA_RGB.map((v) => 0.4 * v) : ASSORBE[E] || [0, 0, 0];
      voci.push({ chiave: `${f}|${E}`, w: (F.volume / tot) * n * raggioDi(E) ** 2, c: a.map((v) => 1 - 0.7 * v) }); } });
  const W = voci.reduce((a, v) => a + v.w, 0) || 1, meta = coloreSopra.map(lin), out = {};
  for (let ch = 0; ch < 3; ch++) { let liberi = voci.slice(), resto = meta[ch] * W;
    for (let giro = 0; giro < 6 && liberi.length; giro++) { const s = liberi.reduce((a, v) => a + v.w * v.c[ch], 0), g = s > 0 ? resto / s : 0, pieni = liberi.filter((v) => v.c[ch] * g > 1);
      if (!pieni.length) { for (const v of liberi) v[ch] = v.c[ch] * g; break; } for (const v of pieni) { v[ch] = 1; resto -= v.w; } liberi = liberi.filter((v) => !pieni.includes(v)); } }
  for (const v of voci) out[v.chiave] = [0, 1, 2].map((ch) => Math.round(srgb(v[ch] ?? 0)));
  const media = [0, 1, 2].map((ch) => srgb(voci.reduce((a, v) => a + v.w * lin(out[v.chiave][ch]), 0) / W));
  return { colori: out, media, sopra: coloreSopra };
}
// la differenza percepita (CIE ΔE 1976 in L*a*b*, D65) tra due colori sRGB 0–255
export function deltaE(c1, c2) {
  const lab = (c) => { const [r, g, b] = c.map(lin), X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116); return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))]; };
  const a = lab(c1), b = lab(c2); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

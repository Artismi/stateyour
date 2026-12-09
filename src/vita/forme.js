// forme.js — ORGANISMI IN 3D: cellule, sviluppo, specializzazione, moto ed evoluzione. Dossier: research_notes/Vita/10_forme_evolutive.md.
//
// Nessuna forma, comportamento o fitness scritti: solo leggi (Stokes, diffusione, assorbimento di Berg e Purcell con tetto
// di trasporto, mantenimento e costo di costruzione di P5) e una GRN generica in ogni cella (g′ = tanh(W·[g, ingressi, 1])).
// La cella legge due morfogeni emessi dal corpo (campo schermato e^{−r/λ}/r), il carbonio locale, la sua esposizione. Si DIVIDE
// per legge fisica quando ha carbonio ed energia (Gánti, P4); i geni decidono se la figlia aderisce (corpo) o parte (nuovo
// organismo), il verso della divisione, la spinta del flagello, l'emissione, il distacco. Il figlio eredita il genoma con
// mutazioni dalla serie dell'indirizzo. Carbonio conservato fra campo, corpi, riserve e CO₂. Nessun Math.random.
import { serie } from '../camera/eredita.js';
import { mantenimento, dissipazione } from './organismi.js';
import { grafo, stazionario } from './trasporto.js';
import { ossigenoSciolto } from './ecosistemi.js';
import { D_O2 } from './profili.js';

export const RESA_ANAEROBICA = 16; // ~32 ATP per glucosio con O₂ contro ~2 per fermentazione (Stryer [R]): costo ×16 senza O₂

export const TE = 0.1; // efficienza del passaggio di carbonio al predatore (Pauly e Christensen 1995, come in P8)
export const FISICA = Object.freeze({
  mu: 8.9e-4, // Pa·s, acqua a 25 °C
  F: 0.57e-12, // N, spinta di un flagello (Chattopadhyay et al. 2006)
  eta: 0.01, // efficienza della propulsione (Purcell 1997)
  D: 6.7e-10, // m²/s, glucosio in acqua
  qc: 100e-15 / 12.011, // C-mol per cella (100 fg C, P5)
  a: Math.cbrt((3 * (100e-15 / 0.2e-12) * 1e-18) / (4 * Math.PI)), // m: 100 fg C a 0,2 pg C/µm³
  muMax: 1 / 3600, // 1/s, crescita massima (banda dichiarata 0,5–2 /h)
  kcat: 478, // kJ per C-mol catabolizzato
});
export const G = 10, NIN = G + 5, NGEN = G * NIN + 2, NMAX = 48; // NMAX: tetto di calcolo del prototipo, non una legge

const tanh = Math.tanh;
const costoCella = (qc) => qc * (1 + dissipazione(6, 4) / FISICA.kcat); // C-mol: carbonio + energia di costruzione
const vmax = (qc) => FISICA.muMax * costoCella(qc); // C-mol/s per cella
/** Carbonio di una cella di raggio a (C-mol), a 0,2 pg C/µm³ (densità dichiarata). */
export const carbonioCellula = (a) => ((4 / 3) * Math.PI * (a * 1e6) ** 3 * 0.2e-12) / 12.011;

/** Gaussiana deterministica dalla serie u al contatore k (Box–Muller, 2 estrazioni). */
const gauss = (u, k) => Math.sqrt(-2 * Math.log(1 - u(2 * k))) * Math.cos(2 * Math.PI * u(2 * k + 1));

/**
 * Crea il mondo. o: { indirizzo, L (m), n (griglia), C0 (mol/m³), FC (mol m⁻² s⁻¹ dal fondo), T, fondatori, sigma }
 */
export function mondo(o) {
  // la cellula viene dalla chimica (cellula.js: protocellula) quando c'è: raggio della vescicola e genoma dalla RAF
  const a = o.cellula?.a ?? FISICA.a;
  // MODULO (P14): l'unità simulata è una «cella» di scala di nm cellule (raggio A = a·(nm/φ)^⅓, carbonio nm volte, flagelli
  // solo sul guscio); nm = 1 è esattamente la cellula singola. Dossier: research_notes/Vita/14_moduli_chimica.md.
  const nm = o.modulo ?? 1, A = nm === 1 ? a : a * Math.cbrt(nm / 0.64), ns = nm === 1 ? 1 : Math.min(nm, Math.max(1, nm * (1 - (1 - (2 * a) / A) ** 3)));
  const n = o.n ?? 10, L = o.L ?? 2e-3, h = L / n, W = { ...o, n, L, h, a, modulo: nm, A, ns, qc: nm * carbonioCellula(a), t: 0, passo: 0, prossimoId: 0, CO2: 0, ingresso: 0, organismi: [] };
  W.C = new Float64Array(n * n * n).fill(o.C0 ?? 1e-3);
  W.uMut = serie(o.indirizzo, 'vita/forme/mutazioni'); W.kMut = 0;
  W.uSvil = serie(o.indirizzo, 'vita/forme/sviluppo'); W.kSvil = 0;
  const uF = serie(o.indirizzo, 'vita/forme/fondatori'); let kf = 0;
  for (let f = 0; f < (o.fondatori ?? 8); f++) {
    const gen = o.cellula ? Float64Array.from(o.cellula.genoma) : new Float64Array(NGEN); if (!o.cellula) for (let i = 0; i < NGEN; i++) gen[i] = gauss(uF, kf++);
    const p = [uF(2 * kf++) * L, uF(2 * kf++) * L, (0.1 + 0.8 * uF(2 * kf++)) * L];
    W.organismi.push(nuovoOrganismo(W, [gen], [p], [new Float64Array(G)], costoCella(W.qc) * 2));
  }
  W.fondatori = W.organismi.map((x) => x.genoma.slice());
  return W;
}

// ogni cella porta la sua copia del genoma (copiata con errore a ogni divisione); O.genoma è quello della prima cella
function nuovoOrganismo(W, geni, pos, stati, S) { return { id: W.prossimoId++, geni, genoma: geni[0], pos, stati, S, nato: W.t }; }
const lamDi = (W, gen, k) => W.a * 2 * Math.exp(gen[G * NIN + k]);
const muta = (W, gen, sigma) => { const g = gen.slice(); if (sigma > 0) for (let q = 0; q < NGEN; q++) g[q] += sigma * gauss(W.uMut, W.kMut++); return g; };

const idx = (W, i, j, k) => ((k * W.n + (((j % W.n) + W.n) % W.n)) * W.n) + (((i % W.n) + W.n) % W.n);
const nodo = (W, p) => idx(W, Math.floor(p[0] / W.h), Math.floor(p[1] / W.h), Math.min(W.n - 1, Math.max(0, Math.floor(p[2] / W.h))));

/** Un passo di tempo dt (s): organismi in ordine di identità, poi la diffusione del carbonio. */
export function passo(W, dt) {
  const fis = FISICA, a = W.A ?? W.a, ac = W.a, nm = W.modulo ?? 1, ns = W.ns ?? 1, T = W.T, cc = costoCella(W.qc), vm = vmax(W.qc), mant = (mantenimento(T) * W.qc) / (fis.kcat * 3600), sigma = W.sigma ?? 0.1;
  const nati = [], morti = new Set();
  for (const O of W.organismi) {
    const N = O.pos.length, c = [0, 0, 0]; for (const p of O.pos) for (let d = 0; d < 3; d++) c[d] += p[d] / N;
    // morfogeni, gradienti, esposizione
    const m = new Float64Array(N * 2), gr = new Float64Array(N * 6), espo = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      let vic = 0;
      for (let j = 0; j < N; j++) {
        if (j === i) continue; const dx = O.pos[i][0] - O.pos[j][0], dy = O.pos[i][1] - O.pos[j][1], dz = O.pos[i][2] - O.pos[j][2], r = Math.hypot(dx, dy, dz) || a;
        if (r < 2.4 * a) vic++;
        for (let k = 0; k < 2; k++) {
          const lj = lamDi(W, O.geni[j], k), e = (O.stati[j][5 + k] + 1) / 2, f = (nm * e * Math.exp(-r / lj)) / (r / ac), df = -f * (1 / lj + 1 / r);
          m[2 * i + k] += f; gr[6 * i + 3 * k] += (df * dx) / r; gr[6 * i + 3 * k + 1] += (df * dy) / r; gr[6 * i + 3 * k + 2] += (df * dz) / r;
        }
      }
      espo[i] = Math.max(0, 1 - vic / 12);
    }
    // GRN
    for (let i = 0; i < N; i++) {
      const C = W.C[nodo(W, O.pos[i])], ing = [...O.stati[i], m[2 * i], m[2 * i + 1], C / (vm / (4 * Math.PI * fis.D * a)), espo[i], 1], g = new Float64Array(G);
      const gg = O.geni[i]; for (let r = 0; r < G; r++) { let s = 0; for (let q = 0; q < NIN; q++) s += gg[r * NIN + q] * ing[q]; g[r] = tanh(s); }
      O.stati[i] = g;
    }
    // moto: spinte, Stokes (traslazione e rotazione del corpo)
    const Fv = [0, 0, 0], tau = [0, 0, 0], f = []; let zr = 0;
    for (let i = 0; i < N; i++) {
      const g = O.stati[i], rr = [0, 1, 2].map((d) => O.pos[i][d] - c[d]), dir = [0, 1, 2].map((d) => g[1] * gr[6 * i + d] + g[2] * gr[6 * i + 3 + d] + g[4] * rr[d] / a);
      const nd = Math.hypot(...dir), att = Math.max(0, g[3]), fi = nd > 0 ? dir.map((x) => (fis.F * ns * att * x) / nd) : [0, 0, 0];
      f.push(fi); for (let d = 0; d < 3; d++) Fv[d] += fi[d];
      tau[0] += rr[1] * fi[2] - rr[2] * fi[1]; tau[1] += rr[2] * fi[0] - rr[0] * fi[2]; tau[2] += rr[0] * fi[1] - rr[1] * fi[0];
      zr += 8 * Math.PI * fis.mu * a ** 3 + 6 * Math.PI * fis.mu * a * (rr[0] ** 2 + rr[1] ** 2 + rr[2] ** 2);
    }
    const zt = 6 * Math.PI * fis.mu * a * N, V = Fv.map((x) => x / zt), w = tau.map((x) => x / zr);
    let potenza = 0;
    for (let i = 0; i < N; i++) { const rr = [0, 1, 2].map((d) => O.pos[i][d] - c[d]), vi = [V[0] + w[1] * rr[2] - w[2] * rr[1], V[1] + w[2] * rr[0] - w[0] * rr[2], V[2] + w[0] * rr[1] - w[1] * rr[0]]; potenza += f[i][0] * vi[0] + f[i][1] * vi[1] + f[i][2] * vi[2]; }
    const th = Math.hypot(...w) * dt;
    if (th > 0) { const k = w.map((x) => (x * dt) / th), cs = Math.cos(th), sn = Math.sin(th);
      for (const p of O.pos) { const v = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2], kx = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
        for (let d = 0; d < 3; d++) p[d] = c[d] + v[d] * cs + kx[d] * sn + k[d] * kv * (1 - cs); } }
    for (const p of O.pos) { p[0] += V[0] * dt; p[1] += V[1] * dt; p[2] = Math.min(W.L * (1 - 1e-9), Math.max(0, p[2] + V[2] * dt)); p[0] = ((p[0] % W.L) + W.L) % W.L; p[1] = ((p[1] % W.L) + W.L) % W.L; }
    // assorbimento (due resistenze in serie: diffusione e trasporto), costi
    for (let i = 0; i < N; i++) {
      const q = nodo(W, O.pos[i]), C = W.C[q], J = C > 0 ? espo[i] / (1 / vm + 1 / (4 * Math.PI * fis.D * a * C)) : 0, dm = Math.min(J * dt, C * W.h ** 3);
      W.C[q] -= dm / W.h ** 3; O.S += dm;
    }
    // OSSIGENO (P15 passo 7, opzione): stazionario dell'O₂ sul grafo delle unità; un'unità anossica paga il mantenimento per
    // fermentazione (×RESA_ANAEROBICA in carbonio). Senza opzione nulla cambia.
    let unitaMant = N;
    if (W.ossigeno) { const an = anossiche(W, O, espo, mant); O.anossiche = an; unitaMant = N + (RESA_ANAEROBICA - 1) * an; }
    const spesa = (unitaMant * mant + Math.max(0, potenza) / fis.eta / (fis.kcat * 1e3)) * dt;
    if (O.S < spesa) { morti.add(O.id); continue; }
    O.S -= spesa; W.CO2 += spesa;
    // divisioni: FISICHE (Gánti, P4): una cella che ha carbonio ed energia per una figlia si divide; il gene g[0] decide solo
    // l'adesione — la figlia resta nel corpo (g[0] > 0) o se ne va come nuovo organismo con il genoma mutato (la linea germinale)
    for (let i = 0, N0 = O.pos.length; i < N0; i++) {
      const g = O.stati[i]; if (O.S < cc) break;
      const j = [0, 1, 2].map(() => 0.05 * gauss(W.uSvil, W.kSvil++)), dir = [0, 1, 2].map((d) => g[1] * gr[6 * i + d] + g[2] * gr[6 * i + 3 + d] + j[d]), nd = Math.hypot(...dir) || 1;
      const pf = O.pos[i].map((x, d) => x + (2 * a * dir[d]) / nd); O.S -= cc; W.CO2 += cc - W.qc;
      const gen = muta(W, O.geni[i], sigma); // la copia del genoma, con errore, a ogni divisione
      if (g[0] > 0 && O.pos.length < NMAX) { O.pos.push(pf); O.stati.push(Float64Array.from(g)); O.geni.push(gen); }
      else { const quota = O.S / (O.pos.length + 1); O.S -= quota; pf[2] = Math.min(W.L * (1 - 1e-9), Math.max(0, pf[2])); nati.push(nuovoOrganismo(W, [gen], [pf], [new Float64Array(G)], quota)); }
    }
    // forma: sovrapposizioni e adesione (rilassamento)
    for (let it = 0; it < 4; it++) for (let i = 0; i < O.pos.length; i++) for (let j = i + 1; j < O.pos.length; j++) {
      const v = [0, 1, 2].map((d) => O.pos[j][d] - O.pos[i][d]), r = Math.hypot(...v) || 1e-12; let s = 0;
      if (r < 2 * a) s = (2 * a - r) / 2; else if (r < 2.4 * a) s = -(r - 2 * a) / 4;
      if (s) for (let d = 0; d < 3; d++) { O.pos[i][d] -= (s * v[d]) / r; O.pos[j][d] += (s * v[d]) / r; }
    }
    // distacco: una cella con g[7] > 0,5 parte come nuovo organismo con il suo genoma e la sua parte di riserva
    for (let i = O.pos.length - 1; i >= 0 && O.pos.length > 1; i--) {
      if (!(O.stati[i][7] > 0.5)) continue;
      const quota = O.S / O.pos.length; O.S -= quota;
      nati.push(nuovoOrganismo(W, [O.geni[i]], [O.pos[i]], [new Float64Array(G)], quota)); O.pos.splice(i, 1); O.stati.splice(i, 1); O.geni.splice(i, 1);
    }
    O.genoma = O.geni[0];
  }
  preda(W, morti);
  // morti: corpo e riserva tornano al campo
  if (morti.size) for (const O of W.organismi) if (morti.has(O.id) && O.pos.length) { const q = nodo(W, O.pos[0]); W.C[q] += (O.pos.length * W.qc + O.S) / W.h ** 3; }
  W.organismi = W.organismi.filter((O) => !morti.has(O.id) && O.pos.length > 0).concat(nati);
  separaPezzi(W);
  diffondi(W, dt); W.t += dt; W.passo++;
}

/** Numero di unità senza O₂ dell'organismo O (stazionario di trasporto.js). mant: C-mol/s per unità = mol O₂/s.
 *  VALIDITÀ: un nodo per unità; vale solo se il raggio dell'unità è molto sotto la lunghezza di diffusione √(6DC/M) (dossier 15,
 *  passo 7b: con unità vicine a quella lunghezza l'anossia è DENTRO l'unità e questo calcolo la sovrastima). */
export function anossiche(W, O, espo, mant) {
  const A = W.A ?? W.a, N = O.pos.length, Cs = ossigenoSciolto(W.pO2 ?? 0.21, W.T), V = (4 / 3) * Math.PI * A ** 3, mi = (d) => d - W.L * Math.round(d / W.L);
  const nodi = O.pos.map(() => ({ V, Vmax: mant / V, Km: 0 })), lati = [], bordi = [];
  for (let i = 0; i < N; i++) { const e = espo ? espo[i] : 1; if (e > 0) bordi.push({ i, g: 4 * Math.PI * D_O2 * A * e, C: Cs });
    for (let j = i + 1; j < N; j++) if (Math.hypot(mi(O.pos[i][0] - O.pos[j][0]), mi(O.pos[i][1] - O.pos[j][1]), O.pos[i][2] - O.pos[j][2]) < 2.4 * A) lati.push({ i, j, g: (D_O2 * Math.PI * A * A) / (2 * A) }); }
  if (!bordi.length) return N;
  if ((W.ossigenoLivelli ?? 0) > 0) return anossicheFigli(W, O, mant, W.ossigenoLivelli);
  const { C } = stazionario(grafo(nodi, lati, bordi), { tol: 1e-9 });
  return C.reduce((s, x) => s + (x > 0 ? 0 : 1), 0);
}

/** P15 passo 7c: lo stesso calcolo una (o più) scale sotto l'unità — ogni unità si apre in 8^s figli; stessa regola d'esposizione. */
function anossicheFigli(W, O, mant, s) {
  const A = W.A ?? W.a, k = 2 ** s, r = A / k, Cs = ossigenoSciolto(W.pO2 ?? 0.21, W.T), V = (4 / 3) * Math.PI * r ** 3, mi = (d) => d - W.L * Math.round(d / W.L);
  const pos = [], padre = [];
  O.pos.forEach((p, u) => { for (let z = 0; z < k; z++) for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) { pos.push([p[0] + (2 * x + 1 - k) * r, p[1] + (2 * y + 1 - k) * r, p[2] + (2 * z + 1 - k) * r]); padre.push(u); } });
  const n = pos.length, vic = new Int32Array(n), lati = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.hypot(mi(pos[i][0] - pos[j][0]), mi(pos[i][1] - pos[j][1]), pos[i][2] - pos[j][2]) < 2.4 * r) { vic[i]++; vic[j]++; lati.push({ i, j, g: (D_O2 * Math.PI * r * r) / (2 * r) }); }
  const nodi = pos.map(() => ({ V, Vmax: mant / k ** 3 / V, Km: 0 })), bordi = [];
  // i figli stanno su un reticolo cubico: un figlio interno ha 6 vicini (non 12 come nell'impacchettamento compatto delle unità)
  for (let i = 0; i < n; i++) { const e = Math.max(0, 1 - vic[i] / 6); if (e > 0) bordi.push({ i, g: 4 * Math.PI * D_O2 * r * e, C: Cs }); }
  if (!bordi.length) return O.pos.length;
  const { C } = stazionario(grafo(nodi, lati, bordi), { tol: 1e-9 });
  return C.reduce((t, x) => t + (x > 0 ? 0 : 1 / k ** 3), 0); // unità-equivalenti anossiche
}

/**
 * Un corpo è fatto di cellule CONNESSE (contatto adesivo, distanza < 2,4a con il riavvolgimento periodico): i pezzi staccati
 * (dopo un morso a metà di un filamento, o un'adesione che cede) diventano organismi distinti, con i loro genomi e una quota
 * della riserva proporzionale alle cellule (il carbonio si conserva). Ordine fisso: il pezzo con la prima cella resta l'organismo.
 */
function separaPezzi(W) {
  const nuovi = [], a = W.A ?? W.a, L = W.L, mi = (d) => d - L * Math.round(d / L);
  for (const O of W.organismi) {
    const n = O.pos.length; if (n < 2) continue;
    const comp = new Int32Array(n).fill(-1); let nc = 0;
    for (let s = 0; s < n; s++) { if (comp[s] >= 0) continue; const coda = [s]; comp[s] = nc;
      while (coda.length) { const i = coda.pop(); for (let j = 0; j < n; j++) if (comp[j] < 0 && Math.hypot(mi(O.pos[i][0] - O.pos[j][0]), mi(O.pos[i][1] - O.pos[j][1]), O.pos[i][2] - O.pos[j][2]) < 2.4 * a) { comp[j] = nc; coda.push(j); } }
      nc++; }
    if (nc === 1) continue;
    const S = O.S, tieni = (c) => (_, i) => comp[i] === c;
    for (let c = 1; c < nc; c++) { const pos = O.pos.filter(tieni(c)), stati = O.stati.filter(tieni(c)), geni = O.geni.filter(tieni(c)), N = nuovoOrganismo(W, geni, pos, stati, (S * pos.length) / n); nuovi.push(N); }
    O.pos = O.pos.filter(tieni(0)); O.stati = O.stati.filter(tieni(0)); O.geni = O.geni.filter(tieni(0)); O.genoma = O.geni[0]; O.S = (S * O.pos.length) / n;
  }
  if (nuovi.length) W.organismi = W.organismi.concat(nuovi);
}

/**
 * PREDAZIONE per contatto (fagocitosi): una cella che esprime g[8] > 0 e tocca (distanza < 2,2a) una cella di un organismo
 * con meno cellule la ingloba. Il carbonio della preda passa al predatore con efficienza TE (P8); il resto diventa CO₂.
 * Se la preda perde l'ultima cella, anche la sua riserva passa allo stesso modo. Ordine fisso: organismi per identità,
 * cellule per indice; una preda per cella predatrice per passo. Ricerca dei vicini con una griglia di celle di lato 4a.
 */
function preda(W, morti) {
  const a = W.A ?? W.a, lato = 4 * a, M = Math.max(1, Math.floor(W.L / lato)), mappa = new Map(), vivi = W.organismi.filter((O) => !morti.has(O.id));
  const chiave = (x, y, z) => (((z * M + (((y % M) + M) % M)) * M) + (((x % M) + M) % M));
  vivi.forEach((O, o) => O.pos.forEach((p, i) => { const k = chiave(Math.floor(p[0] / lato), Math.floor(p[1] / lato), Math.floor(p[2] / lato)); (mappa.get(k) ?? mappa.set(k, []).get(k)).push([o, i]); }));
  const mangiate = vivi.map(() => new Set()), taglia = vivi.map((O) => O.pos.length), mi = (d) => d - W.L * Math.round(d / W.L);
  vivi.forEach((A, o) => A.pos.forEach((p, i) => {
    if (!(A.stati[i][8] > 0) || mangiate[o].has(i)) return;
    const cx = Math.floor(p[0] / lato), cy = Math.floor(p[1] / lato), cz = Math.floor(p[2] / lato);
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      for (const [b, j] of mappa.get(chiave(cx + dx, cy + dy, cz + dz)) ?? []) {
        if (b === o || mangiate[b].has(j) || !(taglia[b] - mangiate[b].size < taglia[o] - mangiate[o].size)) continue;
        const q = vivi[b].pos[j]; if (Math.hypot(mi(q[0] - p[0]), mi(q[1] - p[1]), q[2] - p[2]) >= 2.2 * a) continue;
        mangiate[b].add(j); A.S += TE * W.qc; W.CO2 += (1 - TE) * W.qc;
        if (mangiate[b].size === taglia[b]) { const S = vivi[b].S; A.S += TE * S; W.CO2 += (1 - TE) * S; vivi[b].S = 0; }
        return;
      }
    }
  }));
  vivi.forEach((B, b) => { if (!mangiate[b].size) return; const tieni = (_, i) => !mangiate[b].has(i);
    B.pos = B.pos.filter(tieni); B.stati = B.stati.filter(tieni); B.geni = B.geni.filter(tieni); if (B.pos.length) B.genoma = B.geni[0]; else W.mangiati = (W.mangiati ?? 0) + 1; });
}

/** Diffusione esplicita (periodica in x, y; senza flusso in z) e rilascio dal fondo. */
function diffondi(W, dt) {
  const n = W.n, h = W.h, k = (FISICA.D * dt) / (h * h), C = W.C, N = new Float64Array(C.length);
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const q = idx(W, x, y, z), v = C[q]; let s = C[idx(W, x + 1, y, z)] + C[idx(W, x - 1, y, z)] + C[idx(W, x, y + 1, z)] + C[idx(W, x, y - 1, z)] - 4 * v;
    if (z > 0) s += C[idx(W, x, y, z - 1)] - v; if (z < n - 1) s += C[idx(W, x, y, z + 1)] - v; N[q] = v + k * s;
  }
  const dent = (W.FC * dt) / h; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) N[idx(W, x, y, 0)] += dent;
  W.C = N; W.ingresso += W.FC * W.L * W.L * dt;
}

/** Carbonio totale (mol): campo + corpi + riserve + CO₂. */
export function carbonio(W) {
  let s = W.CO2; for (const v of W.C) s += v * W.h ** 3; for (const O of W.organismi) s += O.pos.length * W.qc + O.S; return s;
}

/** Autovalori (decrescenti) del tensore d'inerzia delle posizioni: forma chiusa trigonometrica per 3×3 simmetrica. */
export function assi(pos) {
  const n = pos.length, c = [0, 1, 2].map((d) => pos.reduce((s, p) => s + p[d], 0) / n), I = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const p of pos) for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) I[r][q] += ((p[r] - c[r]) * (p[q] - c[q])) / n;
  const p1 = I[0][1] ** 2 + I[0][2] ** 2 + I[1][2] ** 2, tr = (I[0][0] + I[1][1] + I[2][2]) / 3;
  if (p1 === 0) return [I[0][0], I[1][1], I[2][2]].sort((x, y) => y - x);
  const p2 = (I[0][0] - tr) ** 2 + (I[1][1] - tr) ** 2 + (I[2][2] - tr) ** 2 + 2 * p1, pp = Math.sqrt(p2 / 6), B = I.map((r, i) => r.map((v, j) => (v - (i === j ? tr : 0)) / pp));
  const detB = B[0][0] * (B[1][1] * B[2][2] - B[1][2] * B[2][1]) - B[0][1] * (B[1][0] * B[2][2] - B[1][2] * B[2][0]) + B[0][2] * (B[1][0] * B[2][1] - B[1][1] * B[2][0]);
  const phi = Math.acos(Math.max(-1, Math.min(1, detB / 2))) / 3, e1 = tr + 2 * pp * Math.cos(phi), e3 = tr + 2 * pp * Math.cos(phi + (2 * Math.PI) / 3);
  return [e1, 3 * tr - e1 - e3, e3];
}
/** Classe della forma dagli assi: filamento (λ₂ < 5% λ₁), lamina (λ₃ < 5% λ₁), massa. */
export const formaDi = (pos) => { if (pos.length < 4) return 'piccolo'; const [a, b, c] = assi(pos); return b < 0.05 * a ? 'filamento' : c < 0.05 * a ? 'lamina' : 'massa'; };

/** Statistiche: popolazione, cellule, taglie, specializzazione (tipi distinti di cellula per organismo), genomi distinti. */
export function statistiche(W) {
  const org = W.organismi, taglie = org.map((O) => O.pos.length), tipi = [];
  for (const O of org) if (O.pos.length >= 4) tipi.push(new Set(O.stati.map((g) => [0, 3, 5, 6].map((r) => (g[r] > 0 ? 1 : 0)).join(''))).size);
  const genomi = new Set(org.flatMap((O) => O.geni.map((g) => Array.from(g.slice(0, 6), (x) => x.toFixed(12)).join()))).size, predatori = org.filter((O) => O.stati.some((g) => g[8] > 0)).length;
  const forme = {}; for (const O of org) { const f = formaDi(O.pos); forme[f] = (forme[f] ?? 0) + 1; }
  return { forme, predatori, mangiati: W.mangiati ?? 0, organismi: org.length, cellule: taglie.reduce((s, x) => s + x, 0), tagliaMax: Math.max(0, ...taglie), tagliaMedia: taglie.length ? taglie.reduce((s, x) => s + x, 0) / taglie.length : 0, tipiMedi: tipi.length ? tipi.reduce((s, x) => s + x, 0) / tipi.length : 0, genomi };
}

/** La scena per il motore 3D (FORMATO.md: posizioni in metri, raggi veri, colore dallo stato della cella). */
export function scenaVita(W) {
  const cel = W.organismi.flatMap((O) => O.pos.map((p, i) => ({ p, g: O.stati[i], id: O.id }))), n = cel.length;
  const pos = new Float64Array(3 * n), colore = new Uint8Array(3 * n), organismo = new Int32Array(n);
  cel.forEach((c, i) => { pos.set(c.p, 3 * i); organismo[i] = c.id; colore.set([Math.round(127.5 * (1 + c.g[3])), Math.round(127.5 * (1 + c.g[5])), Math.round(127.5 * (1 + c.g[6]))], 3 * i); });
  return { riferimento: { lato: W.L, periodico: [true, true, false] }, t: W.t, punti: { n, pos, raggio: W.A ?? W.a, colore, organismo } };
}

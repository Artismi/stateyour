// moto_sviluppo.js — DALL'ALBERO DI GEMME AL MOTO (21, passo 2). Dossier: research_notes/Vita/21_perche.md.
//
// Ogni gemma verso fuori diventa una catena di segmenti per la fisica di corpi.js, con le stesse regole per ogni gemma
// (nessuna parte è speciale: il «tronco» è solo la gemma radice):
//  · SEGMENTO: due punti d'asse (condivisi con i segmenti vicini: giunto) e 4 punti d'attacco attorno al suo mezzo, sui due
//    semiassi della sezione (u1 per a, u2 per b) a 0,7 del raggio. Legami fra tutti i 6 punti con il modulo del materiale:
//    duro (MATERIALI[mat].E) se la gemma è indurita, altrimenti tessuto molle (idrostato, LEGGI.Emolle).
//  · GIUNTO: fra due segmenti consecutivi. GIUNTARE emerge: dove la gemma è dura il giunto è fra pezzi duri; dove è molle è un
//    tratto di tessuto. In entrambi la parete ha collagene: legamenti solo in trazione a ±75° (come locomozione.js; il limite
//    vale anche per il tessuto molle: dichiarato, il collagene della parete di un verme lo trattiene).
//  · MUSCOLI: 4 per giunto, dai punti d'attacco del segmento prima a quelli del segmento dopo, sezione = frazione di muscolo
//    della gemma × π·a·b / 4. Una gemma senza muscolo (frazione nulla) non ne ha.
//  · ATTACCO AL GENITORE: il primo punto d'asse della gemma è sulla superficie del genitore, legato rigidamente (modulo del
//    genitore) ai 6 punti del segmento del genitore più vicino; il primo giunto ha muscoli e legamenti verso quel segmento.
//  · LUMI (gemme verso dentro): nessun punto; la loro parete pesa sul genitore.
//  · SUPERFICIE: per ogni segmento 4 facce (asse–attacco–asse) per la pressione di corpi.js; una lamina (a/b > 1,2) è una pinna.
//  · MASSE: la massa di ogni gemma (sviluppo.massaSviluppo) va per metà ai suoi punti in parti uguali e per metà è ripartita
//    uniformemente su tutti i punti (come locomozione.js, per la stabilità del passo). Totale esatto. Volumi per la spinta ∝ massa.
// CONTROLLO (provvisorio, come 20b): un oscillatore per muscolo; fase e ampiezza da una rete posizionale nel genoma.
// TETTO DI CALCOLO: al più MAX_SEGMENTI segmenti in tutto il corpo, presi per livello (dichiarato).
import { LEGGI, corpo, ambiente, passo, baricentro } from './corpi.js';
import { MATERIALI, NGEN_SVILUPPO, BANDE_SVILUPPO } from './sviluppo.js';

export const BANDA_F = [0.5, 8]; // Hz (come locomozione.js, scelta dichiarata)
export const MAX_SEGMENTI = BANDE_SVILUPPO.MAX_SEGMENTI; // lo stesso tetto dello sviluppo: ogni gemma esterna è simulata
const NI = 8, NH = 8, NC = 3;
export const NGEN_MOTO_SV = NGEN_SVILUPPO + NH * NI + NC * NH + 1;
const sig = (x) => 1 / (1 + Math.exp(-x));
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return sc(a, 1 / l); }, dist = (a, b) => Math.hypot(...sub(a, b));
const ruota = (v, k, th) => { const c = Math.cos(th), s = Math.sin(th), kv = crs(k, v), kd = dot(k, v); return [0, 1, 2].map((m) => v[m] * c + kv[m] * s + k[m] * kd * (1 - c)); };
const TH = (75 * Math.PI) / 180;

function reteMoto(gen, x) {
  const o = NGEN_SVILUPPO, h = new Float64Array(NH), y = [0, 0, 0];
  for (let j = 0; j < NH; j++) { let t = 0; for (let i = 0; i < NI; i++) t += gen[o + j * NI + i] * x[i]; h[j] = Math.tanh(t); }
  for (let r = 0; r < NC; r++) { let t = 0; for (let j = 0; j < NH; j++) t += gen[o + NH * NI + r * NH + j] * h[j]; y[r] = t; }
  return { fase: Math.atan2(y[1], y[0]), amp: sig(y[2]) };
}

/** Corpo fisico dall'albero di gemme. → { c (per corpo()), muscoli, f, segmenti, giunti } */
export function corpoSviluppo(gen, sv) {
  const P = [], s = [], legami = [], facce = [], muscoli = [], giunti = [], pm = [];
  const punto = (x, r, gi) => (P.push(x), s.push(Math.max(1e-5, r)), pm.push(gi), P.length - 1);
  const lega = (i, j, E, A) => legami.push({ i, j, E, A });
  const legamenti = (prima, dopo, J, d, u1, u2, A) => {
    const assi = [...Array.from({ length: 8 }, (_, k) => add(sc(u1, Math.cos((k * Math.PI) / 4)), sc(u2, Math.sin((k * Math.PI) / 4)))), d, sc(d, -1)];
    for (const ax of assi) { let best = null;
      for (const i of prima) for (const j of dopo) { const L = dist(P[i], add(P[J], ruota(sub(P[j], P[J]), nrm(ax), TH))), g = L - dist(P[i], P[j]); if (!best || g > best.g) best = { i, j, L, g }; }
      if (best && best.g > 0) legami.push({ i: best.i, j: best.j, E: LEGGI.Etendine, A, L0: best.L, legamento: true }); } };
  const fuori = sv.gemme.filter((g) => g.verso > 0 && !g.interna), segDi = new Map(); let nseg = 0;
  for (const g of fuori) {
    nseg += g.segmenti;
    const E = g.duro ? MATERIALI[g.duro.mat].E : LEGGI.Emolle, segs = [];
    // primo punto d'asse: sulla superficie del genitore, legato al segmento più vicino del genitore
    let prec = null, J = punto(g.st[0].c, Math.min(g.st[0].a, g.st[0].b), g.id);
    if (g.padre !== null && segDi.has(g.padre)) {
      const sp = segDi.get(g.padre); let best = sp[0], bd = Infinity; for (const x of sp) { const d = dist(P[x.k], g.st[0].c); if (d < bd) { bd = d; best = x; } }
      for (const k of [best.a0, best.a1, ...best.Q]) lega(J, k, best.E, best.A); prec = best;
    } else if (g.padre !== null) continue; // il genitore è oltre il tetto: la gemma non entra
    for (let k = 1; k < g.st.length; k++) {
      const A0 = g.st[k - 1], A1 = g.st[k], J1 = punto(A1.c, Math.min(A1.a, A1.b), g.id), m = sc(add(A0.c, A1.c), 0.5), d = nrm(sub(A1.c, A0.c));
      const u1 = nrm(sub(A0.u, sc(d, dot(A0.u, d)))), u2 = crs(d, u1), a = (A0.a + A1.a) / 2, b = (A0.b + A1.b) / 2, Ar = Math.PI * a * b;
      const Q = [punto(add(m, sc(u1, 0.7 * a)), 0.3 * b, g.id), punto(add(m, sc(u1, -0.7 * a)), 0.3 * b, g.id), punto(add(m, sc(u2, 0.7 * b)), 0.3 * b, g.id), punto(add(m, sc(u2, -0.7 * b)), 0.3 * b, g.id)];
      const tutti = [J, J1, ...Q]; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) lega(tutti[i], tutti[j], E, Ar);
      for (const q of Q) facce.push([J, q, J1]);
      const seg = { k: J1, a0: J, a1: J1, Q, E, A: Ar, d };
      if (prec) {
        const Am = (g.muscolo * Ar) / 4, qq = (k - 1) / (g.st.length - 1);
        if (Am > 0) prec.Q.forEach((p, i) => { const mm = reteMoto(gen, [qq, g.livello / 3, g.tau ?? 0, [1, -1, 0, 0][i], [0, 0, 1, -1][i], g.duro ? 1 : 0, qq * g.livello, 1]);
          legami.push({ i: p, j: Q[i], E: LEGGI.Emolle, A: Am, muscolo: true }); muscoli.push({ legame: legami.length - 1, ...mm }); });
        legamenti([prec.a0, ...prec.Q], [...Q, J1], J, d, u1, u2, Ar);
        giunti.push({ a: J, b: J1, padre: [prec.a0, J] });
      }
      segs.push(seg); prec = seg; J = J1;
    }
    segDi.set(g.id, segs);
  }
  // masse: metà ai punti della gemma, metà uniforme; i lumi pesano sul genitore; totale = massa dello sviluppo
  const mm = new Float64Array(P.length), dove = new Map(); pm.forEach((gi, i) => { if (!dove.has(gi)) dove.set(gi, []); dove.get(gi).push(i); });
  const padreDi = new Map(sv.gemme.map((g) => [g.id, g.padre])); let fuoriTetto = 0;
  for (const g of sv.gemme) { let id = g.id; while (id !== null && !dove.has(id)) id = padreDi.get(id); if (id === null) { fuoriTetto += g.massa ?? 0; continue; }
    const pts = dove.get(id); for (const i of pts) mm[i] += (g.massa ?? 0) / pts.length; }
  const M = mm.reduce((a, b) => a + b, 0), Mt = sv.massa; for (let i = 0; i < mm.length; i++) mm[i] = (0.5 * mm[i] * Mt) / M + (0.5 * Mt) / mm.length;
  const vol = Array.from(mm, (m) => (m * sv.volume) / sv.massa);
  const f = BANDA_F[0] * (BANDA_F[1] / BANDA_F[0]) ** sig(gen[NGEN_MOTO_SV - 1]);
  return { c: { x: P, s, rho: s.map(() => LEGGI.rhoMuscolo), m: Array.from(mm), vol, legami, facce, contattoInterno: false }, muscoli, f, segmenti: nseg, giunti, fuoriTetto };
}

/** Vive per T secondi (stesso ciclo di locomozione.vivi). → { v, frames, n, f, lavoro, finito, ... } */
export function viviSviluppo(gen, sv, { T = 3, dt = 5e-5, iter = 10, fluido = 'acqua', ogniFrame = 1 / 30, muscoli = true, cicli = 0 } = {}) {
  const K = corpoSviluppo(gen, sv);
  // CICLI INTERI (cicli = c): un battito di avviamento più c battiti misurati; v = spostamento netto del baricentro sui soli c
  // battiti. Con una finestra fissa di 0,5 s (poco più di un battito) si misurava la bracciata avanti e indietro, non il
  // nuoto: 14–28 mm/s contro 3–4 su 2 s.
  if (cicli) { T = (1 + cicli) / K.f; ogniFrame = 1 / (20 * K.f); }
  const A = ambiente({ fluido }), B = corpo(K.c); B.schermoMedio = true; B.ogniIdro = Math.round(0.5 / dt);
  let zmin = Infinity; for (let i = 0; i < B.n; i++) zmin = Math.min(zmin, B.x[3 * i + 2] - B.s[i]);
  for (let i = 0; i < B.n; i++) B.x[3 * i + 2] += -zmin + 1e-4;
  const frames = [], cs = [], passi = Math.round(T / dt), ogni = Math.max(1, Math.round(ogniFrame / dt));
  const fine = (finito, extra = {}) => { const i0 = cicli ? Math.max(0, cs.length - 1 - 20 * cicli) : Math.floor(cs.length / 4), c0 = cs[i0], c1 = cs.at(-1), tt = (cs.length - 1 - i0) * ogni * dt;
    return { v: finito ? Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) / tt : NaN, frames, cs, n: B.n, f: K.f, x0: K.c.x, muscoli: K.muscoli.length, segmenti: K.segmenti, T, dtFrame: ogni * dt, lavoro: B.lavoro, finito, ...extra }; };
  for (let k = 0; k <= passi; k++) {
    const t = k * dt;
    for (const m of K.muscoli) B.legami[m.legame].att = !muscoli ? 0 : m.amp * Math.max(0, Math.sin(2 * Math.PI * K.f * t + m.fase));
    if (k % ogni === 0) { frames.push(Float32Array.from(B.x)); cs.push(baricentro(B)); }
    if (k < passi) passo(A, [B], dt, iter);
    if (k % 200 === 0) { let vm = 0; for (let q = 0; q < 3 * B.n; q++) vm = Math.max(vm, Math.abs(B.v[q])); if (!(vm < 10)) { frames.push(Float32Array.from(B.x)); cs.push(baricentro(B)); return fine(false, { divergenza: t }); } }
  }
  return fine(frames.every((F) => F.every(Number.isFinite)));
}

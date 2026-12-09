// locomozione.js — DALL'ANATOMIA AL MOTO (prototipo 20b). Dossier: research_notes/Vita/20_anatomia.md.
//
// L'anatomia di anatomia.js (ossa, muscoli, grasso con forma) diventa un corpo della fisica di corpi.js (XPBD, muscoli di
// Hill che solo tirano, acqua, suolo con attrito), senza fisica nuova:
//  · TRONCO: un punto d'asse per stazione; ogni vertebra è rigida (legami d'osso fra le sue 3 stazioni e i 4 punti
//    d'attacco muscolare della stazione di mezzo). Due vertebre vicine condividono il punto d'asse di confine: giunto sferico.
//    Senza osso lo stesso schema ha il modulo del tessuto molle (idrostato).
//  · MUSCOLI DEL TRONCO: dai 4 punti d'attacco (dorsale/ventrale × sinistra/destra) di una vertebra a quelli della successiva,
//    a cavallo del giunto, come i miomeri dei pesci; sezione = π·a·b del fascio di anatomia.js.
//  · ARTI: una catena di segmenti (osso o tessuto molle); ogni segmento ha 4 punti d'attacco attorno al suo mezzo (su, giù,
//    avanti, indietro: la larghezza avanti–indietro è quella della pinna). 4 muscoli per giunto, dal segmento precedente (o
//    dalla vertebra) al successivo: due gradi di libertà, elevazione e remata. Sezione: π·a·b del fascio, metà per capo.
//  · SUPERFICIE: facce del tronco (fianchi, dorso, ventre) e delle pinne, con la pressione di corpi.js (forzaFaccia).
//  · MASSE: ogni tubo dà la sua massa (volume esatto × densità del tessuto; grasso netto) ai punti più vicini alle sue
//    estremità: la massa totale è quella dell'anatomia.
// CONTROLLO (20b, provvisorio): un oscillatore per muscolo, att = A·max(0, sin(2πft + φ)); frequenza, fase e ampiezza da una
// seconda rete posizionale nel genoma (stessi ingressi di posizione più il tipo di muscolo). Così l'andatura è nel genoma ed
// evolve; i neuroni di Matsuoka (nervi.js) prenderanno il posto dell'oscillatore in 20c.
// LIMITI DICHIARATI: facce sui punti d'attacco (dentro la pelle: area sottostimata); banda di frequenza in BANDA_F (scelta).
import { LEGGI, corpo, ambiente, passo, baricentro } from './corpi.js';
import { NGEN, RHO, volumeTubo } from './anatomia.js';

export const BANDA_F = [0.5, 8]; // Hz, banda dell'oscillatore (scelta dichiarata: circa un decennio attorno ai battiti di nuoto di animali da cm)
const NI = 8, NH = 8, NC = 3;
export const NGEN_MOTO = NGEN + NH * NI + NC * NH + 1;
const sig = (x) => 1 / (1 + Math.exp(-x));
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return sc(a, 1 / l); }, dist = (a, b) => Math.hypot(...sub(a, b));

/** Rete di controllo: x = [p, lato, q, livello, dv, fb, p·q, 1] → [cos φ, sin φ, ampiezza]. */
function reteMoto(gen, x) {
  const o = NGEN, h = new Float64Array(NH), y = [0, 0, 0];
  for (let j = 0; j < NH; j++) { let t = 0; for (let i = 0; i < NI; i++) t += gen[o + j * NI + i] * x[i]; h[j] = Math.tanh(t); }
  for (let r = 0; r < NC; r++) { let t = 0; for (let j = 0; j < NH; j++) t += gen[o + NH * NI + r * NH + j] * h[j]; y[r] = t; }
  return { fase: Math.atan2(y[1], y[0]), amp: sig(y[2]) };
}

/** Corpo fisico dall'anatomia. → { c (per corpo()), muscoli: [{ legame, fase, amp }], f, punti } */
export function corpoAnatomico(gen, an) {
  const P = [], s = [], E = LEGGI.Eosso, Em = LEGGI.Emolle, legami = [], facce = [], muscoli = [], giunti = [];
  const punto = (x, r) => (P.push(x), s.push(r), P.length - 1);
  const lega = (i, j, e, A) => legami.push({ i, j, E: e, A });
  const TH = (75 * Math.PI) / 180, ruota = (v, k, th) => { const c = Math.cos(th), s = Math.sin(th), kv = crs(k, v), kd = k[0] * v[0] + k[1] * v[1] + k[2] * v[2]; return [0, 1, 2].map((m) => v[m] * c + kv[m] * s + k[m] * kd * (1 - c)); };
  // per ogni direzione di piega (8 assi perpendicolari al segmento, a 45°) e per la torsione nei due versi, il legamento è la
  // coppia (punto prima del giunto, punto del segmento) che a 75° si allunga di più, con lunghezza a riposo pari a quella a 75°:
  // è tesa esattamente al limite in quella direzione (una lunghezza sola per tutte le direzioni lasciava piegare fino a 101°)
  const legamenti = (prima, dopo, J, d, fw, up, A) => {
    const assi = [...Array.from({ length: 8 }, (_, k) => add(sc(fw, Math.cos((k * Math.PI) / 4)), sc(up, Math.sin((k * Math.PI) / 4)))), d, sc(d, -1)];
    for (const ax of assi) { let best = null;
      for (const i of prima) for (const j of dopo) { const L = dist(P[i], add(P[J], ruota(sub(P[j], P[J]), nrm(ax), TH))), g = L - dist(P[i], P[j]); if (!best || g > best.g) best = { i, j, L, g }; }
      if (best.g > 0) legami.push({ i: best.i, j: best.j, E: LEGGI.Etendine, A, L0: best.L, legamento: true }); } };
  const muscolo = (i, j, A, x) => { const m = reteMoto(gen, x); legami.push({ i, j, E: Em, A, muscolo: true }); muscoli.push({ legame: legami.length - 1, ...m }); };
  const N = an.N, V = an.vertebre, S = 2 * N + 1, asse = new Array(S);
  for (const v of V) v.idx.forEach((k, j) => { if (asse[k] === undefined) asse[k] = punto(v.asse[j], Math.max(1e-5, v.X[j].rb + 2 * v.X[j].rm + v.X[j].f)); });
  // vertebre rigide con 4 punti d'attacco alla stazione di mezzo
  const att = V.map((v, seg) => {
    const x = v.X[1], fr = v.fr[1], off = x.rb + x.rm, e = v.osso ? E : Em, Aa = Math.PI * Math.max(x.rb, x.rm) ** 2;
    const c = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([dz, lato]) => punto(add(v.asse[1], add(sc(fr.z, dz * Math.SQRT1_2 * off * x.asp), sc(fr.y, lato * Math.SQRT1_2 * off))), Math.max(1e-5, x.rm)));
    const [k0, k1, k2] = v.idx.map((k) => asse[k]);
    lega(k0, k1, e, Aa); lega(k1, k2, e, Aa); lega(k0, k2, e, Aa);
    for (const q of c) { lega(q, k0, e, Aa); lega(q, k1, e, Aa); lega(q, k2, e, Aa); }
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) lega(c[a], c[b], e, Aa);
    return { c, k: [k0, k1, k2], x, p: seg / Math.max(1, N - 1) };
  });
  for (let seg = 0; seg + 1 < N; seg++) {
    const A0 = att[seg], A1 = att[seg + 1], Am = Math.PI * A0.x.rm * A0.x.rm * A0.x.asp; // sezione del fascio (π·a·b)
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([dz, lato], q) => muscolo(A0.c[q], A1.c[q], Am, [(A0.p + A1.p) / 2, lato, 0, 0, dz, 0, 0, 1]));
    facce.push([A0.c[0], A0.c[2], A1.c[2]], [A0.c[0], A1.c[2], A1.c[0]], [A0.c[1], A1.c[3], A0.c[3]], [A0.c[1], A1.c[1], A1.c[3]], // fianchi
      [A0.c[0], A1.c[0], A1.c[1]], [A0.c[0], A1.c[1], A0.c[1]], [A0.c[2], A1.c[3], A1.c[2]], [A0.c[2], A0.c[3], A1.c[3]]); // dorso e ventre
  }
  // arti
  for (const ar of an.arti) {
    const A = att[ar.seg], qLato = ar.lato > 0 ? [0, 2] : [1, 3], v = V[ar.seg], avanti = nrm(sc(v.fr[1].t, -1));
    let prec = null, J = punto(ar.segmenti[0].a, ar.segmenti[0].r0);
    for (const k of [...A.k, ...qLato.map((q) => A.c[q])]) lega(J, k, E, Math.PI * ar.segmenti[0].r0 ** 2);
    ar.segmenti.forEach((sg, a) => {
      const J1 = punto(sg.b, sg.r1), e = sg.osso ? E : Em, Ab = Math.PI * sg.r0 ** 2, m = sc(add(sg.a, sg.b), 0.5);
      const fw = nrm(sub(avanti, sc(sg.d, avanti[0] * sg.d[0] + avanti[1] * sg.d[1] + avanti[2] * sg.d[2]))), up = nrm(crs(fw, sg.d));
      const rm = sg.rm, lw = Math.max(rm, sg.r0 * sg.pl);
      const Q = [punto(add(m, sc(up, rm)), rm), punto(add(m, sc(up, -rm)), rm), punto(add(m, sc(fw, lw)), rm), punto(add(m, sc(fw, -lw)), rm)];
      lega(J, J1, e, Ab); for (const q of Q) { lega(q, J, e, Ab); lega(q, J1, e, Ab); }
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) lega(Q[i], Q[j], e, Ab);
      const Am = (Math.PI * rm * rm * sg.pl) / 2, qq = a / ar.segmenti.length, x = (dv, fb) => [A.p, ar.lato, qq, 1, dv, fb, A.p * qq, 1];
      if (a === 0) { muscolo(A.c[qLato[0]], Q[0], Am, x(1, 0)); muscolo(A.c[qLato[1]], Q[1], Am, x(-1, 0)); muscolo(A.k[0], Q[2], Am, x(0, 1)); muscolo(A.k[2], Q[3], Am, x(0, -1)); }
      else prec.forEach((p, i) => muscolo(p, Q[i], Am, x([1, -1, 0, 0][i], [0, 0, 1, -1][i])));
      // LEGAMENTI ARTICOLARI: senza, l'articolazione è una sfera libera (la molla passiva del muscolo, 10 kPa, non trattiene
      // niente) e gli arti giravano fino a 124° dal riposo, come eliche. Fra ogni punto prima del giunto e ogni punto d'attacco
      // del segmento, un legamento di collagene che si tende solo quando il segmento esce dall'escursione massima: ±75°
      // (flessione del gomito umano, 0–150°: AAOS 1965, l'escursione più ampia delle articolazioni a cerniera misurate;
      // limite largo, dichiarato). Lunghezza a riposo = distanza massima della coppia ruotando il segmento di 75° attorno a
      // 8 assi perpendicolari e attorno all'asse proprio (torsione), vedi legamenti(). Sezione = quella dell'osso del segmento (limite alto, dichiarato).
      const prima = a === 0 ? [...qLato.map((q) => A.c[q]), A.k[0], A.k[2]] : prec;
      legamenti(prima, [...Q, J1], J, sg.d, fw, up, Ab);
      if (sg.pl > 1.2) facce.push([J, Q[2], J1], [J, J1, Q[3]]); // pinna: lamina avanti–indietro
      giunti.push({ a: J, b: J1, padre: a === 0 ? [A.k[0], A.k[2]] : [giunti.at(-1).a, J] }); // per misurare l'angolo articolare
      prec = Q; J = J1;
    });
  }
  // masse: ogni tubo dà metà della sua massa (grasso netto, come massa()) al punto più vicino a ciascuna estremità
  const mm = new Float64Array(P.length), interni = new Map(), chiave = (T) => T.nome.split('/').slice(0, -1).join('/');
  for (const T of an.tubi) if (!T.involucro) interni.set(chiave(T), (interni.get(chiave(T)) ?? 0) + volumeTubo(T));
  const vicino = (c) => { let b = 0, d = Infinity; P.forEach((p, i) => { const q = dist(p, c); if (q < d) { d = q; b = i; } }); return b; };
  for (const T of an.tubi) {
    let vv = volumeTubo(T); if (T.involucro) vv = Math.max(0, vv - (interni.get(chiave(T)) ?? 0));
    const m = vv * RHO[T.tessuto]; mm[vicino(T.st[0].c)] += m / 2; mm[vicino(T.st.at(-1).c)] += m / 2;
  }
  // metà della massa resta dove l'hanno messa i tubi, metà è ripartita in parti uguali fra i punti: nessun punto ha massa
  // trascurabile (un punto 10⁶ volte più leggero dei vicini legati con l'osso rende instabile il passo). Massa totale esatta.
  const M = mm.reduce((a, b) => a + b, 0); for (let i = 0; i < mm.length; i++) mm[i] = 0.5 * mm[i] + (0.5 * M) / mm.length;
  const f = BANDA_F[0] * (BANDA_F[1] / BANDA_F[0]) ** sig(gen[NGEN_MOTO - 1]);
  // volumi per la spinta: ∝ massa, totale = volume esatto dell'anatomia (le sfere dei punti si sovrappongono: 4πs³/3 la gonfierebbe)
  const vol = Array.from(mm, (m) => (m * an.volume) / an.massa);
  return { giunti, c: { x: P, s, rho: s.map(() => RHO.muscolo), m: Array.from(mm), vol, legami, facce, contattoInterno: false }, muscoli, f };
}

/**
 * Vive per T secondi nell'ambiente. muscoli: false = controllo nullo (stesso corpo, nessuna attivazione: misura l'assestamento). → { v (m/s, velocità orizzontale del baricentro dopo T/4), frames: [Float32Array], n, f, massa, ... }
 */
export function vivi(gen, an, { T = 3, dt = 5e-5, iter = 10, fluido = 'acqua', ogniFrame = 1 / 30, muscoli = true } = {}) {
  const K = corpoAnatomico(gen, an), A = ambiente({ fluido }), B = corpo(K.c); B.schermoMedio = true; B.ogniIdro = Math.round(0.5 / dt); // schermo idrodinamico ricalcolato ogni 0,5 s (dichiarato: la forma cambia poco)
  let zmin = Infinity; for (let i = 0; i < B.n; i++) zmin = Math.min(zmin, B.x[3 * i + 2] - B.s[i]);
  for (let i = 0; i < B.n; i++) B.x[3 * i + 2] += -zmin + 1e-4;
  const frames = [], cs = [], passi = Math.round(T / dt), ogni = Math.max(1, Math.round(ogniFrame / dt));
  for (let k = 0; k <= passi; k++) {
    const t = k * dt;
    for (const m of K.muscoli) B.legami[m.legame].att = !muscoli ? 0 : m.amp * Math.max(0, Math.sin(2 * Math.PI * K.f * t + m.fase));
    if (k % ogni === 0) { frames.push(Float32Array.from(B.x)); cs.push(baricentro(B)); }
    if (k < passi) passo(A, [B], dt, iter);
    // ARRESTO ANTICIPATO: un punto oltre 10 m/s (o non finito) è un'instabilità numerica (stessa guardia di prestazione()):
    // si smette subito di calcolare; il corpo risulta non vitale (finito: false)
    if (k % 200 === 0) { let vm = 0; for (let q = 0; q < 3 * B.n; q++) vm = Math.max(vm, Math.abs(B.v[q])); if (!(vm < 10)) { frames.push(Float32Array.from(B.x)); cs.push(baricentro(B)); return { v: NaN, frames, cs, n: B.n, f: K.f, x0: K.c.x, muscoli: K.muscoli.length, lavoro: B.lavoro, potenzaMax: 0, finito: false, divergenza: t }; } }
  }
  const i0 = Math.floor(cs.length / 4), c0 = cs[i0], c1 = cs.at(-1), tt = (cs.length - 1 - i0) * ogni * dt;
  return { v: Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) / tt, frames, cs, n: B.n, f: K.f, x0: K.c.x, muscoli: K.muscoli.length, lavoro: B.lavoro, potenzaMax: B.potenzaSpecificaMax ?? 0, finito: frames.every((F) => F.every(Number.isFinite)) };
}

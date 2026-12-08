// nervi.js — LO STRATO NERVOSO E L'ATTIVAZIONE DEL MUSCOLO (prototipo 19). Dossier: research_notes/Vita/19_nervi.md.
//
// Prima (evoluzione.js) il muscolo prendeva l'attivazione direttamente dalla GRN, aggiornata ogni 10 passi di fisica e senza
// costante di tempo: il comando poteva saltare da 0 a 1 in un passo (difetto strutturale, dossier 12). Qui tre strati con i
// loro tempi, dal lento al veloce:
//   GENI (GRN, ogni Dt)  →  NEURONI (τ_m ~ 10–100 ms)  →  CALCIO (τ_att, τ_dis ~ 10–50 ms)  →  FORZA (Hill del calcio)
// I geni NON comandano il muscolo: fissano le proprietà dei neuroni (spinta tonica, costanti di tempo, adattamento, accoppiamenti
// lungo i legami, guadagno propriocettivo). Il ritmo, se c'è, EMERGE dalla rete (oscillatore di Matsuoka 1985: due neuroni che
// si inibiscono e si adattano oscillano; nessun ritmo scritto).
//
// INTEGRAZIONE. Ogni sottostrato è lineare a ingressi fissi, quindi si usa la soluzione ESATTA dell'esponenziale sul sottopasso
// (forma chiusa, regola 3): x(t+h) = x∞ + (x − x∞)·e^(−h/τ). Il calcio, che va verso il comando senza scavalcarlo, è esatto per
// qualunque h; i neuroni si accoppiano fra loro (Jacobi: i vicini al sottopasso precedente) e per questo il sottopasso è un
// sottomultiplo binario del passo di fisica, h = dt/2^k ≤ τ_min/10 (subcycling 2^k). Nessun numero casuale: tutto è funzione
// dello stato e dei geni (determinismo).

// FIBRE (Konno, Lichtwark e Dick 2026, bioRxiv 10.64898/2026.06.24.734405, tab. 1 [fonti C4]; topo, veloce = EDL, lenta = soleo).
// vMax: valori sperimentali (pag. 9). La riga veloce è coerente con LEGGI di corpi.js (vMaxMuscolo 8,9: EDL di Barclay e Curtin).
// [Ca] in unità della concentrazione a stimolo massimo (normalizzazione DICHIARATA, da verificare sulle unità di Konno).
// Banda dell'incertezza: Lemaire et al. 2025 (J. Exp. Biol. 228, jeb249242, tab. 3 [fonti C13]) misura sul soleo
// τ_att 0,022–0,090 s e τ_dis 0,053–0,083 s: la riga lenta cade dentro, la veloce è più rapida (fibre diverse).
export const FIBRE = {
  veloce: { tauAtt: 0.011, tauDis: 0.011, n: 2.89, ca50: 0.45, vMax: 8.9 },
  lenta: { tauAtt: 0.038, tauDis: 0.051, n: 1.99, ca50: 0.25, vMax: 5.2 },
};
// NEURONI A FREQUENZA (Matsuoka 1985, Biol. Cybern. 52, 367):
//   τ_r·dx/dt = −x − β·v + s + Σ w·y_vicino + k·ε ,   τ_a·dv/dt = −v + y ,   y = min(1, max(0, x))
// y in unità della frequenza massima: la scarica satura per il periodo refrattario (Hodgkin e Huxley 1952); senza tetto due
// neuroni che si eccitano a vicenda crescono senza limite. Nei regimi di Matsuoka del controllo y resta sotto 1 (tetto inattivo).
// Bande [R, DICHIARATE]: costante di membrana τ_r 10–100 ms (Koch 1999, Biophysics of Computation, cap. 1); adattamento
// τ_a 0,1–1 s (Benda e Herz 2003, Neural Comput. 15, 2523). Codifica LOGARITMICA nella banda: un gene in (−1, 1) dà
// τ = τ_min·(τ_max/τ_min)^((g+1)/2). β, w, k sono adimensionali con scala naturale 1 (la perdita −x). La GRN satura (tanh → ±1),
// quindi serve una BANDA finita: β log-uniforme in [10⁻², 10²], w e k lineari in [−10, 10] (un decennio attorno alla scala
// naturale, DICHIARATA, peso ignoto; contiene i regimi di Matsuoka: quiete, ritmo, vincitore unico). La deformazione entra in
// unità della contrazione massima del muscolo (LEGGI.contrazione, 0,3).
export const NEURONE = { tauM: [0.01, 0.1], tauA: [0.1, 1], beta: [1e-2, 1e2], w: 10, k: 10 };
// Quali geni (convenzione DICHIARATA, nascosti in evoluzione.js; il 7 è pleiotropico con la punta della bocca):
//   3 spinta tonica s   7 τ_a   8 τ_r   9 adattamento β   10 accoppiamento w (media dei due capi del legame)   11 guadagno k
export const GENI = { s: 3, tauA: 7, tauR: 8, beta: 9, w: 10, k: 11 };

const usc = (x) => (x > 0 ? (x < 1 ? x : 1) : 0);
const logBanda = ([a, b], g) => a * Math.pow(b / a, (Math.max(-1, Math.min(1, g)) + 1) / 2);
const lineare = (R, g) => R * Math.max(-1, Math.min(1, g));

/** Parametri del neurone di un elemento dai suoi geni (stato della GRN). */
export function parametriNeurone(g) {
  return { s: g[GENI.s] ?? 0, tauR: logBanda(NEURONE.tauM, g[GENI.tauR] ?? 0), tauA: logBanda(NEURONE.tauA, g[GENI.tauA] ?? 0),
    beta: logBanda(NEURONE.beta, g[GENI.beta] ?? 0), k: lineare(NEURONE.k, g[GENI.k] ?? 0) };
}
/** Peso del legame: media dei geni dei due capi (negativo = inibizione). */
export const pesoLegame = (gi, gj) => lineare(NEURONE.w, ((gi[GENI.w] ?? 0) + (gj[GENI.w] ?? 0)) / 2);

/** Attivazione (frazione della forza massima) dal calcio: Hill normalizzata, a(0) = 0, a(1) = 1. */
export function hill(c, f = FIBRE.veloce) {
  if (!(c > 0)) return 0; const cn = Math.pow(c, f.n), kn = Math.pow(f.ca50, f.n);
  return Math.min(1, (cn * (1 + kn)) / (cn + kn));
}
/** Calcio dopo h secondi a comando e costante: esatto (va verso e senza scavalcarlo, la costante non cambia nel sottopasso). */
export function calcio(c, e, h, f = FIBRE.veloce) {
  const tau = e > c ? f.tauAtt : f.tauDis; return e + (c - e) * Math.exp(-h / tau);
}

/** Sottopasso: il più grande h = dt/2^k con h ≤ τ_min/10. */
export function sottopasso(dt, tauMin) { let h = dt, k = 0; while (h > tauMin / 10 && k < 30) { h /= 2; k++; } return { h, n: 1 << k }; }

/**
 * Un passo dt dello strato nervoso del corpo B (stato in B.nx, B.nv; calcio in l.ca; attivazione in l.att).
 * B.g: stato dei geni per elemento; B.legami: { i, j, L0, muscolo }; B.x: posizioni (ferme durante i sottopassi).
 * contrazione: LEGGI.contrazione (scala della deformazione); fibra: riga di FIBRE.
 */
export function passoNervi(B, dt, { contrazione = 0.3, fibra = FIBRE.veloce } = {}) {
  const n = B.n; if (!n) return;
  if (!B.nx || B.nx.length !== n) { B.nx = Float64Array.from({ length: n }, (_, i) => B.nx?.[i] ?? 0); B.nv = Float64Array.from({ length: n }, (_, i) => B.nv?.[i] ?? 0); }
  const P = B.g.map(parametriNeurone);
  // deformazione media dei legami di ogni elemento (propriocezione), in unità della contrazione massima
  const eps = new Float64Array(n), grado = new Float64Array(n), w = B.legami.map((l) => pesoLegame(B.g[l.i], B.g[l.j]));
  for (const l of B.legami) {
    const r = Math.hypot(B.x[3 * l.i] - B.x[3 * l.j], B.x[3 * l.i + 1] - B.x[3 * l.j + 1], B.x[3 * l.i + 2] - B.x[3 * l.j + 2]), e = (r - l.L0) / l.L0 / contrazione;
    eps[l.i] += e; eps[l.j] += e; grado[l.i]++; grado[l.j]++;
  }
  for (let i = 0; i < n; i++) if (grado[i]) eps[i] /= grado[i];
  let tauMin = Infinity; for (const p of P) tauMin = Math.min(tauMin, p.tauR);
  const { h, n: passi } = sottopasso(dt, tauMin), y = new Float64Array(n), ing = new Float64Array(n);
  const er = P.map((p) => Math.exp(-h / p.tauR)), ea = P.map((p) => Math.exp(-h / p.tauA));
  for (let q = 0; q < passi; q++) {
    for (let i = 0; i < n; i++) y[i] = usc(B.nx[i]);
    for (let i = 0; i < n; i++) ing[i] = P[i].s - P[i].beta * B.nv[i] + P[i].k * eps[i];
    B.legami.forEach((l, c) => { ing[l.i] += w[c] * y[l.j]; ing[l.j] += w[c] * y[l.i]; });
    for (let i = 0; i < n; i++) { B.nx[i] = ing[i] + (B.nx[i] - ing[i]) * er[i]; const yi = usc(B.nx[i]); B.nv[i] = yi + (B.nv[i] - yi) * ea[i]; }
    for (const l of B.legami) {
      if (!l.muscolo) { l.ca = 0; continue; }
      const e = Math.min(1, (usc(B.nx[l.i]) + usc(B.nx[l.j])) / 2); l.ca = calcio(l.ca ?? 0, e, h, fibra);
    }
  }
  for (const l of B.legami) l.att = l.muscolo ? hill(l.ca, fibra) : 0;
}

/**
 * Oscillatore di Matsuoka a due neuroni (controllo): stessa integrazione di passoNervi. → { oscilla, periodo (s), ampiezza }.
 * Teoria (Matsuoka 1985; 2011, Biol. Cybern. 104, 297): con s > 0 e inibizione reciproca a, oscilla se 1 + τ_r/τ_a < a < 1 + β.
 */
export function matsuoka({ tauR, tauA, beta, a, s = 1, durata = 40 * tauA, dt = 1e-3 }) {
  const B = { n: 2, x: new Float64Array([0, 0, 0, 1, 0, 0]), nx: new Float64Array([1e-3, 0]), nv: new Float64Array(2), legami: [{ i: 0, j: 1, L0: 1, muscolo: false }] };
  const gInv = (t, [lo, hi]) => 2 * Math.log(t / lo) / Math.log(hi / lo) - 1;
  const g = new Float64Array(12); g[GENI.s] = s; g[GENI.tauR] = gInv(tauR, NEURONE.tauM); g[GENI.tauA] = gInv(tauA, NEURONE.tauA); g[GENI.beta] = gInv(beta, NEURONE.beta); g[GENI.w] = -a / NEURONE.w;
  B.g = [g, g];
  const N = Math.round(durata / dt), serie_ = new Float64Array(N);
  for (let k = 0; k < N; k++) { passoNervi(B, dt); serie_[k] = usc(B.nx[0]) - usc(B.nx[1]); }
  // periodo dai passaggi per zero in salita nella seconda metà; ampiezza = semi-escursione
  const meta = N >> 1, zeri = []; let mx = -Infinity, mn = Infinity;
  for (let k = meta + 1; k < N; k++) { mx = Math.max(mx, serie_[k]); mn = Math.min(mn, serie_[k]); if (serie_[k - 1] < 0 && serie_[k] >= 0) zeri.push(k - 1 + -serie_[k - 1] / (serie_[k] - serie_[k - 1])); }
  const ampiezza = (mx - mn) / 2, oscilla = zeri.length >= 3 && ampiezza > 1e-6 * s;
  return { oscilla, periodo: oscilla ? ((zeri[zeri.length - 1] - zeri[0]) / (zeri.length - 1)) * dt : null, ampiezza };
}

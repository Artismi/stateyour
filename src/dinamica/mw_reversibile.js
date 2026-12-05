// mw_reversibile.js — DINAMICA MOLECOLARE dell'acqua mW, esattamente reversibile e riproducibile bit per bit.
//
// LA LEGGE: il potenziale mW (Molinero e Moore 2009, J. Phys. Chem. B 113, 4008), gli stessi parametri di
// strumenti/acqua_mw.mjs: due corpi e tre corpi di Stillinger e Weber (1985). Le forze sono il gradiente esatto.
// IL METODO: il «leapfrog a interi» di Levesque e Verlet (1993, J. Stat. Phys. 72, 519). Le posizioni sono interi
// (2³² unità per lato della scatola periodica), e così lo spostamento per passo v = x(n) − x(n−1):
//     v(n+1) = v(n) + arrotonda(a(x(n))·Δt²/u)        x(n+1) = x(n) + v(n+1)   (modulo il lato)
// e all'indietro, esattamente:
//     x(n) = x(n+1) − v(n+1)                          v(n) = v(n+1) − arrotonda(a(x(n))·Δt²/u)
// L'arrotondamento è lo stesso nei due versi perché a(x(n)) è la stessa funzione degli stessi interi: N passi avanti
// e N indietro ridanno lo stato di partenza bit per bit, senza perdere niente. Gli interi stanno in Float64 senza
// errore (< 2⁵³). Il passo Δt = 10 fs è quello usato da Molinero e Moore 2009 per mW.
// Lo stato iniziale: le posizioni d'equilibrio (Monte Carlo, src/camera/acqua_mw.js) e le velocità di Maxwell–Boltzmann
// alla T del luogo, dal suo nome di eventi. Così lo stato al passo n è una funzione pura di (luogo, T, n).
import { esp, ln, cosen } from './mate.js'; // (le trascendenti scritte nel progetto: gli stessi bit su ogni motore)
import { MW, MASSE, COPPIE, TRIPLETTE, YUKAWA, RC_SW } from './mw_legge.js';

const KCAL = 0.0019872041;            // costante dei gas, kcal/mol/K
const CONV = 4.184e-4;                // (kcal/mol/Å)/(g/mol) → Å/fs²
export const MASSA = 18.015;          // g/mol (IUPAC)
export const DT = 10;                 // fs (Molinero e Moore 2009)
const U = 2 ** 32;                    // unità intere per lato
const rc = RC_SW;

const U_APERTO = 2 ** -24;            // Å per unità intera nello spazio aperto (interi esatti fino a ±5·10⁸ Å)

/** Crea lo stato: posizioni in Å (Float64Array), T in K, r() esiti in (0,1).
 *  L > 0: scatola periodica di lato L (Å). L = 0: spazio aperto; allora `mobili` (Uint8Array, 1 = si muove) dice chi è
 *  fermo: i fermi fanno da contorno (esercitano forze, non si muovono) e non hanno velocità. */
export function creaStato(posAng, L, T, r, { mobili = null, tipi = null } = {}) {
  const N = posAng.length / 3, u = L > 0 ? L / U : U_APERTO, X = new Float64Array(3 * N), V = new Float64Array(3 * N);
  const mob = mobili || new Uint8Array(N).fill(1), nMob = mob.reduce((a, b) => a + b, 0), tipo = tipi || new Uint8Array(N), massa = Float64Array.from(tipo, (t) => MASSE[t]);
  for (let i = 0; i < 3 * N; i++) X[i] = L > 0 ? ((Math.round(posAng[i] / u) % U) + U) % U : Math.round(posAng[i] / u);
  const gauss = () => Math.sqrt(-2 * ln(r())) * cosen(2 * Math.PI * r());
  const vel = new Float64Array(3 * N);
  for (let i = 0; i < 3 * N; i++) { const a = Math.floor(i / 3); vel[i] = mob[a] ? Math.sqrt((KCAL * T * CONV) / massa[a]) * gauss() : 0; } // Å/fs per asse
  // quantità di moto totale nulla (il gruppo non trasla)
  { let Mt = 0; for (let i = 0; i < N; i++) if (mob[i]) Mt += massa[i];
    for (let e = 0; e < 3; e++) { let p = 0; for (let i = 0; i < N; i++) p += massa[i] * vel[3 * i + e]; p /= Mt; for (let i = 0; i < N; i++) if (mob[i]) vel[3 * i + e] -= p; } }
  for (let i = 0; i < 3 * N; i++) V[i] = Math.round((vel[i] * DT) / u);
  return { N, L, u, X, V, mob, nMob, tipo, massa, ioni: Array.from(tipo.keys()).filter((i) => tipo[i] > 0), n: 0, F: new Float64Array(3 * N), E: 0 };
}

// LE LISTE DEI VICINI (Verlet 1967): chi sta entro rc + pelle. Si rifanno quando qualcuno si è spostato più di metà
// della pelle dall'ultima volta: fino ad allora la lista contiene di sicuro tutte le coppie entro rc. Le forze non
// dipendono dalla lista (ogni coppia è controllata con r < rc), quindi la pelle non cambia un bit del risultato: serve
// solo alla velocità, e avanti e indietro restano l'uno l'inverso dell'altro.
const PELLE = 1; // Å (solo velocità, nessun effetto sui risultati); S.pelle la cambia per uno stato (compito 3: banco_forze.mjs)
// L'ORDINE CANONICO: ogni lista è in ordine crescente d'indice, così l'ordine delle somme delle forze dipende solo dalle
// posizioni d'ora e non da quando la lista è stata fatta (avanti e indietro possono rifarla in momenti diversi).
// LE FERME NON SI MUOVONO: le loro vicine ferme si cercano una volta sola; a ogni nuova lista si cercano solo le vicine delle
// mobili, e alle ferme si aggiungono le mobili che le hanno fra le vicine (la distanza è simmetrica).
function griglia(pos, N, R, per, L0) {
  let L = L0, o = [0, 0, 0];
  if (!per) { // spazio aperto: una scatola che contiene tutti
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < N; i++) for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], pos[3 * i + e]); hi[e] = Math.max(hi[e], pos[3 * i + e]); }
    L = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) + 1e-6; o = lo;
  }
  const nc = Math.max(per ? 3 : 1, Math.floor(L / R)), cel = L / nc, testa = new Int32Array(nc ** 3).fill(-1), dopo = new Int32Array(N);
  const ci = (x, e) => Math.min(nc - 1, Math.max(0, Math.floor((x - o[e]) / cel)));
  for (let i = N - 1; i >= 0; i--) { const k = (ci(pos[3 * i + 2], 2) * nc + ci(pos[3 * i + 1], 1)) * nc + ci(pos[3 * i], 0); dopo[i] = testa[k]; testa[k] = i; }
  const R2 = R * R;
  // le vicine di i fra quelle per cui vale filtro(j)
  return (i, filtro) => {
    const a = ci(pos[3 * i], 0), b = ci(pos[3 * i + 1], 1), c = ci(pos[3 * i + 2], 2), l = [];
    for (let dc = -1; dc <= 1; dc++) for (let db = -1; db <= 1; db++) for (let da = -1; da <= 1; da++) {
      let A = a + da, B = b + db, C = c + dc;
      if (per) { A = (A + nc) % nc; B = (B + nc) % nc; C = (C + nc) % nc; } else if (A < 0 || B < 0 || C < 0 || A >= nc || B >= nc || C >= nc) continue;
      for (let j = testa[(C * nc + B) * nc + A]; j >= 0; j = dopo[j]) { if (j === i || !filtro(j)) continue;
        let x = pos[3 * j] - pos[3 * i], y = pos[3 * j + 1] - pos[3 * i + 1], z = pos[3 * j + 2] - pos[3 * i + 2];
        if (per) { x -= L * Math.round(x / L); y -= L * Math.round(y / L); z -= L * Math.round(z / L); }
        if (x * x + y * y + z * z < R2) l.push(j); }
    }
    return l.sort((x, y) => x - y);
  };
}
function vicini(S, pos) {
  const { N, mob } = S, per = S.L > 0, pelle = S.pelle || PELLE, R = rc + pelle;
  if (!S._mobIdx) S._mobIdx = Int32Array.from(Array.from(mob.keys()).filter((i) => mob[i]));
  const MI = S._mobIdx;
  if (S.liste && S.rif) {
    let m2 = 0; const L = S.L;
    for (const i of MI) { let x = pos[3 * i] - S.rif[3 * i], y = pos[3 * i + 1] - S.rif[3 * i + 1], z = pos[3 * i + 2] - S.rif[3 * i + 2];
      if (L > 0) { x -= L * Math.round(x / L); y -= L * Math.round(y / L); z -= L * Math.round(z / L); } m2 = Math.max(m2, x * x + y * y + z * z); }
    if (Math.sqrt(m2) < pelle / 2) return S.liste;
  }
  const cerca = griglia(pos, N, R, per, S.L);
  if (!S._ferme) { const fisse = (j) => !mob[j]; S._ferme = new Array(N); for (let i = 0; i < N; i++) if (!mob[i]) S._ferme[i] = cerca(i, fisse); }
  const lista = new Array(N), agg = new Map(), tutte = () => true;
  for (const i of MI) { const l = cerca(i, tutte); lista[i] = l; for (const j of l) if (!mob[j]) { let a = agg.get(j); if (!a) agg.set(j, (a = [])); a.push(i); } }
  for (let i = 0; i < N; i++) { if (mob[i]) continue; const a = agg.get(i); lista[i] = a ? S._ferme[i].concat(a).sort((x, y) => x - y) : S._ferme[i]; }
  S.liste = lista; S.rif = Float64Array.from(pos);
  return lista;
}

// IL NUCLEO DELLE FORZE (compito 3): null = i cicli in JavaScript qui sotto; altrimenti quello di forze_wasm.js (WebAssembly,
// la stessa aritmetica nello stesso ordine: gli stessi bit, test/test_forze_wasm.mjs). Chi lo vuole lo carica e chiama usaNucleo.
let NUCLEO = null;
export const usaNucleo = (n) => { NUCLEO = n; };
/** Forze (kcal/mol/Å) ed energia potenziale per particella mobile (kcal/mol) nelle posizioni intere attuali.
 *  Stillinger–Weber per coppie e triplette con i parametri di mw_legge.js (acqua mW e ioni di DeMille e Molinero 2009),
 *  più la Yukawa fra ioni dello stesso segno. Solo i termini con almeno una particella mobile. */
export function forze(S) {
  const { N, L, u, X, F, mob, tipo } = S;
  let pos = S._pos;
  if (!pos || !S._mobIdx) { pos = S._pos = new Float64Array(3 * N); for (let i = 0; i < 3 * N; i++) pos[i] = X[i] * u; }
  else for (const i of S._mobIdx) for (let k = 3 * i; k < 3 * i + 3; k++) pos[k] = X[k] * u; // (le ferme non si muovono)
  F.fill(0);
  const lista = vicini(S, pos), { A, B, a: aSW, gamma } = MW;
  // LA CACHE DELLE LISTE (solo calcolo, gli stessi bit): a ogni nuova lista, (1) le particelle che entrano in qualche termine
  // (mobili, o ferme con una mobile vicina); (2) le GAMBE di ognuna, una per vicina con parametri di coppia, nell'ordine della
  // lista; le gambe fra due ferme, che non cambiano mai, calcolate subito (con le stesse espressioni) e poi solo lette.
  if (S._liste !== lista) {
    if (!S._fisse) S._fisse = new Map(); // (le gambe fra ferme restano valide fra una lista e l'altra)
    const att = [], off = [0], gj = [], fissa = [];
    for (let i = 0; i < N; i++) { if (!(mob[i] || lista[i].some((j) => mob[j]))) continue; att.push(i);
      for (const j of lista[i]) if (COPPIE[tipo[i]][tipo[j]]) { gj.push(j); fissa.push(!mob[i] && !mob[j] ? 1 : 0); }
      off.push(gj.length); }
    const ng = gj.length, gv = new Float64Array(6 * ng), ok = new Uint8Array(ng);
    for (let ii = 0; ii < att.length; ii++) { const i = att[ii]; for (let k = off[ii]; k < off[ii + 1]; k++) { if (!fissa[k]) continue; const j = gj[k], ch = i * N + j; let c = S._fisse.get(ch);
      if (c === undefined) { const P = COPPIE[tipo[i]][tipo[j]];
        let x = pos[3 * j] - pos[3 * i], y = pos[3 * j + 1] - pos[3 * i + 1], z = pos[3 * j + 2] - pos[3 * i + 2];
        if (L > 0) { x -= L * Math.round(x / L); y -= L * Math.round(y / L); z -= L * Math.round(z / L); }
        const r = Math.sqrt(x * x + y * y + z * z), rcij = aSW * P.sigma;
        if (r >= rcij) c = null; else { const d = r - rcij, e3 = esp((gamma * P.sigma) / d); c = [x, y, z, r, e3, (e3 * -gamma * P.sigma) / (d * d)]; }
        S._fisse.set(ch, c); }
      if (c) { ok[k] = 1; for (let e = 0; e < 6; e++) gv[6 * k + e] = c[e]; } } }
    S._liste = lista; S._att = Int32Array.from(att); S._off = Int32Array.from(off); S._gj = Int32Array.from(gj); S._fissa = Uint8Array.from(fissa); S._gv = gv; S._ok = ok;
  }
  const att = S._att, off = S._off, gj = S._gj, gv = S._gv, ok = S._ok, fissa = S._fissa;
  let E = 0;
  if (NUCLEO) E = NUCLEO.sw(S, pos); // (il nucleo in WebAssembly, forze_wasm.js: gli stessi bit; compito 3)
  else {
  for (let ii = 0; ii < att.length; ii++) {
    const i = att[ii], ti = tipo[i];
    for (let k = off[ii]; k < off[ii + 1]; k++) {
      if (fissa[k]) continue;
      const j = gj[k], P = COPPIE[ti][tipo[j]];
      let x = pos[3 * j] - pos[3 * i], y = pos[3 * j + 1] - pos[3 * i + 1], z = pos[3 * j + 2] - pos[3 * i + 2];
      if (L > 0) { x -= L * Math.round(x / L); y -= L * Math.round(y / L); z -= L * Math.round(z / L); }
      const r = Math.sqrt(x * x + y * y + z * z), rcij = aSW * P.sigma;
      if (r >= rcij) { ok[k] = 0; continue; }
      const d = r - rcij, ex = esp(P.sigma / d), e3 = esp((gamma * P.sigma) / d);
      ok[k] = 1; gv[6 * k] = x; gv[6 * k + 1] = y; gv[6 * k + 2] = z; gv[6 * k + 3] = r; gv[6 * k + 4] = e3; gv[6 * k + 5] = (e3 * -gamma * P.sigma) / (d * d);
      if (j > i) { // (fra due ferme non serve: nessuna delle due si muove)
        const s2 = (P.sigma / r) * (P.sigma / r), s4 = s2 * s2, phi = A * P.eps * (B * s4 - 1) * ex;
        const dphi = A * P.eps * ((-4 * B * s4) / r) * ex + phi * (-P.sigma / (d * d));
        E += phi;
        const f = -dphi / r;                                  // forza su j lungo (x,y,z)
        F[3 * j] += f * x; F[3 * j + 1] += f * y; F[3 * j + 2] += f * z;
        F[3 * i] -= f * x; F[3 * i + 1] -= f * y; F[3 * i + 2] -= f * z;
      }
    }
  }
  for (let ii = 0; ii < att.length; ii++) {
    const i = att[ii], Ti = TRIPLETTE[tipo[i]], k0 = off[ii], k1 = off[ii + 1], mi = mob[i];
    for (let ka = k0; ka < k1; ka++) { if (!ok[ka]) continue; for (let kb = ka + 1; kb < k1; kb++) {
      if (!ok[kb]) continue;
      const aj = gj[ka], bj = gj[kb];
      if (!mi && !mob[aj] && !mob[bj]) continue;
      const P3 = Ti[tipo[aj]][tipo[bj]];
      if (!P3) continue;
      const ax0 = gv[6 * ka], ay0 = gv[6 * ka + 1], az0 = gv[6 * ka + 2], ar = gv[6 * ka + 3], ae3 = gv[6 * ka + 4], ade3 = gv[6 * ka + 5];
      const bx0 = gv[6 * kb], by0 = gv[6 * kb + 1], bz0 = gv[6 * kb + 2], br = gv[6 * kb + 3], be3 = gv[6 * kb + 4], bde3 = gv[6 * kb + 5];
      const le = P3.lambda * P3.eps, ab = ar * br, c = (ax0 * bx0 + ay0 * by0 + az0 * bz0) / ab, dc = c - P3.cos0;
      const h = le * dc * dc * ae3 * be3;
      E += h;
      const g = 2 * le * dc * ae3 * be3;                     // ∂h/∂c
      const ga = (le * dc * dc * ade3 * be3) / ar, gb = (le * dc * dc * ae3 * bde3) / br;
      // ∂h/∂a e ∂h/∂b (a = r_j − r_i, b = r_k − r_i)
      const ax = g * (bx0 / ab - (c * ax0) / (ar * ar)) + ga * ax0, ay = g * (by0 / ab - (c * ay0) / (ar * ar)) + ga * ay0, az = g * (bz0 / ab - (c * az0) / (ar * ar)) + ga * az0;
      const bx = g * (ax0 / ab - (c * bx0) / (br * br)) + gb * bx0, by = g * (ay0 / ab - (c * by0) / (br * br)) + gb * by0, bz = g * (az0 / ab - (c * bz0) / (br * br)) + gb * bz0;
      F[3 * aj] -= ax; F[3 * aj + 1] -= ay; F[3 * aj + 2] -= az;
      F[3 * bj] -= bx; F[3 * bj + 1] -= by; F[3 * bj + 2] -= bz;
      F[3 * i] += ax + bx; F[3 * i + 1] += ay + by; F[3 * i + 2] += az + bz;
    } }
  }
  }
  // la Yukawa fra ioni dello stesso segno (pochi: tutte le coppie)
  const I = S.ioni;
  for (let p = 0; p < I.length; p++) for (let q = p + 1; q < I.length; q++) {
    const i = I[p], j = I[q], Y = YUKAWA[tipo[i]][tipo[j]];
    if (!Y || (!mob[i] && !mob[j])) continue;
    let x = pos[3 * j] - pos[3 * i], y = pos[3 * j + 1] - pos[3 * i + 1], z = pos[3 * j + 2] - pos[3 * i + 2];
    if (L > 0) { x -= L * Math.round(x / L); y -= L * Math.round(y / L); z -= L * Math.round(z / L); }
    const r = Math.sqrt(x * x + y * y + z * z);
    if (r >= Y.rc) continue;
    const e = (Y.A * esp(-Y.k * r)) / r, f = (e * (Y.k + 1 / r)) / r; // −dE/dr / r
    E += e;
    F[3 * j] += f * x; F[3 * j + 1] += f * y; F[3 * j + 2] += f * z;
    F[3 * i] -= f * x; F[3 * i + 1] -= f * y; F[3 * i + 2] -= f * z;
  }
  S.E = E / S.nMob; // (nello spazio aperto conta anche l'energia coi fermi: è per particella mobile)
  return S;
}

const incremento = (S, k) => (S.mob[(k / 3) | 0] ? Math.round((S.F[k] * CONV * DT * DT) / (S.massa[(k / 3) | 0] * S.u)) : 0);
const giro = (S, x) => (S.L > 0 ? ((x % U) + U) % U : x);

/** Un passo avanti. */
export function avanti(S) {
  forze(S);
  // (solo le mobili: le ferme hanno V = 0 e incremento 0, quindi X non cambia; gli stessi bit)
  for (const i of S._mobIdx) for (let k = 3 * i; k < 3 * i + 3; k++) { S.V[k] += incremento(S, k); S.X[k] = giro(S, S.X[k] + S.V[k]); }
  S.n++;
  return S;
}
/** Un passo indietro: l'inverso esatto di avanti(). */
export function indietro(S) {
  if (!S._mobIdx) forze(S); // (la prima volta: gli indici delle mobili)
  for (const i of S._mobIdx) for (let k = 3 * i; k < 3 * i + 3; k++) S.X[k] = giro(S, S.X[k] - S.V[k]);
  forze(S);
  for (const i of S._mobIdx) for (let k = 3 * i; k < 3 * i + 3; k++) S.V[k] -= incremento(S, k);
  S.n--;
  return S;
}

const gradi = (S) => 3 * S.nMob - 3;
/** Temperatura cinetica (K) dalla velocità a metà passo, con 3N − 3 gradi di libertà (N le mobili). */
export function temperatura(S) {
  let s = 0; for (let k = 0; k < 3 * S.N; k++) { const v = (S.V[k] * S.u) / DT; s += S.massa[(k / 3) | 0] * v * v; }
  return s / (CONV * KCAL * gradi(S));
}
/** Energia cinetica per molecola mobile (kcal/mol), stessa stima. */
export function cinetica(S) { return (1.5 * KCAL * temperatura(S) * gradi(S)) / (3 * S.nMob); }
/** Le posizioni attuali in Å (nella scatola periodica: dentro [0, L)). */
export function posizioni(S) { return Float64Array.from(S.X, (x) => x * S.u); }

/** La scatola d'equilibrio di src/camera/acqua_mw.js: posizioni in Å e lato in Å. */
export function scatolaMW(T) {
  const L = T.latoNm * 10, b = typeof Buffer !== 'undefined' ? Uint8Array.from(Buffer.from(T.posizioni, 'base64')) : Uint8Array.from(atob(T.posizioni), (c) => c.charCodeAt(0));
  const q = new Int16Array(b.buffer);
  return { pos: Float64Array.from(q, (v) => ((v + 32768) / 65536) * L), L };
}

/** IL RILASSAMENTO (prima della dinamica reversibile): uno stato iniziale che non è all'equilibrio di mW (le molecole
 *  impacchettate di bagno_pieno.js) libera energia mentre si riordina nella rete tetraedrica, e si scalda: misurato nel mare
 *  della prova, ~1700 K senza rilassamento, ancora +30 K dopo 70 passi, all'equilibrio dopo ~1000 passi (10 ps). Si porta
 *  all'equilibrio a T col termostato isocinetico (Woodcock 1971: dopo ogni passo le velocità si riscalano alla T voluta),
 *  finché l'energia potenziale smette di scendere: la media di un blocco non è più bassa di quella del blocco prima oltre
 *  il suo errore (deviazione/√n). Il blocco è 1 ps (100 passi): il tempo di rilassamento della struttura dell'acqua liquida
 *  (Molinero e Moore 2009, la diffusione di mW: una molecola esce dalla gabbia delle vicine in ~1–3 ps).
 *  Si fa un passo alla volta (passoRilassamento) così chi disegna non si ferma: lo stato resta una funzione pura dei passi. */
export function nuovoRilassamento({ blocco = 100, massimo = 5000 } = {}) { return { blocco, massimo, E: [], prima: null, n: 0, finito: false }; }
export function passoRilassamento(S, T, R) {
  avanti(S); const Tk = temperatura(S), f = Tk > 0 ? Math.sqrt(T / Tk) : 1;
  for (let k = 0; k < 3 * S.N; k++) S.V[k] = Math.round(S.V[k] * f);
  R.E.push(S.E); R.n++;
  if (R.E.length === R.blocco) {
    const m = R.E.reduce((a, x) => a + x, 0) / R.blocco, d = Math.sqrt(R.E.reduce((a, x) => a + (x - m) * (x - m), 0) / R.blocco) / Math.sqrt(R.blocco);
    if (R.prima !== null && m > R.prima - d) R.finito = true;
    R.prima = m; R.E = [];
  }
  if (R.n >= R.massimo) R.finito = true;
  return R.finito;
}
/** Tutto il rilassamento d'un fiato (per le prove). Restituisce i passi fatti. */
export function rilassa(S, T, opz) { const R = nuovoRilassamento(opz); while (!passoRilassamento(S, T, R)); S.n = 0; return R.n; }

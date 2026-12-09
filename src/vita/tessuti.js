// tessuti.js — IL CORPO FATTO DI CELLULE: lo zoom dentro un elemento di tessuto (prototipo 13). Dossier: research_notes/Vita/13_tessuti_cellule.md.
//
// Un elemento di tessuto (evoluzione.js, raggio s ~ 1 mm) NON è una pallina a sé: è la media delle sue cellule (regola 2).
//  · COMPOSIZIONE dallo stato dell'elemento (differenziazione): frazioni di tipo cellulare dai geni dell'elemento —
//    muscolo ∝ attivazione media dei suoi legami muscolari, osso = mineralizzazione b, bocca/epitelio duro se g5 > 0,
//    nervo ∝ quanto il suo stato segue quello dei vicini (accoppiamento), il resto tessuto connettivo (molle).
//  · PROPRIETÀ DELL'ELEMENTO dalla composizione: rigidità con la legge logaritmica di Lichtenecker (ln E = Σ fᵢ ln Eᵢ), la stessa
//    forma E = E_molle^(1−b)·E_osso^b già usata (dichiarato: è una legge di miscela dei compositi, fra i limiti di Voigt e Reuss);
//    densità e carbonio come medie in volume (esatte).
//  · ZOOM: un albero a ottanti. Il conteggio di cellule e il conteggio per tipo del padre si ripartiscono fra gli 8 figli con
//    una multinomiale condizionata (estrazioni dalla serie dell'indirizzo): la somma dei figli è ESATTAMENTE il padre.
//    Lo stato genico di ogni cella è quello dell'elemento più una correzione a media nulla (si sottrae la media del campione):
//    la media sui figli è esattamente il padre. Le posizioni stanno dentro il proprio ottante.
// Nessun Math.random: tutto da serie(indirizzo, 'vita/tessuti/…').
//
// SEGUITO 1 — CELLULE ORDINATE (dossier, sezione «Seguito 1»):
//  · OSSO DOVE LO VUOLE IL CAMPO: la frazione d'osso b non è uniforme nell'elemento ma è il campo lineare
//    b(x) = b + ∇b·(x − centro), con ∇b dai vicini del corpo (descriviElemento). Nei figli si ripartiscono le cellule d'osso
//    con probabilità ∝ b(centro del figlio) e le altre ∝ 1 − b(centro): la multinomiale condizionata resta esatta, e senza
//    tagli a [0, 1] la media di b sui figli è il padre (il campo è lineare e gli ottanti simmetrici). Idea dell'osso che segue
//    il carico (Huiskes et al. 2000, Nature 405, 704): qui il segnale è b stesso, nessuna soglia.
//  · ORIENTAMENTO: ogni nodo porta il tensore d'orientamento Q = ⟨n⊗n⟩ delle sue cellule muscolari (traccia 1) e Qo per l'osso.
//    Alla radice Q viene dai legami muscolari dell'elemento (direzioni r̂ dei legami, nematico: segno indifferente), Qo dalla
//    sollecitazione dei legami (peso E·|deformazione|). Figli: Q_c = Q + δ_c, δ_c simmetrica a traccia nulla con scarto
//    σ/√n_c (la fluttuazione della media di n_c cellule) e Σ n_c·δ_c = 0 esatto: la media pesata dei figli è il padre.
//    Cellula: q_i = Q + δ_i (σ, Σδ_i = 0 esatto); l'asse disegnato è l'autovettore principale di q_i.
//  · POSIZIONI: dischi di Poisson (lancio di freccette con esclusione, Bridson 2007) per indirizzo. Il diametro d'esclusione
//    d = 2a·(η/φ)^(1/3): le cellule vere (φ = 0,64) sono deformabili e si toccano, ma un processo d'esclusione sequenziale si
//    blocca a η_J = 0,3841 (Torquato, Uche e Stillinger 2006, Phys. Rev. E 74, 061308) [R]; si usa η = 0,25 [LIBERO, sotto η_J].
//  · ANISOTROPIA: ln E(ê) = Σ_t f_t ln E_t + f_muscolo·ln(ANISOTROPIA)·(3/2)(ê·Q·ê − 1/3): è Lichtenecker sulle cellule
//    (lineare in n⊗n, quindi esatta sulla media) e si annulla da sola se Q = I/3 (cellule non orientate).
import { serie } from '../camera/eredita.js';
import { logEsatto, cosGiro } from '../camera/eventi.js';
import { expEsatto } from './gillespie.js';

export const ANISOTROPIA_MUSCOLO = 10 / 77; // E lungo la fibra / E di traverso del muscolo PASSIVO in trazione: 10 contro 77 kPa a λ = 1,1 (Takaza et al. 2012, via Consensus [Va]); il muscolo passivo è più rigido DI TRAVERSO. (Prima: 2, al contrario e senza fonte.)
export const ETA_ESCLUSIONE = 0.25; // frazione di volume dei dischi d'esclusione [LIBERO, sotto il blocco RSA 0,3841]
export const SIGMA_ORIENTAMENTO = 0.1; // scarto cellula-cellula del tensore d'orientamento [LIBERO, come σ dei geni]
const I3 = [1 / 3, 0, 0, 0, 1 / 3, 0, 0, 0, 1 / 3];
const normale = (u, k) => Math.sqrt(-2 * logEsatto(1 - u(k.v++))) * cosGiro(u(k.v++));
/** Tensore d'orientamento (9 numeri, traccia 1) da direzioni pesate [[v, w]]; nessuna → isotropo. */
export function tensore(dir) {
  const Q = new Array(9).fill(0); let W = 0;
  for (const [v, w] of dir) { const n = Math.hypot(...v); if (!(n > 0) || !(w > 0)) continue; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) Q[3 * a + b] += (w * v[a] * v[b]) / (n * n); W += w; }
  return W > 0 ? Q.map((x) => x / W) : I3.slice();
}
/** Autovettore principale di un tensore simmetrico 3×3 (potenze, 60 giri, partenza fissa). */
export function asse(Q) {
  let v = [0.5773502691896258, 0.5773502691896258, 0.5773502691896258], m = Q.slice(); for (let a = 0; a < 3; a++) m[4 * a] += 1; // (+I: autovalori positivi, stesso autovettore)
  for (let it = 0; it < 60; it++) { const w = [0, 1, 2].map((a) => m[3 * a] * v[0] + m[3 * a + 1] * v[1] + m[3 * a + 2] * v[2]), n = Math.hypot(...w); v = w.map((x) => x / n); }
  return v;
}
/** Correzioni simmetriche a traccia nulla con scarto sd_i e somma pesata Σ w_i·δ_i = 0 esatta. */
function correzioni(pesi, sd, u, k) {
  const D = pesi.map((w, i) => { const d = new Array(9).fill(0); if (!(w > 0)) return d;
    for (let a = 0; a < 3; a++) for (let b = a; b < 3; b++) { const x = sd[i] * normale(u, k); d[3 * a + b] += x; if (a !== b) d[3 * b + a] += x; }
    const t = (d[0] + d[4] + d[8]) / 3; d[0] -= t; d[4] -= t; d[8] -= t; return d; });
  const W = pesi.reduce((s, w) => s + (w > 0 ? w : 0), 0); if (!(W > 0)) return D;
  for (let r = 0; r < 9; r++) { const m = D.reduce((s, d, i) => s + (pesi[i] > 0 ? pesi[i] * d[r] : 0), 0) / W; for (let i = 0; i < D.length; i++) if (pesi[i] > 0) D[i][r] -= m; }
  return D;
}
/** Modulo dell'elemento lungo la direzione ê (Lichtenecker sulle cellule, con l'anisotropia del muscolo orientato). */
export const rigiditaLungo = (f, Q, e) => { const n = Math.hypot(...e), u = e.map((x) => x / n); let eQe = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) eQe += u[a] * Q[3 * a + b] * u[b];
  return rigiditaDa(f) * Math.exp(f.muscolo * Math.log(ANISOTROPIA_MUSCOLO) * 1.5 * (eQe - 1 / 3)); };

export const TIPI = ['connettivo', 'muscolo', 'osso', 'nervo', 'bocca'];
export const RAGGIO_CELLULA = 5e-6; // m (cellule animali 5–10 µm di raggio, banda dichiarata)
export const IMPACCHETTAMENTO = 0.64; // frazione di volume occupata da cellule (impacchettamento casuale di sfere: Scott e Kilgour 1969)
export const MODULO = { connettivo: 1e4, muscolo: 1e4, nervo: 1e4, bocca: 1e4, osso: 17e9 }; // Pa (come corpi.js)
export const DENSITA = { connettivo: 1050, muscolo: 1050, nervo: 1050, bocca: 1050, osso: 2000 }; // kg/m³

/** Frazioni di tipo dall'elemento: { b, attivazione (0..1), bocca (bool), accoppiamento (0..1) } → frazioni che sommano a 1. */
export function composizione({ b = 0, attivazione = 0, bocca = false, accoppiamento = 0 }) {
  const osso = Math.max(0, Math.min(1, b)), resto = 1 - osso;
  const bo = bocca ? 0.2 * resto : 0, mu = Math.max(0, Math.min(1, attivazione)) * (resto - bo), ne = Math.max(0, Math.min(1, accoppiamento)) * 0.2 * (resto - bo - mu);
  const f = { connettivo: resto - bo - mu - ne, muscolo: mu, osso, nervo: ne, bocca: bo };
  return f;
}
/** Rigidità dell'elemento dalla composizione (Lichtenecker): ln E = Σ f ln E_tipo. */
export const rigiditaDa = (f) => Math.exp(TIPI.reduce((s, t) => s + f[t] * Math.log(MODULO[t]), 0));
export const densitaDa = (f) => TIPI.reduce((s, t) => s + f[t] * DENSITA[t], 0);

/** Numero di cellule nell'elemento di raggio s (impacchettamento / volume della cellula). */
export const celluleIn = (s, a = RAGGIO_CELLULA) => Math.round((IMPACCHETTAMENTO * s ** 3) / a ** 3);

/** Conteggi interi per tipo che sommano esattamente a N (metodo dei resti più grandi, deterministico). */
export function conteggi(N, f) {
  const base = TIPI.map((t) => Math.floor(N * f[t])), resti = TIPI.map((t, i) => [N * f[t] - base[i], i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]);
  let manca = N - base.reduce((s, x) => s + x, 0); for (let k = 0; manca > 0; k++, manca--) base[resti[k][1]]++;
  return Object.fromEntries(TIPI.map((t, i) => [t, base[i]]));
}

// BINOMIALE ESATTA (prima: approssimazione normale per n ≥ 64, con la somma esatta ma la legge della fluttuazione no).
// n·p ≥ 10: rigetto trasformato BTRS di Hörmann (1993, J. Stat. Comput. Simul. 46, 101), esatto, con accettazione veloce;
// altrimenti inversione della cumulata con la ricorrenza P(x+1) = P(x)·(n−x)/(x+1)·p/q da P(0) = q^n. Simmetria per p > ½.
// ln k! con la tavola fino a 9 e la serie di Stirling oltre (errore < 10⁻¹²). Solo logEsatto/expEsatto: stessi bit ovunque.
const LNF = (() => { const v = [0]; for (let j = 1; j < 10; j++) v.push(v[j - 1] + logEsatto(j)); return v; })();
const lnFatt = (j) => (j < 10 ? LNF[j] : (j + 0.5) * logEsatto(j + 1) - (j + 1) + 0.9189385332046728 + 1 / (12 * (j + 1)) - 1 / (360 * (j + 1) ** 3) + 1 / (1260 * (j + 1) ** 5));
export function binomiale(n, p, u, k) {
  if (!(p > 0) || n <= 0) return 0; if (p >= 1) return n;
  if (p > 0.5) return n - binomiale(n, 1 - p, u, k);
  const q = 1 - p;
  if (n * p < 10) { let x = 0, P = expEsatto(n * logEsatto(q)), S = P; const v = u(k.v++); while (v >= S && x < n) { P *= ((n - x) / (x + 1)) * (p / q); x++; S += P; } return x; }
  const spq = Math.sqrt(n * p * q), b = 1.15 + 2.53 * spq, a = -0.0873 + 0.0248 * b + 0.01 * p, c = n * p + 0.5, vr = 0.92 - 4.2 / b;
  const alfa = (2.83 + 5.1 / b) * spq, lpq = logEsatto(p / q), m = Math.floor((n + 1) * p), h = lnFatt(m) + lnFatt(n - m);
  for (;;) {
    const U = u(k.v++) - 0.5, V = u(k.v++), us = 0.5 - Math.abs(U), x = Math.floor(((2 * a) / us + b) * U + c);
    if (x < 0 || x > n) continue;
    if (us >= 0.07 && V <= vr) return x;
    if (logEsatto((V * alfa) / (a / (us * us) + b)) <= h - lnFatt(x) - lnFatt(n - x) + (x - m) * lpq) return x;
  }
}

/** Ripartizione multinomiale condizionata di n oggetti in 8 ottanti uguali (binomiali successive, dalla serie u al contatore k). */
function ripartisci(n, u, k, pr = null) {
  const out = new Array(8).fill(0); let resto = n, usata = 0;
  for (let o = 0; o < 7 && resto > 0; o++) {
    const p = pr ? Math.min(1, Math.max(0, pr[o] / (1 - usata))) : 1 / (8 - o); if (pr) usata += pr[o]; let x = 0;
    if (resto < 64) { for (let i = 0; i < resto; i++) if (u(k.v++) < p) x++; }
    else x = binomiale(resto, p, u, k);
    out[o] = x; resto -= x;
  }
  out[7] += resto; return out;
}

/**
 * Un nodo dello zoom: { indirizzo, centro [x,y,z], lato (m), conteggi {tipo: n}, stato (geni medi), livello }.
 * figli(nodo) → 8 nodi i cui conteggi sommano esattamente al padre (per tipo).
 */
export function radice(indirizzo, elemento) {
  const f = composizione(elemento), N = celluleIn(elemento.s);
  const Q = elemento.fibra || I3.slice(), Qo = elemento.carico || I3.slice();
  return { indirizzo: `${indirizzo}/cellule`, centro: elemento.centro, lato: 2 * elemento.s, conteggi: conteggi(N, f), stato: Float64Array.from(elemento.stato), livello: 0, composizione: f, E: rigiditaDa(f), rho: densitaDa(f),
    Q, Qo, b: f.osso, gradB: elemento.gradB || [0, 0, 0], E_fibra: rigiditaLungo(f, Q, asse(Q)) };
}
export function figli(nodo) {
  const u = serie(nodo.indirizzo, 'vita/tessuti/ripartizione'), k = { v: 0 }, parti = {}, h = nodo.lato / 2;
  const centri = Array.from({ length: 8 }, (_, o) => [0, 1, 2].map((d) => nodo.centro[d] + (((o >> d) & 1) ? h / 2 : -h / 2)));
  const g = nodo.gradB || [0, 0, 0], b0 = nodo.b ?? 0, bc = centri.map((c) => Math.min(1, Math.max(0, b0 + g[0] * (c[0] - nodo.centro[0]) + g[1] * (c[1] - nodo.centro[1]) + g[2] * (c[2] - nodo.centro[2]))));
  const norma = (w) => { const S = w.reduce((a, x) => a + x, 0); return S > 0 ? w.map((x) => x / S) : null; }, pOsso = norma(bc), pAltri = norma(bc.map((x) => 1 - x));
  for (const t of TIPI) parti[t] = ripartisci(nodo.conteggi[t], u, k, t === 'osso' ? pOsso : pAltri);
  const uq = serie(nodo.indirizzo, 'vita/tessuti/orientamento'), kq = { v: 0 }, Q = nodo.Q || I3, Qo = nodo.Qo || I3;
  const sd = (n) => (n > 0 ? SIGMA_ORIENTAMENTO / Math.sqrt(n) : 0);
  const dM = correzioni(parti.muscolo, parti.muscolo.map(sd), uq, kq), dO = correzioni(parti.osso, parti.osso.map(sd), uq, kq);
  return centri.map((c, o) => ({ indirizzo: `${nodo.indirizzo}/${o}`, centro: c, lato: h, conteggi: Object.fromEntries(TIPI.map((t) => [t, parti[t][o]])), stato: nodo.stato, livello: nodo.livello + 1,
    b: bc[o], gradB: g, Q: Q.map((x, r) => x + dM[o][r]), Qo: Qo.map((x, r) => x + dO[o][r]) }));
}
export const totale = (nodo) => TIPI.reduce((s, t) => s + nodo.conteggi[t], 0);

/**
 * Le cellule di un nodo-foglia (pochi): posizioni dentro il cubo del nodo, tipo, stato genico = stato del padre + correzione a
 * media nulla (σ dichiarata: variabilità cellula-cellula). → [{ p, tipo, stato, raggio }]
 */
export function cellule(nodo, sigma = 0.1) {
  const n = totale(nodo), u = serie(nodo.indirizzo, 'vita/tessuti/cellule'); let k = 0;
  const g = () => Math.sqrt(-2 * logEsatto(1 - u(k++))) * cosGiro(u(k++));
  const tipi = TIPI.flatMap((t) => new Array(nodo.conteggi[t]).fill(t));
  const G = nodo.stato.length, dev = tipi.map(() => Float64Array.from({ length: G }, () => sigma * g()));
  for (let r = 0; r < G; r++) { const m = dev.reduce((s, d) => s + d[r], 0) / (n || 1); for (const d of dev) d[r] -= m; } // media nulla esatta
  // orientamenti: tensori di cellula a media esatta = tensore del nodo, per muscolo e per osso
  const uq = serie(nodo.indirizzo, 'vita/tessuti/orientamento cellule'), kq = { v: 0 }, Q = nodo.Q || I3, Qo = nodo.Qo || I3;
  const pm = tipi.map((t) => (t === 'muscolo' ? 1 : 0)), po = tipi.map((t) => (t === 'osso' ? 1 : 0));
  const dM = correzioni(pm, pm.map(() => SIGMA_ORIENTAMENTO), uq, kq), dO = correzioni(po, po.map(() => SIGMA_ORIENTAMENTO), uq, kq);
  const P = posizioni(nodo, n);
  return tipi.map((t, i) => { const q = t === 'muscolo' ? Q.map((x, r) => x + dM[i][r]) : t === 'osso' ? Qo.map((x, r) => x + dO[i][r]) : null;
    return { tipo: t, raggio: RAGGIO_CELLULA, stato: dev[i].map((x, r) => nodo.stato[r] + x), p: P[i], q, asse: q ? asse(q) : null }; });
}
/** Diametro d'esclusione delle posizioni (vedi l'intestazione). */
export const esclusione = (a = RAGGIO_CELLULA) => 2 * a * Math.cbrt(ETA_ESCLUSIONE / IMPACCHETTAMENTO);
/**
 * n posizioni nel cubo del nodo, a distanza ≥ esclusione (lancio di freccette con griglia di Bridson 2007, tiri dalla serie
 * dell'indirizzo). Il diametro è scalato con la densità vera del nodo (n/lato³), così η resta 0,25 anche dove i conteggi
 * fluttuano. Se i tiri si esaurissero (non deve accadere sotto il blocco) l'errore è dichiarato, non nascosto.
 */
export function posizioni(nodo, n) {
  const L = nodo.lato, u = serie(nodo.indirizzo, 'vita/tessuti/posizioni'); let k = 0;
  const d = n > 0 ? Math.cbrt((6 * ETA_ESCLUSIONE * L ** 3) / (Math.PI * n)) : 0, cella = d / Math.sqrt(3) || L, m = Math.max(1, Math.floor(L / cella)), g = new Map(), P = [];
  const chiave = (i, j, l) => (i * m + j) * m + l, idx = (x) => Math.min(m - 1, Math.max(0, Math.floor((x / L) * m)));
  for (let q = 0; q < n; q++) {
    let ok = false;
    for (let t = 0; t < 100000 && !ok; t++) {
      const x = [u(k++) * L, u(k++) * L, u(k++) * L], c = x.map(idx), r = Math.ceil(d / (L / m)); ok = true;
      for (let a = -r; a <= r && ok; a++) for (let b = -r; b <= r && ok; b++) for (let e = -r; e <= r && ok; e++) {
        const lst = g.get(chiave(c[0] + a, c[1] + b, c[2] + e)); if (lst) for (const y of lst) if ((x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2 + (x[2] - y[2]) ** 2 < d * d) { ok = false; break; } }
      if (ok) { const key = chiave(...c); if (!g.has(key)) g.set(key, []); g.get(key).push(x); P.push(x); }
    }
    if (!ok) throw new Error(`tessuti: posizioni esaurite al punto ${q} di ${n}`);
  }
  return P.map((x) => x.map((v, i) => nodo.centro[i] - L / 2 + v));
}

/**
 * L'aggancio con i corpi (evoluzione.js): descrive l'elemento i del corpo B per lo zoom. attivazione = media dei suoi legami
 * muscolari; accoppiamento = quanto il suo stato segue quello dei vicini legati (1 − scarto medio/2, in [0, 1]).
 */
export function descriviElemento(B, i, s) {
  const vic = B.legami.filter((l) => l.i === i || l.j === i), mus = vic.filter((l) => l.muscolo);
  const att = mus.length ? mus.reduce((u, l) => u + (l.att ?? 0), 0) / mus.length : 0, g = B.g[i];
  let sc = 0; for (const l of vic) { const h = B.g[l.i === i ? l.j : l.i]; let d = 0; for (let r = 0; r < g.length; r++) d += Math.abs(g[r] - h[r]) / g.length; sc += d / vic.length; }
  const r = (l) => { const j = l.i === i ? l.j : l.i; return [0, 1, 2].map((d) => B.x[3 * j + d] - B.x[3 * i + d]); };
  const fibra = tensore(mus.map((l) => [r(l), 1])), carico = tensore(vic.map((l) => { const v = r(l), d = Math.hypot(...v); return [v, (l.E ?? 1) * Math.abs((d - l.L0) / l.L0)]; }));
  // ∇b dai vicini: (3/N)·Σ Δb·r/|r|² (esatto per vicini disposti in modo isotropo; dichiarato)
  const gradB = [0, 0, 0]; for (const l of vic) { const v = r(l), j = l.i === i ? l.j : l.i, d2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2; for (let d = 0; d < 3; d++) gradB[d] += (3 / vic.length) * (B.b[j] - B.b[i]) * v[d] / d2; }
  return { s, centro: [B.x[3 * i], B.x[3 * i + 1], B.x[3 * i + 2]], stato: g, b: B.b[i], attivazione: att, bocca: g[5] > 0, accoppiamento: vic.length ? Math.max(0, 1 - sc / 2) : 0, fibra, carico, gradB };
}

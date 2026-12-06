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
import { serie } from '../camera/eredita.js';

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

/** Ripartizione multinomiale condizionata di n oggetti in 8 ottanti uguali (binomiali successive, dalla serie u al contatore k). */
function ripartisci(n, u, k) {
  const out = new Array(8).fill(0); let resto = n;
  for (let o = 0; o < 7 && resto > 0; o++) {
    const p = 1 / (8 - o); let x = 0;
    if (resto < 64) { for (let i = 0; i < resto; i++) if (u(k.v++) < p) x++; }
    else { const m = resto * p, sd = Math.sqrt(resto * p * (1 - p)), z = Math.sqrt(-2 * Math.log(1 - u(k.v++))) * Math.cos(2 * Math.PI * u(k.v++)); x = Math.max(0, Math.min(resto, Math.round(m + sd * z))); }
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
  return { indirizzo: `${indirizzo}/cellule`, centro: elemento.centro, lato: 2 * elemento.s, conteggi: conteggi(N, f), stato: Float64Array.from(elemento.stato), livello: 0, composizione: f, E: rigiditaDa(f), rho: densitaDa(f) };
}
export function figli(nodo) {
  const u = serie(nodo.indirizzo, 'vita/tessuti/ripartizione'), k = { v: 0 }, parti = {};
  for (const t of TIPI) parti[t] = ripartisci(nodo.conteggi[t], u, k);
  const h = nodo.lato / 2;
  return Array.from({ length: 8 }, (_, o) => {
    const c = [0, 1, 2].map((d) => nodo.centro[d] + (((o >> d) & 1) ? h / 2 : -h / 2));
    return { indirizzo: `${nodo.indirizzo}/${o}`, centro: c, lato: h, conteggi: Object.fromEntries(TIPI.map((t) => [t, parti[t][o]])), stato: nodo.stato, livello: nodo.livello + 1 };
  });
}
export const totale = (nodo) => TIPI.reduce((s, t) => s + nodo.conteggi[t], 0);

/**
 * Le cellule di un nodo-foglia (pochi): posizioni dentro il cubo del nodo, tipo, stato genico = stato del padre + correzione a
 * media nulla (σ dichiarata: variabilità cellula-cellula). → [{ p, tipo, stato, raggio }]
 */
export function cellule(nodo, sigma = 0.1) {
  const n = totale(nodo), u = serie(nodo.indirizzo, 'vita/tessuti/cellule'); let k = 0;
  const g = () => Math.sqrt(-2 * Math.log(1 - u(k++))) * Math.cos(2 * Math.PI * u(k++));
  const tipi = TIPI.flatMap((t) => new Array(nodo.conteggi[t]).fill(t));
  const G = nodo.stato.length, dev = tipi.map(() => Float64Array.from({ length: G }, () => sigma * g()));
  for (let r = 0; r < G; r++) { const m = dev.reduce((s, d) => s + d[r], 0) / (n || 1); for (const d of dev) d[r] -= m; } // media nulla esatta
  return tipi.map((t, i) => ({ tipo: t, raggio: RAGGIO_CELLULA, stato: dev[i].map((x, r) => nodo.stato[r] + x), p: [0, 1, 2].map((d) => nodo.centro[d] + (u(k++) - 0.5) * nodo.lato) }));
}

/**
 * L'aggancio con i corpi (evoluzione.js): descrive l'elemento i del corpo B per lo zoom. attivazione = media dei suoi legami
 * muscolari; accoppiamento = quanto il suo stato segue quello dei vicini legati (1 − scarto medio/2, in [0, 1]).
 */
export function descriviElemento(B, i, s) {
  const vic = B.legami.filter((l) => l.i === i || l.j === i), mus = vic.filter((l) => l.muscolo);
  const att = mus.length ? mus.reduce((u, l) => u + (l.att ?? 0), 0) / mus.length : 0, g = B.g[i];
  let sc = 0; for (const l of vic) { const h = B.g[l.i === i ? l.j : l.i]; let d = 0; for (let r = 0; r < g.length; r++) d += Math.abs(g[r] - h[r]) / g.length; sc += d / vic.length; }
  return { s, centro: [B.x[3 * i], B.x[3 * i + 1], B.x[3 * i + 2]], stato: g, b: B.b[i], attivazione: att, bocca: g[5] > 0, accoppiamento: vic.length ? Math.max(0, 1 - sc / 2) : 0 };
}

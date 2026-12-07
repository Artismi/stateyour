// trasporto.js — OSSIGENO E NUTRIMENTO DENTRO IL CORPO (prototipo 15, passo 1). Dossier: research_notes/Vita/15_zone_trasporto_organi.md.
//
// Il corpo è un GRAFO di moduli (volumi finiti): nodi con volume V e consumo (Michaelis–Menten, Km = 0 → ordine zero),
// lati interni con conduttanza D·A/d, lati di bordo verso il mezzo esterno a concentrazione fissata. Nessun organo scritto:
// un modulo è IPOSSICO se la sua concentrazione stazionaria scende sotto la soglia; che cosa ne segue lo decidono le leggi
// dei prototipi successivi (costo, morte, condotti adattivi).
// Leggi lette altrove: D_O₂ (profili.js), O₂ sciolto (Henry, ecosistemi.js), consumo minimo dal mantenimento (P8).
import { D_O2 } from './profili.js';

/**
 * Grafo. nodi: [{ V (m³), Vmax (mol m⁻³ s⁻¹), Km (mol/m³) }]; lati: [{ i, j, g (m³/s = D·A/d) }];
 * bordi: [{ i, g, C (mol/m³) }] (verso un serbatoio a concentrazione fissata).
 */
export const grafo = (nodi, lati, bordi) => ({ nodi, lati, bordi });

const consumo = (n, C) => (C <= 0 ? 0 : n.Km > 0 ? (n.Vmax * C) / (n.Km + C) : n.Vmax);

/** Flussi netti (mol/s) entranti in ogni nodo e scambio col bordo, alla concentrazione C. */
function flussi(G, C) {
  const F = new Float64Array(C.length); let bordo = 0;
  for (const l of G.lati) { const q = l.g * (C[l.j] - C[l.i]); F[l.i] += q; F[l.j] -= q; }
  for (const b of G.bordi) { const q = b.g * (b.C - C[b.i]); F[b.i] += q; bordo += q; }
  return { F, bordo };
}

/**
 * Passo esplicito dt (s): C ← C + dt·(F/V − consumo). Il consumo non porta C sotto zero (si consuma al più quel che c'è).
 * Bilancio tenuto in S: { ingresso (mol dal bordo), consumato (mol) }.
 */
export function passo(G, C, dt, S = { ingresso: 0, consumato: 0 }) {
  const { F, bordo } = flussi(G, C); let cons = 0;
  for (let i = 0; i < C.length; i++) {
    const n = G.nodi[i], dis = C[i] * n.V + dt * F[i], k = Math.min(dt * consumo(n, C[i]) * n.V, Math.max(0, dis));
    C[i] = (dis - k) / n.V; cons += k;
  }
  somma(S, 'consumato', cons); somma(S, 'ingresso', dt * bordo); return S;
}
// somma compensata (Neumaier) dei bilanci: milioni di addendi in un accumulatore che cresce perdono ~10⁻¹¹ con la somma ingenua
function somma(S, k, x) { const c = `_${k}`, t = S[k] + x; S[c] = (S[c] ?? 0) + (Math.abs(S[k]) >= Math.abs(x) ? S[k] - t + x : x - t + S[k]); S[k] = t; }
/** Valore compensato di un bilancio. */
export const bilancio = (S, k) => S[k] + (S[`_${k}`] ?? 0);

/**
 * Stato stazionario per Gauss–Seidel con sovrarilassamento, consumo con C ≥ 0 (complementarità: dove l'ossigeno non basta
 * C = 0 e il consumo è quello che arriva). → { C, iterazioni, residuo }
 */
export function stazionario(G, { omega = 1.9, tol = 1e-13, max = 2e6 } = {}) {
  const N = G.nodi.length, C = new Float64Array(N), diag = new Float64Array(N), vic = Array.from({ length: N }, () => []), fonte = new Float64Array(N);
  for (const l of G.lati) { diag[l.i] += l.g; diag[l.j] += l.g; vic[l.i].push([l.j, l.g]); vic[l.j].push([l.i, l.g]); }
  for (const b of G.bordi) { diag[b.i] += b.g; fonte[b.i] += b.g * b.C; }
  const scala = Math.max(...G.bordi.map((b) => b.C), 1e-300);
  let it = 0, delta = Infinity;
  for (; it < max && delta > tol * scala; it++) {
    delta = 0;
    for (let i = 0; i < N; i++) {
      let s = fonte[i]; for (const [j, g] of vic[i]) s += g * C[j];
      const n = G.nodi[i], m = n.Km > 0 ? null : n.Vmax * n.V;
      // ordine zero: C = (s − M V)/diag se positivo, altrimenti 0. Michaelis–Menten: linearizzato attorno al valore corrente.
      let nuovo = m !== null ? (s - m) / diag[i] : s / (diag[i] + (n.Vmax * n.V) / (n.Km + Math.max(C[i], 0)));
      nuovo = Math.max(0, C[i] + omega * (nuovo - C[i]));
      delta = Math.max(delta, Math.abs(nuovo - C[i])); C[i] = nuovo;
    }
  }
  return { C, iterazioni: it, residuo: delta / scala };
}

/**
 * Corpo a moduli su reticolo cubico di passo h: celle occupate (chiavi "i,j,k"), mezzo esterno a C_est su ogni faccia libera
 * (distanza h/2), consumo Vmax per modulo. → grafo, con nodi nell'ordine di `celle`.
 */
export function corpoReticolo(celle, h, { D = D_O2, Cest, Vmax, Km = 0 }) {
  const id = new Map(celle.map((c, i) => [c.join(), i])), nodi = celle.map(() => ({ V: h ** 3, Vmax, Km })), lati = [], bordi = [];
  celle.forEach((c, i) => {
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const j = id.get([c[0] + dx, c[1] + dy, c[2] + dz].join());
      if (j === undefined) bordi.push({ i, g: (D * h * h) / (h / 2), C: Cest });
      else if (j > i) lati.push({ i, j, g: (D * h * h) / h });
    }
  });
  return grafo(nodi, lati, bordi);
}

/** Sfera di raggio R in moduli di lato h (centri dentro la sfera). */
export function sfera(R, h) {
  const n = Math.ceil(R / h), out = [];
  for (let k = -n; k <= n; k++) for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (Math.hypot(i, j, k) * h <= R) out.push([i, j, k]);
  return out;
}

/** Frazione di moduli ipossici (C < soglia). */
export const ipossici = (C, soglia) => C.reduce((s, x) => s + (x < soglia ? 1 : 0), 0) / C.length;

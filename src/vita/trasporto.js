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

// ── PASSO 2: CONDOTTI ADATTIVI (Hu e Cai 2013; Tero et al. 2007). Nessun vaso scritto: ogni lato del reticolo ha una conduttanza
// che cresce col flusso che lo attraversa e si atrofizza (costo del liquido) dove non passa niente; il flusso nasce dalla domanda
// dei moduli senza ossigeno (risposta all'ipossia). La legge di Murray NON è imposta: si misura.

/** Pressioni su un grafo (lati {i, j, C}) con portate nette q (Σq = 0), nodo 0 a pressione 0: gradiente coniugato. */
export function pressioni(N, lati, q, { tol = 1e-12, max = 20000 } = {}) {
  const A = (x, y) => { y.fill(0); for (const l of lati) { const d = l.C * (x[l.i] - x[l.j]); y[l.i] += d; y[l.j] -= d; } y[0] = x[0]; };
  const p = new Float64Array(N), r = Float64Array.from(q), Ap = new Float64Array(N); r[0] = 0;
  const d = r.slice(); let rr = r.reduce((s, x) => s + x * x, 0); const r0 = Math.sqrt(rr) || 1;
  for (let it = 0; it < max && Math.sqrt(rr) > tol * r0; it++) {
    A(d, Ap); const a = rr / d.reduce((s, x, i) => s + x * Ap[i], 0);
    for (let i = 0; i < N; i++) { p[i] += a * d[i]; r[i] -= a * Ap[i]; }
    const nuovo = r.reduce((s, x) => s + x * x, 0), b = nuovo / rr; rr = nuovo; for (let i = 0; i < N; i++) d[i] = r[i] + b * d[i];
  }
  return p;
}

/** Domanda d'ossigeno non soddisfatta per modulo (mol/s) dallo stazionario diffusivo: M·V − afflusso, solo dove C = 0. */
export function deficit(G, C) {
  const { F } = flussi(G, C);
  return G.nodi.map((n, i) => (C[i] > 0 ? 0 : Math.max(0, consumo(n, 1) * n.V - F[i])));
}

/**
 * Rete adattiva sul reticolo del corpo. G: grafo di corpoReticolo; dom: domanda per nodo (mol/s); Cs: O₂ del liquido (mol/m³).
 * o: { h, mu, k (permeabilità, m²), b (W/m³, costo del liquido), passi, alfa }. → { lati: [{ i, j, C, Q }], Cmin, condotti }
 */
export function reteAdattiva(G, dom, Cs, { h, mu = 8.9e-4, k = 1e-17, b = 1e4, gamma = 0.5, passi = 3000, alfa = 0.05 } = {}) {
  const N = G.nodi.length, Cmin = (k * h) / mu, c0 = b * Math.PI * h * Math.sqrt((8 * mu * h) / Math.PI); // b·πr²h = c0·C^½ con C = πr⁴/(8μh)
  const lati = G.lati.map((l) => ({ i: l.i, j: l.j, C: Cmin, Q: 0 })), bordo = [...new Set(G.bordi.map((x) => x.i))];
  const q = new Float64Array(N), tot = dom.reduce((s, x) => s + x / Cs, 0);
  dom.forEach((x, i) => (q[i] -= x / Cs)); for (const i of bordo) q[i] += tot / bordo.length;
  if (!(tot > 0)) return { lati, Cmin, condotti: 0, portata: 0 };
  for (let t = 0; t < passi; t++) {
    const p = pressioni(N, lati, q);
    let sMax = 0; for (const l of lati) { l.Q = l.C * (p[l.i] - p[l.j]); const s = (l.Q * l.Q) / (l.C * l.C) / (c0 * gamma * l.C ** (gamma - 1)); sMax = Math.max(sMax, s); }
    // passo in ln C con la scala del termine di costo: stabile e indipendente dalle unità
    for (const l of lati) { const g = (l.Q * l.Q) / (l.C * l.C) / (c0 * gamma * l.C ** (gamma - 1)) - 1; l.C = Math.max(Cmin, l.C * Math.exp(alfa * Math.max(-1, Math.min(1, g)))); }
  }
  const p = pressioni(N, lati, q); for (const l of lati) l.Q = l.C * (p[l.i] - p[l.j]);
  return { lati, Cmin, condotti: lati.filter((l) => l.C > 10 * Cmin).length, portata: tot };
}

/** Esponente di Murray misurato alle biforcazioni (un lato entrante, due uscenti, tutti condotti): x con r0^x = r1^x + r2^x. */
export function esponenteMurray(rete) {
  const cond = rete.lati.filter((l) => l.C > 10 * rete.Cmin), per = new Map();
  for (const l of cond) for (const [n, s] of [[l.i, -1], [l.j, 1]]) (per.get(n) ?? per.set(n, []).get(n)).push({ r: l.C ** 0.25, entra: s * l.Q > 0, Q: Math.abs(l.Q) });
  const xs = [];
  for (const v of per.values()) {
    if (v.length !== 3) continue; const e = v.filter((x) => x.entra), u = v.filter((x) => !x.entra);
    const [g, a, c] = e.length === 1 ? [e[0], u[0], u[1]] : u.length === 1 ? [u[0], e[0], e[1]] : [];
    if (!g || Math.min(a.Q, c.Q) < 0.05 * g.Q) continue;
    let lo = 0.5, hi = 20; const f = (x) => g.r ** x - a.r ** x - c.r ** x; if (f(lo) * f(hi) > 0) continue;
    for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; } xs.push((lo + hi) / 2);
  }
  xs.sort((x, y) => x - y); return { mediana: xs.length ? xs[xs.length >> 1] : null, n: xs.length };
}

// ── PASSO 2b: L'OSSIGENO VIAGGIA NEI CONDOTTI. Avvezione sopravvento lungo i lati con portata Q, liquido che entra in superficie
// a C_s ed esce dai moduli che lo richiamano (ritorno venoso). Stazionario con C ≥ 0.

/** Portate nette per nodo della rete (q > 0 entra dalla superficie, q < 0 esce dal modulo). */
export function portate(G, dom, Cs) {
  const N = G.nodi.length, q = new Float64Array(N), bordo = [...new Set(G.bordi.map((x) => x.i))], tot = dom.reduce((s, x) => s + x / Cs, 0);
  dom.forEach((x, i) => (q[i] -= x / Cs)); if (tot > 0) for (const i of bordo) q[i] += tot / bordo.length;
  return q;
}

/** Stazionario con diffusione, avvezione (lati {i, j, Q}: Q > 0 da i a j), ingressi q e consumo. → { C, bilancio } */
export function stazionarioAvvettivo(G, rete, q, Cs, { omega = 1.5, tol = 1e-13, max = 2e6 } = {}) {
  const N = G.nodi.length, C = new Float64Array(N), diag = new Float64Array(N), vic = Array.from({ length: N }, () => []), fonte = new Float64Array(N);
  for (const l of G.lati) { diag[l.i] += l.g; diag[l.j] += l.g; vic[l.i].push([l.j, l.g]); vic[l.j].push([l.i, l.g]); }
  for (const b of G.bordi) { diag[b.i] += b.g; fonte[b.i] += b.g * b.C; }
  for (const l of rete.lati) { const [a, b, Q] = l.Q >= 0 ? [l.i, l.j, l.Q] : [l.j, l.i, -l.Q]; if (Q === 0) continue; diag[a] += Q; vic[b].push([a, Q]); }
  for (let i = 0; i < N; i++) { if (q[i] > 0) fonte[i] += q[i] * Cs; else diag[i] += -q[i]; }
  let it = 0, delta = Infinity;
  for (; it < max && delta > tol * Cs; it++) {
    delta = 0;
    for (let i = 0; i < N; i++) {
      let s = fonte[i]; for (const [j, g] of vic[i]) s += g * C[j];
      const n = G.nodi[i], nuovo = Math.max(0, C[i] + omega * ((n.Km > 0 ? s / (diag[i] + (n.Vmax * n.V) / (n.Km + Math.max(C[i], 0))) : (s - n.Vmax * n.V) / diag[i]) - C[i]));
      delta = Math.max(delta, Math.abs(nuovo - C[i])); C[i] = nuovo;
    }
  }
  // bilancio: ingressi (bordo diffusivo, liquido in superficie) − uscita col liquido − consumo effettivo (= afflusso netto dove C = 0)
  let inD = 0, inL = 0, outL = 0, cons = 0; const F = new Float64Array(N);
  for (const b of G.bordi) { const x = b.g * (b.C - C[b.i]); inD += x; F[b.i] += x; }
  for (const l of G.lati) { const x = l.g * (C[l.j] - C[l.i]); F[l.i] += x; F[l.j] -= x; }
  for (const l of rete.lati) { const [a, b, Q] = l.Q >= 0 ? [l.i, l.j, l.Q] : [l.j, l.i, -l.Q]; F[a] -= Q * C[a]; F[b] += Q * C[a]; }
  for (let i = 0; i < N; i++) { if (q[i] > 0) { inL += q[i] * Cs; F[i] += q[i] * Cs; } else { outL += -q[i] * C[i]; F[i] -= -q[i] * C[i]; } const M = consumo(G.nodi[i], 1) * G.nodi[i].V; cons += C[i] > 0 ? M : Math.min(M, Math.max(0, F[i])); }
  return { C, iterazioni: it, bilancio: { inD, inL, outL, cons } };
}

/**
 * Il ciclo vasi–anossia: domanda dalla diffusione → rete → stazionario con avvezione → il deficit rimasto si aggiunge alla
 * domanda → … per `giri` volte. → { giri: [{ anossici, condotti, pompa (W) }], rete, C, bilancio }
 */
export function cicloVasi(G, Cs, { giri = 4, arresto = 0, ...o } = {}) {
  let C = stazionario(G).C, dom = deficit(G, C), rete = null, ult = null; const storia = [{ anossici: ipossici(C, 1e-300), condotti: 0, pompa: 0 }];
  for (let g = 0; g < giri; g++) {
    rete = reteAdattiva(G, dom, Cs, o); const q = portate(G, dom, Cs); ult = stazionarioAvvettivo(G, rete, q, Cs); C = ult.C;
    storia.push({ anossici: ipossici(C, 1e-300), condotti: rete.condotti, pompa: rete.lati.reduce((s, l) => s + (l.Q * l.Q) / l.C, 0) });
    // criterio d'arresto (passo 2c): la frazione anossica cambia meno di `arresto` fra due giri
    if (arresto > 0 && Math.abs(storia.at(-1).anossici - storia.at(-2).anossici) < arresto) break;
    const d = deficitAvvettivo(G, rete, q, Cs, C); dom = dom.map((x, i) => x + d[i]);
  }
  return { giri: storia, rete, C, bilancio: ult?.bilancio };
}

/** Deficit con avvezione: M·V − afflusso netto (diffusione + liquido) dove C = 0. */
function deficitAvvettivo(G, rete, q, Cs, C) {
  const N = G.nodi.length, F = new Float64Array(N);
  for (const b of G.bordi) F[b.i] += b.g * (b.C - C[b.i]);
  for (const l of G.lati) { const x = l.g * (C[l.j] - C[l.i]); F[l.i] += x; F[l.j] -= x; }
  for (const l of rete.lati) { const [a, b, Q] = l.Q >= 0 ? [l.i, l.j, l.Q] : [l.j, l.i, -l.Q]; F[a] -= Q * C[a]; F[b] += Q * C[a]; }
  for (let i = 0; i < N; i++) F[i] += q[i] > 0 ? q[i] * Cs : q[i] * C[i];
  return G.nodi.map((n, i) => (C[i] > 0 ? 0 : Math.max(0, consumo(n, 1) * n.V - F[i])));
}

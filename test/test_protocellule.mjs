// test_protocellule.mjs — LA SINCRONIZZAZIONE DELLE PROTOCELLULE (compito 6c; soglie nel dossier research_notes/Ricerca e
// sviluppo/6_reazioni_raf_protocellule.md §c, fissate prima): C1 la mappa esatta X_{k+1} = (X_k + X*)/2 derivata dall'eq.
// 2.8 di Carletti et al. 2008, per β = 1 (esatto) e β = 2/3 (RK4 con la stima di Richardson); C2 due replicatori: la
// durata tende a ln 2/λ_max e X alla direzione dell'autovettore di Perron.
import { generazioniEsatte, generazioniRK4 } from '../src/dinamica/protocellule.js';
let ok = true; const prova = (n, c, i = '') => { console.log(`${c ? 'ok ' : 'NO '} ${n} ${i}`); if (!c) ok = false; };
const EPS = 2 ** -52, K = 40, eta = 1, alfa = 1, theta = 2, Xs = (theta * eta) / (2 * alfa);
for (const X0 of [0.1, 10]) {
  const g = generazioniEsatte({ M: [[eta]], alfa: [alfa], theta, X0: [X0], generazioni: K });
  let peggio = 0, peggioT = 0, sT = 0;
  g.forEach((x, k) => { const r = (x.X[0] - Xs) / (X0 - Xs); peggio = Math.max(peggio, Math.abs(r - 2 ** -k) / (64 * EPS * Math.max(1, k)));
    if (k < K) { const bound = (Math.abs(X0 - Xs) * 2 ** -k) / (Xs * eta) + 64 * EPS * Math.max(1, k); const e = Math.abs(x.dT - Math.LN2 / eta); peggioT = Math.max(peggioT, e / bound); if (k === K - 1) sT = e; } });
  prova(`C1 β = 1, X₀ = ${X0}: lo scarto si dimezza`, peggio <= 1, `peggior rapporto errore/soglia ${peggio.toFixed(3)}`);
  prova(`C1 β = 1, X₀ = ${X0}: ΔT → ln 2/η`, peggioT <= 1, `|ΔT₃₉ − ln 2| = ${sT.toExponential(2)}, peggior rapporto ${peggioT.toFixed(3)}`);
  // β = 2/3: RK4 a h e h/2; l'errore di RK4 stimato con Richardson |r_h − r_{h/2}|/15
  const h = 1e-3, a = generazioniRK4({ eta, alfa, theta, beta: 2 / 3, X0, generazioni: K, h }), b = generazioniRK4({ eta, alfa, theta, beta: 2 / 3, X0, generazioni: K, h: h / 2 });
  let p23 = 0;
  b.forEach((x, k) => { if (k < 1) return; const r = (x.X[0] - Xs) / (X0 - Xs), rh = (a[k].X[0] - Xs) / (X0 - Xs), rich = Math.abs(rh - r) / 15;
    p23 = Math.max(p23, Math.abs(r - 2 ** -k) / (rich + 64 * EPS * k + 1e-300)); });
  prova(`C1 β = 2/3, X₀ = ${X0}: lo scarto si dimezza (RK4)`, p23 <= 1, `peggior rapporto errore/soglia ${p23.toFixed(3)}`);
}
for (const [nome, M] of [['M₁ (positiva)', [[1, 0.5], [0.3, 0.8]]], ['M₂ (un termine negativo)', [[1, -0.2], [0.4, 0.6]]]]) {
  const [[a, b], [c, d]] = M, tr = a + d, det = a * d - b * c, l1 = (tr + Math.sqrt(tr * tr - 4 * det)) / 2;
  let v = Math.abs(b) > Math.abs(c) ? [b, l1 - a] : [l1 - d, c]; const nv = Math.hypot(...v); v = v.map((x) => (x * Math.sign(v[0])) / nv);
  const g = generazioniEsatte({ M, alfa: [1, 1], theta: 2, X0: [1, 0.1], generazioni: K }), x = g[K].X, nx = Math.hypot(...x), dir = x.map((y) => y / nx);
  const eT = Math.abs(g[K - 1].dT / (Math.LN2 / l1) - 1), eV = Math.hypot(dir[0] - v[0], dir[1] - v[1]);
  prova(`C2 ${nome}: ΔT → ln 2/λ_max`, eT <= 1e-9, `λ_max = ${l1.toFixed(6)}, errore relativo ${eT.toExponential(2)}`);
  prova(`C2 ${nome}: X → autovettore di Perron`, eV <= 1e-9, `distanza ${eV.toExponential(2)}`);
}
if (!ok) process.exit(1);

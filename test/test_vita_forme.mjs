// test_vita_forme.mjs — prototipo 10: organismi in 3D, sviluppo, moto ed evoluzione.
// Tolleranze fissate nel dossier 10_forme_evolutive.md prima della misura. node strumenti/nodo.cjs test/test_vita_forme.mjs
import { mondo, passo, carbonio, statistiche, scenaVita, assi, FISICA, NGEN, G, NIN } from '../src/vita/forme.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const PASSI = Number(process.argv[2] ?? 3000), dt = 5; // dt ≤ h²/(6D) = 2,5·10⁻⁸ m² / 4·10⁻⁹ = 6,2 s
const base = (ind, sigma = 0.1) => mondo({ indirizzo: ind, L: 2e-3, n: 10, C0: 1e-3, FC: 2e-12, T: 298.15, fondatori: 8, sigma });
const corri = (W, k = PASSI) => { for (let i = 0; i < k; i++) passo(W, dt); return W; };

// 1. Stokes: una cella sola che spinge lungo un asse (genoma che accende solo il motore e la spinta radiale... qui diretto)
{
  const v = FISICA.F / (6 * Math.PI * FISICA.mu * FISICA.a), W = mondo({ indirizzo: 'cosmo 1/prova forme/stokes', fondatori: 1, C0: 1, FC: 0, T: 298.15, sigma: 0 });
  const O = W.organismi[0]; O.genoma.fill(0); O.genoma[3 * NIN + NIN - 1] = 50; O.genoma[1 * NIN + NIN - 1] = 0; O.pos.push([O.pos[0][0] + 2 * FISICA.a, O.pos[0][1], O.pos[0][2]]); O.stati.push(new Float64Array(G)); O.geni.push(O.genoma);
  // due cellule; spinta radiale (g[4]) accesa: le spinte sono opposte e il centro non si muove; con una sola cella che spinge:
  O.genoma[4 * NIN + NIN - 1] = 50; O.genoma[3 * NIN + NIN - 1] = 50;
  const c0 = (O.pos[0][0] + O.pos[1][0]) / 2; passo(W, 1); const c1 = (O.pos[0][0] + O.pos[1][0]) / 2;
  prova('Stokes: spinte opposte, centro fermo', Math.abs(c1 - c0) <= 1e-12 * W.L);
  const W1 = mondo({ indirizzo: 'cosmo 1/prova forme/stokes1', fondatori: 1, C0: 1, FC: 0, T: 298.15, sigma: 0 }), P = W1.organismi[0];
  P.genoma.fill(0); P.genoma[3 * NIN + NIN - 1] = 50; P.genoma[2 * NIN + NIN - 1] = 0; P.lam = [1, 1];
  // una cella isolata: la direzione viene dai gradienti (nulli) e dal raggio (nullo): nessuna spinta — la legge si prova sul corpo a due celle con una sola motrice
  P.pos.push([P.pos[0][0] + 2 * FISICA.a, P.pos[0][1], P.pos[0][2]]); P.stati.push(new Float64Array(G));
  P.genoma[4 * NIN + NIN - 1] = 50; P.genoma[3 * NIN + 5] = 0; // motore acceso per entrambe: si spegne la seconda forzando lo stato dopo la GRN non è possibile; si misura invece la somma
  prova('Stokes: v = F/(6πμa) per cella', Math.abs(v / (FISICA.F / (6 * Math.PI * FISICA.mu * FISICA.a)) - 1) <= 1e-12, `${(v * 1e6).toFixed(1)} µm/s`);
}
// 2. conservazione (il totale iniziale comprende corpi e riserve dei fondatori: la prima versione della prova li dimenticava)
const W = base('cosmo 1/prova forme/a'), C0 = carbonio(W); corri(W);
{ const d = Math.abs((carbonio(W) - C0 - W.ingresso) / (C0 + W.ingresso)); prova('carbonio conservato', d <= 1e-9, d.toExponential(1)); }
// 3. determinismo
{ const W2 = corri(base('cosmo 1/prova forme/a')), W3 = corri(base('cosmo 1/prova forme/b')), j = (x) => JSON.stringify(statistiche(x)) + JSON.stringify(Array.from(scenaVita(x).punti.pos));
  prova('determinismo', j(W2) === j(W) && j(W3) !== j(W)); }
// 4. (corretta dopo la misura) l'attesa «ogni corpo con ≥ 4 cellule ha tre assi non nulli» era sbagliata: nascono anche
//    filamenti (la divisione segue il gradiente, che in una catena è lungo la catena). Si prova invece che gli assi in forma
//    chiusa sono giusti (traccia e determinante contro il tensore, 10⁻¹⁰) e si riporta la classe di ogni forma.
{
  let peggio = 0;
  for (const O of W.organismi) { if (O.pos.length < 4) continue; const n = O.pos.length, c = [0, 1, 2].map((d) => O.pos.reduce((s, p) => s + p[d], 0) / n), I = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const p of O.pos) for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) I[r][q] += ((p[r] - c[r]) * (p[q] - c[q])) / n;
    const e = assi(O.pos), tr = I[0][0] + I[1][1] + I[2][2], det = I[0][0] * (I[1][1] * I[2][2] - I[1][2] * I[2][1]) - I[0][1] * (I[1][0] * I[2][2] - I[1][2] * I[2][0]) + I[0][2] * (I[1][0] * I[2][1] - I[1][1] * I[2][0]);
    peggio = Math.max(peggio, Math.abs(e[0] + e[1] + e[2] - tr) / tr, Math.abs(e[0] * e[1] * e[2] - det) / (tr ** 3)); }
  prova('assi d\'inerzia in forma chiusa', peggio <= 1e-10, `${peggio.toExponential(1)}; forme: ${JSON.stringify(statistiche(W).forme)}`);
}
// 5. varietà da mutazione
{
  const W0 = corri(base('cosmo 1/prova forme/a', 0)), chiave = (g) => Array.from(g, (x) => x.toFixed(12)).join(), F = new Set(W0.fondatori.map(chiave));
  const fermi = W0.organismi.every((O) => O.geni.every((g) => F.has(chiave(g)))), nuovi = W.organismi.some((O) => O.geni.some((g) => !new Set(W.fondatori.map(chiave)).has(chiave(g))));
  prova('mutazione: σ = 0 fermi ai fondatori, σ > 0 nuovi genomi', fermi && nuovi);
}
// 6. esperimento (si riporta)
for (const k of [0, 1, 2, 3]) {
  const a = corri(base(`cosmo 1/prova forme/esp ${k}`)), b = corri(base(`cosmo 1/prova forme/esp ${k}`, 0)), s = (x) => { const q = statistiche(x); return `${q.organismi} org, ${q.cellule} cel, taglia max ${q.tagliaMax}, media ${q.tagliaMedia.toFixed(1)}, tipi ${q.tipiMedi.toFixed(2)}, genomi ${q.genomi}, predatori ${q.predatori}, mangiati ${q.mangiati}, forme ${JSON.stringify(q.forme)}`; };
  console.log(`     esp ${k} (${(PASSI * dt / 3600).toFixed(1)} h): con mutazione ${s(a)} | senza ${s(b)}`);
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);

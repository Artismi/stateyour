// Strato nervoso (nervi.js): calcio esatto, Hill, soglie di oscillazione di Matsuoka, determinismo.
import { calcio, hill, matsuoka, passoNervi, FIBRE, sottopasso } from '../src/vita/nervi.js';
let ok = 0, ko = 0; const prova = (nome, c) => { if (c) { ok++; console.log('ok  ', nome); } else { ko++; console.log('FAIL', nome); } };
const f = FIBRE.veloce;
// 1. il calcio è la soluzione esatta: un passo h uguale a 2^10 passi h/2^10 (salita e discesa)
for (const [c0, e] of [[0, 1], [0.8, 0.1]]) { let c = c0; for (let k = 0; k < 1024; k++) c = calcio(c, e, 0.02 / 1024, f);
  const esatto = e + (c0 - e) * Math.exp(-0.02 / (e > c0 ? f.tauAtt : f.tauDis)); prova(`calcio esatto ${c0}→${e}`, Math.abs(c - esatto) < 1e-12 && Math.abs(calcio(c0, e, 0.02, f) - esatto) < 1e-15); }
// 2. Hill normalizzata: a(0) = 0, a(1) = 1, a([Ca]50) = (1 + K^n)/2 · ... (forma chiusa), monotona
prova('hill estremi', hill(0) === 0 && Math.abs(hill(1) - 1) < 1e-15 && Math.abs(hill(f.ca50) - (1 + f.ca50 ** f.n) / 2) < 1e-15);
// 3. sottopasso binario ≤ τ/10
{ const { h, n } = sottopasso(2e-3, 0.01); prova('sottopasso 2^k', h <= 1e-3 && h * n === 2e-3 && h > 5e-4); }
// 4. Matsuoka: le due soglie teoriche (1 + τ_r/τ_a < a < 1 + β) separano oscillazione e quiete (±10 %, ai due lati di ognuna)
const tauR = 0.025, tauA = 0.25, beta = 2.5, s1 = 1 + tauR / tauA, s2 = 1 + beta;
prova('Matsuoka sotto la prima soglia: quiete', !matsuoka({ tauR, tauA, beta, a: 0.9 * s1 }).oscilla);
prova('Matsuoka sopra la prima soglia: ritmo', matsuoka({ tauR, tauA, beta, a: 1.1 * s1 }).oscilla);
prova('Matsuoka sotto la seconda soglia: ritmo', matsuoka({ tauR, tauA, beta, a: 0.95 * s2 }).oscilla);
prova('Matsuoka sopra la seconda soglia: un neurone vince', !matsuoka({ tauR, tauA, beta, a: 1.05 * s2 }).oscilla);
// 5. determinismo e nessun salto: con spinta a gradino l'attivazione sale con continuità (nessun passo oltre il limite del calcio)
{ const g = new Float64Array(12); g[3] = 0.9; const corpo = () => ({ n: 2, x: new Float64Array([0, 0, 0, 1, 0, 0]), g: [g, g], legami: [{ i: 0, j: 1, L0: 1, muscolo: true }] });
  const A = corpo(), B = corpo(); let salto = 0, prec = 0;
  for (let k = 0; k < 200; k++) { passoNervi(A, 2e-3); passoNervi(B, 2e-3); const c = A.legami[0].ca; salto = Math.max(salto, c - prec); prec = c; }
  prova('determinismo', A.legami[0].att === B.legami[0].att && A.nx[0] === B.nx[0]);
  prova('calcio continuo (salto ≤ 1 − e^(−dt/τ_att))', salto <= 1 - Math.exp(-2e-3 / f.tauAtt) + 1e-15); }
console.log(`\n${ok} ok, ${ko} falliti`); if (ko) process.exit(1);

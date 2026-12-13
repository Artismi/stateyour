// raf_binari.mjs — dossier 6 §b: f*(n) del modello dei polimeri binari con maxRAF di reazioni.js. Uso:
// node strumenti/nodo.cjs strumenti/raf_binari.mjs [n1 n2 …] → una riga JSON per n.
import { rete, istanza, soglia } from '../src/dinamica/polimeri_binari.js';
const enne = process.argv.slice(2).map(Number), N = 200, FMAX = 4;
for (const n of enne.length ? enne : [7, 8, 9, 10, 11, 12]) {
  const R = rete(n), fc = [], t0 = performance.now();
  for (let s = 1; s <= N; s++) fc.push(soglia(R, istanza(R, FMAX, 1000 * n + s), FMAX));
  const o = [...fc].sort((a, b) => a - b), med = (o[N / 2 - 1] + o[N / 2]) / 2, d = Math.round(Math.sqrt(N / 4));
  const sigma = (o[N / 2 + d] - o[N / 2 - 1 - d]) / 2, fA = 1.0970 + 0.0189 * n, sogl = 2 * Math.SQRT2 * sigma;
  console.log(JSON.stringify({ n, molecole: R.mol.length, reazioni: R.reazioni.length, istanze: N, fStar: med, sigma, fA, soglia: sogl, passa: Math.abs(med - fA) <= sogl, senzaRAF: o.filter((x) => !isFinite(x)).length, sec: +((performance.now() - t0) / 1000).toFixed(1), fc }));
}

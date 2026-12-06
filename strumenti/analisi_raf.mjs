// analisi_raf.mjs — dossier 6 §b: B1 e B2 con le due normalizzazioni di f. Nella misura f = p·|R| con |R| = legature +
// scissioni; Mossel e Steel 2005 (§4, [letto]) normalizzano sulle sole legature, μ = p·|R⁺(n)| = p·|R|/2 (correzione di
// definizione dichiarata nel dossier §b.1). La soglia B1 è la stessa formula, sulla grandezza nella loro normalizzazione.
import { readFileSync } from 'node:fs';
const R = readFileSync(new URL('misure/raf_binari.jsonl', import.meta.url), 'utf8').trim().split('\n').map(JSON.parse);
const xs = [], ys = [];
for (const r of R) {
  const f = r.fStar / 2, s = r.sigma / 2, sog = 2 * Math.SQRT2 * s, d = f - r.fA;
  console.log(`n = ${r.n}\t|R| = ${r.reazioni}\tf*(p·|R|) = ${r.fStar.toFixed(3)}\tf*(p·|R⁺|) = ${f.toFixed(3)} ± ${s.toFixed(3)}\tf_A = ${r.fA.toFixed(3)}\tscarto ${d >= 0 ? '+' : ''}${d.toFixed(3)}\tsoglia ${sog.toFixed(3)}\t${Math.abs(d) <= sog ? 'passa' : 'NON passa'}`);
  xs.push(r.n); ys.push(f);
}
const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n, sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
const b = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / sxx, res = ys.reduce((s, y, i) => s + (y - my - b * (xs[i] - mx)) ** 2, 0);
console.log(`B2 pendenza ${b.toFixed(4)} ± ${Math.sqrt(res / (n - 2) / sxx).toFixed(4)} (Tab. 1: 0,0189); intercetta ${(my - b * mx).toFixed(4)} (1,0970)`);

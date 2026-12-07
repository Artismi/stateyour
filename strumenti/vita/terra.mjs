// strumenti/vita/terra.mjs — seguito 3: bilancio di carbonio per individuo in acqua e in terra (aria), una o più generazioni.
// Uso: node strumenti/nodo.cjs strumenti/vita/terra.mjs [generazioni] [popolazione0] [finestra s]
import { evolvi } from '../../src/vita/evoluzione.js';
const G = +(process.argv[2] ?? 1), P0 = +(process.argv[3] ?? 20), FIN = +(process.argv[4] ?? 10);
for (const fl of ['acqua', 'aria']) {
  const righe = [];
  const o = { indirizzo: `cosmo 1/seguito 3/${fl}`, fluido: fl, lato: 0.05, alto: 0.03, s: 1e-3, flussoArea: 1e-6, areaHabitat: 1, qCibo: 5e-6, sigma: 0.1,
    alBilancio: (b) => righe.push(b) };
  let nulli = 0; o.alNonVitale = () => nulli++;
  const st = evolvi(o, { generazioni: G, popolazione0: P0, finestra: FIN, cb: (s) => console.log(fl, 'gen', s.generazione, 'pop', s.popolazione, 'vivi con bocca', righe.filter((r) => r.gnr === s.generazione).length, 'andature', JSON.stringify(s.andature)) });
  const f = (x) => x.toExponential(2);
  for (const r of righe.slice(0, 12)) { const M = r.p.corpo.m.reduce((a, m) => a + m, 0); console.log(`  ${fl} g${r.gnr} n=${r.p.n} M=${f(M)} kg v=${f(r.p.v)} m/s P=${f(r.p.P)} W COT=${r.p.v > 0 ? (r.p.P / (M * 9.81 * r.p.v)).toFixed(1) : '-'} | cibo ${f(r.cibo)} mant ${f(r.mant)} moto ${f(r.moto)} pred ${f(r.pred)} perso ${f(r.perso)} → guad ${f(r.guadagno)} C-mol/s`); }
  console.log(fl, 'non vitali (guardia)', nulli);
}

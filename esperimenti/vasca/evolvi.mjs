// evolvi.mjs <prima isola> <quante> <minuti per isola> — capostipiti evoluti per la vasca.
// Ogni isola parte dal primo corpo adatto di una serie sua e segue il bilancio di carbonio di evoluzione_anatomia (cibo incontrato + caduto − spesa, diviso il costo
// del corpo). LIMITI DELLA VASCA, non del simulatore: almeno 2 appendici, assi 1–12 cm, massa entro un fattore 3 da quella di partenza.
import { M } from './motore.mjs'; import * as A from './animale.js'; import fs from 'node:fs';
const { serie } = await import('file:///C:/Users/Acer/Documents/stateyour-metodo/src/camera/eredita.js');
const gauss = (u, k) => Math.sqrt(-2 * Math.log(1 - u(2 * k))) * Math.cos(2 * Math.PI * u(2 * k + 1)), NG = M.NGEN_MOTO_SV + 1, [da, quante, minuti] = process.argv.slice(2).map(Number);
const classe = (g, m0) => { const sv = A.cresci(M, g), e = sv.gemme.filter((x) => x.verso > 0 && !x.interna), L = Math.hypot(...[0, 1, 2].map((k) => sv.gemme[0].st.at(-1).c[k])), s = e.reduce((t, x) => t + x.segmenti, 0);
  return e.length >= 3 && s >= 5 && s <= 26 && L > 0.01 && L < 0.12 && (m0 ? sv.massa > m0 / 3 && sv.massa < m0 * 3 : sv.massa > 5e-4 && sv.massa < 0.1) ? sv : null; };
for (let isola = da; isola < da + quante; isola++) {
  const t0 = Date.now(); let pop = [], m0 = 0, k = 0, gen = 0, seme = 0;
  for (; k < 500 && !pop.length; k++) { const u = serie(`cosmo 1/vasca evoluta/${isola}/${k}`, 'vita/sviluppo/fondatore'), g = Float64Array.from({ length: NG }, (_, i) => gauss(u, i)); for (let j = 0; j < 12; j++) g[j * 9 + 3] = 0; const sv = classe(g); if (!sv) continue; const p = A.prepara(M, g, null, 1e-9); if (p) { pop = [{ g, v: [p.v], p }]; m0 = p.massa; } }
  const valuta = (x) => { const p = A.prepara(M, x.g, null, 1e-9 * (1 + x.v.length)); x.v.push(p ? p.v : 0); if (p) x.p = p; };
  const media = (x) => x.v.reduce((a, b) => a + b, 0) / x.v.length; let primo = null;
  while (Date.now() - t0 < minuti * 60e3) {
    const figli = []; let prove = 0; while (figli.length < 8 && prove++ < 200) { const u = serie(`cosmo 1/vasca evoluta/${isola}/figli/${seme++}`, 'vita/vasca/mutazione'), m = pop[Math.floor(u(0) * pop.length)], g = m.g.map((x, i) => x + (u(1000 + i) < 0.3 ? 0.25 * gauss(u, 2000 + i) : 0)); if (!classe(g, m0)) continue; const p = A.prepara(M, g, null, 1e-9); if (p) figli.push({ g, v: [p.v], p }); if (Date.now() - t0 > minuti * 60e3) break; }
    if (gen) for (const x of pop) if (x.v.length < 4) valuta(x); // chi resta si rimisura da una partenza appena diversa: vince chi nuota bene sempre, non una volta
    pop.push(...figli); const ASS = 0.8, F = 1e-6, net = (x, n) => (ASS * (n * 2 * x.p.Ri * media(x) + F * Math.PI * x.p.Ri ** 2) - x.p.spesa) * 86400 / x.p.costo; let lo = 0, hi = 1e6; for (let q = 0; q < 60; q++) { const n = (lo + hi) / 2; if (pop.reduce((s, x) => s + Math.max(0, net(x, n)), 0) / pop.length > 1) hi = n; else lo = n; }
    pop.forEach((x) => { x.lam = net(x, hi); }); pop.sort((a, b) => b.lam - a.lam); pop = pop.slice(0, 6); primo ??= media(pop.at(-1)); gen++;
  }
  const b = pop.find((x) => x.v.length > 1) ?? pop[0]; if (!b) { console.log(isola, 'niente'); continue; }
  fs.writeFileSync(`evo_${isola}.json`, JSON.stringify({ k: isola, gen: Array.from(b.g), p: { ...b.p, q: Array.from(b.p.q, (x) => +x.toFixed(6)) } }));
  console.log('isola', isola, 'partenza', k - 1, 'generazioni', gen, 'v', b.v.map((x) => (x * 1e3).toFixed(1)).join(' '), 'mm/s; massa', (m0 * 1e3).toFixed(1), '→', (b.p.massa * 1e3).toFixed(1), 'g; gemme', b.p.est.length, 'segmenti', b.p.siti.length, 'bocche', b.p.lumi.length, 'f', b.p.f.toFixed(1), 'scatto', b.p.scatto.toFixed(1));
}

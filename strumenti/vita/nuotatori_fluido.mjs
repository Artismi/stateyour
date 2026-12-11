// strumenti/vita/nuotatori_fluido.mjs — nuotatori evoluti col fluido inerziale spento, acceso con C_K = 0 e con C_K = 1 (i due
// estremi della banda), contro la crociera dei copepodi v = 10^0,38·L^0,93 mm/s (Kiørboe et al. 2010), L = 2R. Si riporta.
// Uso: node strumenti/nodo.cjs strumenti/vita/nuotatori_fluido.mjs [generazioni] [popolazione0] [finestra s]
import { evolvi } from '../../src/vita/evoluzione.js';
import { DIAG } from '../../src/vita/corpi.js';
const G = +(process.argv[2] ?? 6), P0 = +(process.argv[3] ?? 20), FIN = +(process.argv[4] ?? 10);
for (const [nome, diag] of [['spento', { fluidoInerziale: false }], ['acceso, C_K = 0', { fluidoInerziale: true, CK: 0 }], ['acceso, C_K = 1', { fluidoInerziale: true, CK: 1 }]]) {
  Object.assign(DIAG, diag);
  const righe = []; let gnr = 0; const t0 = performance.now();
  const o = { indirizzo: 'cosmo 1/seguito 3/acqua', fluido: 'acqua', lato: 0.05, alto: 0.03, s: 1e-3, flussoArea: 1e-6, areaHabitat: 1, qCibo: 5e-6, sigma: 0.1,
    alPrestazione: (g, p) => { if (p.v > 0) righe.push({ gnr, L: 2 * p.R * 1e3, v: p.v * 1e3, andatura: p.andatura, n: p.n }); } };
  const st = await evolvi(o, { generazioni: G, popolazione0: P0, finestra: FIN, worker: true, cb: () => gnr++ });
  const ult = righe.filter((r) => r.gnr === st.length - 1).map((r) => ({ ...r, q: r.v / (10 ** 0.38 * r.L ** 0.93) })).sort((a, b) => b.q - a.q);
  const med = ult.length ? ult[ult.length >> 1].q : NaN;
  console.log(`${nome}: ${st.length} gen, pop ${st.map((s) => s.popolazione).join('/')}, ${((performance.now() - t0) / 1e3).toFixed(0)} s; ultima gen ${ult.length} in moto, rapporto mediano ${med.toFixed(2)}, migliori ${ult.slice(0, 5).map((r) => `${r.q.toFixed(2)} (L ${r.L.toFixed(1)} mm, ${r.v.toFixed(1)} mm/s, ${r.andatura})`).join('; ')}`);
}

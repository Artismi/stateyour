// montagna.worker.js — IL TERRENO DELLA MONTAGNA sotto il punto guardato, fatto dalla dinamica (src/dinamica, solo importata).
// Ingresso: le quote del pianeta (tessere.worker.js, livello più fine che copre) su 128² celle da 100 m centrate sul punto.
// 1. LA DINAMICA: passoPaesaggio (fiumi che incidono, Braun e Willett 2013; versanti di Roering 1999, ROERING) per `anni`
//    con passo 10⁴ anni, K = 10⁻⁵ m^(1−2m)/anno e m = 0,5: lo scenario di strumenti/resa_isola.mjs (dossier 16), senza
//    sollevamento (il rilievo è quello del pianeta: la dinamica lo incide e lo rilassa, non lo inventa).
// 2. IL DETTAGLIO SOTTO LA GRIGLIA: dettaglio.js dettaglia (lo spettro misurato nell'ottava più fine, β = 4,5 di Perron,
//    Kirchner e Dietrich 2008, come resa_isola.mjs), ×8 per livello: 12,8 km a 12,5 m, poi il riquadro centrale di 128 celle
//    ancora ×8 (1,6 km a 1,56 m; 200 m a 19,5 cm; 25 m a 2,4 cm). Il seme di ogni livello: seme + L (in fila).
// Uscita, un messaggio per livello appena pronto: { tipo: 'livello', id, L, n, lato, Z: Float32Array n² (quote, m), ms }.
import { passoPaesaggio } from '../dinamica/paesaggio.js';
import { dettaglia } from '../dinamica/dettaglio.js';
import { ROERING } from '../dinamica/versanti.js';
import { NC, DX0, R_DETT, BETA, LIVELLI, PASSO_ANNI, K_FIUMI } from './montagna.js';
self.onmessage = (e) => {
  const d = e.data; if (d.tipo !== 'terreno') return;
  try {
    const t0 = performance.now(), h = Float64Array.from(d.h);
    for (let t = 0; t < d.anni; t += PASSO_ANNI) passoPaesaggio(h, NC, NC, DX0, PASSO_ANNI, { K: K_FIUMI, m: 0.5, U: 0, versanti: ROERING });
    let Z = h, dx = DX0;
    for (let L = 0; L < LIVELLI; L++) {
      // il riquadro centrale di 128 celle del livello prima (al livello 0: tutta la griglia della dinamica)
      const n0 = Math.round(Math.sqrt(Z.length)), i0 = (n0 - NC) / 2, C = new Float64Array(NC * NC);
      for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) C[j * NC + i] = Z[(j + i0) * n0 + i + i0];
      const F = dettaglia(C, NC, dx, R_DETT, BETA, d.seme + L), n = NC * R_DETT, Zf = Float32Array.from(F);
      self.postMessage({ tipo: 'livello', id: d.id, L, n, lato: NC * dx, Z: Zf, ms: performance.now() - t0 }, [Zf.buffer]);
      Z = F; dx /= R_DETT;
    }
  } catch (err) { self.postMessage({ tipo: 'livello', id: d.id, errore: String(err?.stack || err) }); }
};

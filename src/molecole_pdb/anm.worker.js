// anm.worker.js — i modi ANM in un filo a parte (anm.js), così la resa non si ferma mentre si diagonalizza.
// Riceve { posizioni (Float64Array, Å), rc, quanti }; risponde { lambda, modi, n, ms } (o { errore }).
import { modiANM } from './anm.js';
self.onmessage = (ev) => {
  try {
    const t0 = performance.now(), { posizioni, rc, quanti } = ev.data, r = modiANM(posizioni, { rc, quanti });
    self.postMessage({ lambda: r.lambda, modi: r.modi, n: r.n, zeri: Array.from(r.valori.slice(0, 7)), ms: performance.now() - t0 }, [r.modi.buffer]);
  } catch (e) { self.postMessage({ errore: String(e && e.message || e) }); }
};

// prestazione.worker.js — un worker del pool di evolvi(o, { worker }) (evoluzione.js, «Worker paralleli»): riceve un genoma,
// calcola prestazione(o, gen) e la rimanda con l'indice. alNonVitale si registra qui e torna come dato al thread principale.
import { parentPort } from 'node:worker_threads';
import { prestazione } from './evoluzione.js';
import { DIAG } from './corpi.js';

parentPort.on('message', ({ i, o, gen, finestra, diag }) => {
  try {
    Object.assign(DIAG, diag);
    let nonVitale = null;
    const p = prestazione({ ...o, alNonVitale: (_, info) => { nonVitale = info; } }, gen, { finestra });
    parentPort.postMessage({ i, p, nonVitale });
  } catch (e) { parentPort.postMessage({ i, errore: e?.stack ?? String(e) }); }
});

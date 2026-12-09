// prestazione_anatomia.worker.js — un worker del pool di evolviAnatomia(o, { worker }): riceve un genoma, calcola
// prestazioneAnatomica e la rimanda con l'indice. Stessi conti del calcolo in serie.
import { parentPort } from 'node:worker_threads';
import { prestazioneAnatomica } from './evoluzione_anatomia.js';

parentPort.on('message', ({ i, gen, finestra, corpo }) => {
  try { parentPort.postMessage({ i, p: prestazioneAnatomica(Float64Array.from(gen), { finestra, corpo }) }); }
  catch (e) { parentPort.postMessage({ i, errore: e?.stack ?? String(e) }); }
});

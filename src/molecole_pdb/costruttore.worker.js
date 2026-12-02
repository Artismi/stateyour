// costruttore.worker.js — il 3D dal grafo in un filo a parte (costruttore.js): l'ATP o il colesterolo chiedono qualche
// secondo, e la resa intanto non si ferma. Riceve { tipo: 'smiles' | 'molfile' | 'universo', testo }; risponde la molecola (o { errore }).
import { costruisci, daMolfile, dallUniverso } from './costruttore.js';
self.onmessage = async (ev) => {
  const { tipo, testo } = ev.data;
  try {
    let m;
    if (tipo === 'molfile') m = await daMolfile(testo);
    else { try { m = await costruisci(testo); } catch (e) { if (tipo !== 'universo') throw e; m = await dallUniverso(testo); } }
    self.postMessage(m);
  } catch (e) { self.postMessage({ errore: String((e && e.message) || e) }); }
};

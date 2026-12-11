// micro3d.worker.js — LA SCENA 3D A SCALA BATTERICA di un punto del pianeta, fuori dal filo dell'interfaccia (micro3d.js costa
// da 1 a 10 s). Il contesto: sul mare quello dell'acqua di quel punto con la vita della rete (campione.js contestoMareDelPianeta),
// sulla terra quello del suolo (contestoDelPianeta), coi rami della vita aperti fino al gradino scelto nella pagina.
// Messaggi:  { tipo: 'base', k, v, mare, se, cl, seme }   una volta per pianeta
//            { tipo: 'scena', id, lon, lat (gradi), acqua (m di fondo, 0 sulla terra), gradino } → { tipo: 'scena', id, dati, U, lato, res, ms } | { errore }
import { sistema } from '../camera/cosmo.js';
import { contestoDelPianeta, contestoMareDelPianeta } from '../camera/campione.js';
import { ramiDel } from './vita_mare.js';
import { scenaMicro } from './micro3d.js';

let B = null;
self.onmessage = (e) => {
  const d = e.data;
  try {
    if (d.tipo === 'base') { const P = sistema(d.v.cosmo, d.v.galassia, d.v.stella).pianeti[d.v.pianeta]; B = { k: d.k, P, mare: d.mare, S: { k: d.k, P, se: d.se, cl: d.cl, seme: d.seme } }; return; }
    if (d.tipo !== 'scena') return; if (!B) throw new Error('manca il pianeta');
    const t0 = performance.now();
    let C = d.acqua > 0 && B.mare?.esiste ? contestoMareDelPianeta(B.mare, d.lon, d.lat, { P: B.P, pianeta: B.k, gradino: d.gradino }) : null;
    if (!C) C = contestoDelPianeta(B.S, d.lon, d.lat, { pianeta: B.k, rami: ramiDel(B.k, d.gradino) });
    if (!C) throw new Error('nessun luogo qui');
    // (il campione del suolo può essere largo fino a 3 mm: la scena guarda una finestra di 300 µm dentro di esso, sugli stessi granelli)
    const FINESTRA = C.lato > 3e-4 ? 3e-4 : null, r = scenaMicro(C, { luogo: d.acqua > 0 ? 'mare' : 'pianeta', FINESTRA });
    self.postMessage({ tipo: 'scena', id: d.id, dati: r.dati, U: r.U, lato: r.BOX[0] / r.U * 1e-6, res: r.res, fuoco: r.fuoco, acqua: d.acqua > 0, nome: C.nome, minerali: C.minerali?.map((m) => m.nome) ?? [], porosita: C.porosita, ms: performance.now() - t0 });
  } catch (err) { self.postMessage({ tipo: 'scena', id: d.id, errore: String(err?.stack || err) }); }
};

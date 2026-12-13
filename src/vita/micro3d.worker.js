// micro3d.worker.js — LA SCENA 3D A SCALA BATTERICA di un punto del pianeta, fuori dal filo dell'interfaccia (micro3d.js costa
// da 1 a 10 s). Il contesto: sul mare quello dell'acqua di quel punto con la vita della rete (campione.js contestoMareDelPianeta),
// sulla terra quello del suolo (contestoDelPianeta), e dove non c'è né l'uno né l'altro il ghiaccio, la neve, il sale o la roccia
// coi suoi detriti (contestoDelPunto: la scena non è mai vuota), coi rami della vita aperti fino al gradino scelto nella pagina.
// Messaggi:  { tipo: 'base', k, v, mare, se, cl, seme }   una volta per pianeta
//            { tipo: 'scena', id, lon, lat (gradi), acqua (m di fondo, 0 sulla terra), gradino } → { tipo: 'scena', id, dati, U, lato, res, ms } | { errore }
import { sistema } from '../camera/cosmo.js';
import { contestoDelPunto } from '../camera/campione.js';
import { scenaMicro } from './micro3d.js';
import { conSolutiDellaVita } from '../molecole_pdb/bagno_luogo.js';

let B = null;
self.onmessage = (e) => {
  const d = e.data;
  try {
    if (d.tipo === 'base') { const P = sistema(d.v.cosmo, d.v.galassia, d.v.stella).pianeti[d.v.pianeta]; B = { k: d.k, P, mare: d.mare, S: { k: d.k, P, se: d.se, cl: d.cl, seme: d.seme } }; return; }
    // IL BAGNO SOTTO LA SCENA (laboratorio.js luogoMicro): nel suolo l'acqua dei pori di suolo.js (acquaDelPunto, a metà del
    // campione sotto la superficie: la pioggia che ha sciolto quei minerali per il tempo che ci resta), piena quanto θ/φ, e i
    // minerali dei granelli nelle loro parti in volume
    const bagnoDi = (C) => !C.acquaDeiPori ? null : { campione: conSolutiDellaVita(C.acquaDeiPori(C.lato / 2), C.vita?.mb?.luogo?.pori), saturazione: Math.min(1, (C.acqua?.theta ?? 1) / Math.max(1e-6, C.porosita)),
      minerali: C.classi.map((c) => ({ nome: c.minerali[0][0], frazione: c.quota })) };
    if (d.tipo !== 'scena') return; if (!B) throw new Error('manca il pianeta');
    const t0 = performance.now();
    const C = contestoDelPunto({ ...B.S, mare: B.mare }, d.lon, d.lat, { pianeta: B.k, gradino: d.gradino }); // (mai null: acqua, ghiaccio, neve, suolo, sale, roccia e detriti)
    // (il campione può essere largo fino a 3 mm: dove c'è vita la scena guarda una finestra di 150 µm dentro di esso, sugli stessi
    // granelli, perché le cellule si vedano; dove non c'è, il campione intero)
    const vivo = C.vita?.mb && C.tipo !== 'mare'; if (vivo) C.scatola = [2000, 2000, 2000]; // (anche il suolo vivo in un cubo, di 150 µm: costa quanto la lastra di 300 × 180 × 75)
    const FINESTRA = vivo && C.lato > 1.5e-4 ? 1.5e-4 : null, r = scenaMicro(C, { luogo: C.tipo === 'mare' ? 'mare' : 'pianeta', FINESTRA });
    self.postMessage({ tipo: 'scena', id: d.id, dati: r.dati, U: r.U, lato: r.BOX[0] / r.U * 1e-6, res: r.res, fuoco: r.fuoco, acqua: C.tipo === 'mare', nome: C.nome, minerali: C.minerali?.map((m) => m.nome) ?? [], porosita: C.porosita, bagno: bagnoDi(C), grani: r.grani, celle: r.celle, ms: performance.now() - t0 });
  } catch (err) { self.postMessage({ tipo: 'scena', id: d.id, errore: String(err?.stack || err) }); }
};

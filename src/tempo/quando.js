// quando.js — IL «QUANDO» DI CHI GUARDA (compito 1, aggancio 2; dossier research_notes/Ricerca e sviluppo/1_tempo_coordinata.md
// §2): uno solo per tutte le viste che la camera (camera/laboratorio.js) monta e smonta. La vista è f(indirizzo, zoom, istante,
// ramo): l'indirizzo e lo zoom li tiene la camera, il ramo sta nell'indirizzo (i rami del cosmo, cosmo.js ramiCosmo), l'istante
// sta qui.
//   · LA FONTE. Ogni vista che ha un orologio, montata, è la fonte dell'istante: lo spazio 3D (N.tempo di tre/nucleo.js,
//     `fonteDelNucleo`) o il bagno molecolare (dinamica/orologio_bagno.js, `fonteDelBagno`). Si legge e si salta lì;
//     smontata la vista, l'istante resta qui (`sgancia`) e la prossima vista parte da lui (`aggancia`). Così entrare nel bagno
//     e uscirne riporta l'istante al mondo, e tornare nello spazio riparte da quell'istante.
//   · I FOTOGRAMMI. Ogni istante si raggiunge saltandoci (un fotogramma: le viste in regime A e B lo calcolano da sé, senza
//     passare per gli istanti di mezzo). `passo(±1)` va al fotogramma dopo o prima: il passo è quanto l'animazione
//     percorrerebbe in UN SECONDO VERO alla velocità scelta (A MANO, dichiarato: è un'impostazione di comando, non fisica;
//     così i tasti della velocità scelgono anche il passo).
//   · L'ANIMAZIONE è un interruttore (`animazione`): accesa, la fonte fa scorrere il tempo a ogni fotogramma (costa quanto i
//     fenomeni in regime C nel campo visivo: nel bagno la dinamica vera); spenta, l'istante cambia solo coi salti.
// Senza fonte (la mappa piatta: lì lo stato c'è solo oggi, regola 11) l'istante resta fermo e i fotogrammi non ci sono.
import { OGGI, piuSecondi, piuFs, confronta } from './istante.js';

/** L'adattatore dello spazio 3D: N.tempo (tempoDelNucleo, orologio.js). Il passo: velocita secondi di mondo. */
export const fonteDelNucleo = (T) => ({
  nome: 'spazio', istante: () => T.istante, salta: (I) => T.salta(I),
  get pausa() { return !!T.pausa; }, set pausa(v) { T.pausa = !!v; },
  passo: (I, verso) => piuSecondi(I, verso * Math.abs(T.velocita || 1)),
});
/** L'adattatore del bagno molecolare: orologio_bagno.js. Il passo: |velocita| femtosecondi. */
export const fonteDelBagno = (o) => ({
  nome: 'bagno', istante: () => o.istante(), salta: (I) => o.salta(I),
  get pausa() { return !!o.pausa; }, set pausa(v) { o.pausa = !!v; },
  passo: (I, verso) => piuFs(I, verso * Math.abs(o.velocita || 1)),
});

export function creaQuando({ istante = OGGI } = {}) {
  let fermo = istante, fonte = null;
  const visti = new Set(); // (i rami già visitati: le realtà fra cui spostarsi, come cosmi scritti di cosmo.js)
  const q = {
    /** L'istante di adesso: quello della fonte montata, o quello rimasto. */
    get istante() { return fonte ? fonte.istante() : fermo; },
    get fonte() { return fonte ? fonte.nome : null; },
    /** Una vista con un orologio si monta: diventa la fonte, e parte dall'istante di chi guarda. */
    aggancia(f) { if (fonte && fonte !== f) fermo = fonte.istante(); fonte = f; if (confronta(f.istante(), fermo) !== 0) f.salta(fermo); },
    /** La vista si smonta: il suo istante resta qui. */
    sgancia(f) { if (!f || fonte !== f) return; fermo = f.istante(); fonte = null; },
    /** Un salto a un istante (un fotogramma). */
    salta(I) { fermo = I; if (fonte) fonte.salta(I); },
    /** Il fotogramma dopo (verso = 1) o prima (−1); false se non c'è una fonte. */
    passo(verso = 1) { if (!fonte) return false; q.salta(fonte.passo(q.istante, Math.sign(verso) || 1)); return true; },
    /** L'istante del fotogramma dopo (o prima), senza andarci; null se non c'è una fonte. */
    anteprima(verso = 1) { return fonte ? fonte.passo(q.istante, Math.sign(verso) || 1) : null; },
    get animazione() { return fonte ? !fonte.pausa : false; },
    set animazione(v) { if (fonte) fonte.pausa = !v; },
    /** I rami: si ricorda ogni cosmo visto (il numero col ramo, cosmo.js), per poterci tornare. */
    ricorda(cosmo) { if (cosmo != null) visti.add(String(cosmo)); },
    get rami() { return [...visti]; },
  };
  return q;
}

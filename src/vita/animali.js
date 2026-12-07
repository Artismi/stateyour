// animali.js — ANIMALI INDIRIZZABILI, passo 1: quanto può essere grande un animale in un luogo, e quanti ce ne sono.
// Dossier: research_notes/Vita/17_animali_indirizzabili.md (sezione «Passo 1»).
//
// 1. MASSA DELLA SPECIE PIÙ GRANDE DI UNA TERRA (Burness, Diamond e Flannery 2001, PNAS 98, 14518): sulle terre emerse
//    (isole e continenti, faune degli ultimi 65 000 anni) la massa M (kg) della specie più grande cresce con l'area A (km²):
//      endotermi erbivori   M = 0,47·A^0,52   (r² = 0,61; 18 mammiferi, 9 uccelli)
//      endotermi carnivori  M = 0,05·A^0,47   (r² = 0,81; 11 mammiferi, 14 uccelli)
//      ectotermi carnivori  M = 0,25·A^0,47   (r² = 0,78, P = 0,020; 4 coccodrilli, 2 lucertole)
//    [Va: coefficienti letti nei frammenti del testo riportati da più fonti concordi; il testo intero (PNAS, PMC) non è
//    raggiungibile da qui]. Pendenze uguali fra i gruppi (P > 0,60), intercette diverse (P < 0,005). Il meccanismo: la
//    massa massima è fissata da quante aree vitali entrano nella terra (pendenza ~ quella dell'area vitale, ~0,5).
//    Gli ectotermi erbivori sono più grandi degli endotermi erbivori a pari area (riassunto), ma la loro equazione non è
//    stata letta: null. La DISPERSIONE (r² = 0,61–0,81) non è convertibile in una banda senza la varianza di log A, che
//    non è stata letta: la banda resta da fare [R]. Si danno la linea centrale e r².
//    Validità: solo terre emerse; acqua dolce e mare non sono coperti da questa fonte (null).
// 2. DENSITÀ DI POPOLAZIONE (Damuth 1981, Nature 290, 699, letto sul PDF): per 307 mammiferi consumatori primari
//      log₁₀ D = −0,75·log₁₀ W + 4,23,  W in grammi, r = −0,86, errore standard della pendenza 0,026 (fig. 1),
//    D in individui per km² (l'etichetta dell'asse non si legge nella copia; l'unità è quella che rende coerenti le
//    densità note: elefante ~0,2/km², topo ~2·10³/km² [C]). BANDA: le 15 regressioni per comunità della tab. 1 (pendenze
//    da −0,56 a −0,95, intercette da 2,61 a 4,83) danno a ogni W l'intervallo fra la minima e la massima.
// 3. NON ANCORA (dichiarato, aggancio): il tempo dall'ultima estinzione di massa (Smith et al. 2010, Science 330, 1216),
//    la temperatura e l'ossigeno (Payne et al. 2009, PNAS 106, 24): primarie non lette [R]. Ingressi del luogo da cablare.

export const BURNESS = Object.freeze({
  erbivoro: { endotermo: { c: 0.47, b: 0.52, r2: 0.61 }, ectotermo: null },
  carnivoro: { endotermo: { c: 0.05, b: 0.47, r2: 0.81 }, ectotermo: { c: 0.25, b: 0.47, r2: 0.78 } },
});
// tab. 1 di Damuth 1981: [pendenza a, intercetta b] di log D = a·log W + b per comunità
export const DAMUTH = Object.freeze({
  centrale: [-0.75, 4.23],
  comunita: [[-0.63, 3.37], [-0.56, 3.73], [-0.79, 4.43], [-0.6, 2.61], [-0.61, 3.78], [-0.79, 4.33], [-0.67, 3.28], [-0.79, 3.59],
    [-0.79, 4.59], [-0.82, 3.93], [-0.95, 4.71], [-0.83, 4.41], [-0.91, 4.23], [-0.57, 3.11], [-0.72, 4.83]],
});

/**
 * La massa (kg) della specie più grande possibile in un luogo.
 * luogo: { areaTerra (km²), ambiente: 'terra' | 'acqua dolce' | 'mare' }, opzioni: { dieta: 'erbivoro'|'carnivoro', termia: 'endotermo'|'ectotermo' }
 * → { massa, r2, fonte } oppure { massa: null, perche }
 */
export function tagliaPossibile(luogo, { dieta = 'erbivoro', termia = 'endotermo' } = {}) {
  if ((luogo.ambiente ?? 'terra') !== 'terra') return { massa: null, perche: 'ambiente non coperto dalle fonti lette (Burness 2001 vale per le terre emerse)' };
  if (!(luogo.areaTerra > 0)) return { massa: null, perche: 'manca l\'area di terra del luogo' };
  const e = BURNESS[dieta]?.[termia];
  if (!e) return { massa: null, perche: `equazione per ${dieta} ${termia} non letta` };
  return { massa: e.c * Math.pow(luogo.areaTerra, e.b), r2: e.r2, fonte: 'Burness, Diamond e Flannery 2001' };
}

/** Densità di popolazione (individui/km²) di un mammifero consumatore primario di massa M (kg): { centrale, banda: [min, max] }. */
export function densita(M) {
  const lw = Math.log10(M * 1000), d = ([a, b]) => Math.pow(10, a * lw + b), v = DAMUTH.comunita.map(d);
  return { centrale: d(DAMUTH.centrale), banda: [Math.min(...v), Math.max(...v)], fonte: 'Damuth 1981' };
}

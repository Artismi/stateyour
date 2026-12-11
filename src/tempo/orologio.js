// orologio.js — L'OROLOGIO DEL MONDO: una sola fonte per «quando» in tutte le viste (compito 1; l'interfaccia è proposta nel
// dossier research_notes/Ricerca e sviluppo/1_tempo_coordinata.md e NON è ancora cablata nelle viste: oggi la vista 3D ha
// N.tempo { t, velocita, pausa } in nucleo.js e il bagno il suo orologio in dinamica/orologio_bagno.js).
//   · istante: l'istante del mondo (istante.js: secondi interi da oggi in BigInt e femtosecondi);
//   · ramo: i rami dell'indirizzo (intreccio.js: { evento: esito }), cioè in quale realtà alternativa si guarda;
//   · velocita: secondi di mondo per secondo vero (negativa: all'indietro); pausa;
//   · animazione: se false l'istante cambia solo coi salti (ogni istante si raggiunge saltandoci: costa un fotogramma), se
//     true avanza ogni fotogramma di velocita·Δt (costa quanto i fenomeni in regime C nel campo visivo);
//   · ascolta(f): chi dipende dal tempo è avvisato a ogni cambio, con il motivo ('passo' | 'salto' | 'ramo').
// Determinismo: l'istante dipende solo dalla sequenza di (Δt vero, velocità, salti): due viste che ricevono gli stessi eventi
// hanno lo stesso istante, bit per bit. Il passo dal tempo vero al tempo del mondo è l'unico arrotondamento (a 1 fs).
import { OGGI, piuSecondi, confronta, daSecondi, inSecondi } from './istante.js';

export function creaOrologioMondo({ istante = OGGI, ramo = {}, velocita = 1, animazione = false } = {}) {
  const o = { istante, ramo: Object.freeze({ ...ramo }), velocita, pausa: false, animazione, ultimo: null };
  const chi = new Set(), avvisa = (motivo) => { for (const f of chi) f(o.istante, o.ramo, motivo); };
  /** Ogni fotogramma, col tempo vero t (ms): se l'animazione è accesa e non in pausa, l'istante avanza di velocita·Δt. */
  o.avanza = (t) => {
    const dt = o.ultimo === null ? 0 : (t - o.ultimo) / 1000; o.ultimo = t;
    if (!o.animazione || o.pausa || dt <= 0 || o.velocita === 0) return false;
    o.istante = piuSecondi(o.istante, o.velocita * dt); avvisa('passo'); return true;
  };
  /** Salta a un istante (non passa dagli istanti di mezzo: chi è in regime C ricomincia dalla sua finestra). */
  o.salta = (I) => { if (confronta(I, o.istante) === 0) return; o.istante = I; avvisa('salto'); };
  /** Cambia realtà: un altro ramo dell'indirizzo, allo stesso istante. */
  o.nelRamo = (rami) => { o.ramo = Object.freeze({ ...rami }); avvisa('ramo'); };
  o.ascolta = (f) => { chi.add(f); return () => chi.delete(f); };
  o.avvisa = avvisa;
  return o;
}

/** IL TEMPO DELLA VISTA 3D (aggancio 1 del compito 1, nucleo.js): l'orologio del mondo con, in più, `t` (Number, secondi da
 *  oggi) e `ritmo` (dτ/dt di chi guarda), come il vecchio `N.tempo = { t, velocita, pausa, ritmo }`.
 *  REGOLA: identico per chi non usa l'istante. `t` resta il double di prima, sommato con la stessa espressione (scorri), quindi
 *  gli stessi bit e gli stessi fotogrammi; `istante` cammina accanto, esatto (somme intere). Chi scrive `t` (un salto: bolle,
 *  universo.js) sposta anche l'istante a daSecondi(t); chi salta con `salta(I)` sposta t a inSecondi(I).
 *  (Dichiarato: dopo molti passi t e inSecondi(istante) differiscono per l'accumulo d'arrotondamenti del double; quello
 *  giusto è l'istante. I moduli passeranno a leggerlo uno per volta.) */
export function tempoDelNucleo(t0 = 0) {
  let tNum = t0;
  const o = creaOrologioMondo({ istante: daSecondi(t0), animazione: true }), salta = o.salta;
  o.ritmo = 1;
  Object.defineProperty(o, 't', { enumerable: true, get: () => tNum, set: (x) => { tNum = x; if (Number.isFinite(x)) salta(daSecondi(x)); } });
  /** Un passo del fotogramma: dt secondi di mondo (Number). */
  o.scorri = (dt) => { tNum += dt; if (dt !== 0 && Number.isFinite(dt)) { o.istante = piuSecondi(o.istante, dt); o.avvisa('passo'); } };
  o.salta = (I) => { tNum = inSecondi(I); salta(I); };
  return o;
}

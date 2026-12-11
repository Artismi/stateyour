// orologio_bagno.js — L'OROLOGIO DEL BAGNO (PROGETTO_DINAMICA.md, il tempo come coordinata): agganciato da
// molecole_pdb/vista_pieno.js. Il tempo è assoluto, la coppia (secondo, τ): secondo è il secondo intero del mondo (secondi da
// oggi, come N.tempo.t; 0 = adesso, regola 11), τ i femtosecondi dentro quel secondo (due numeri, perché a 10⁹ s la virgola
// mobile non distingue i femtosecondi). velocita: fs di bagno per secondo vero; negativa: all'indietro, esattamente.
// Tasti: p pausa, «.» più veloce, «,» più lento (oltre il più lento si passa all'indietro). Le velocità della scala sono
// un'impostazione di comando (A MANO, dichiarata), non fisica.
// L'ISTANTE DEL MONDO (src/tempo/istante.js, la coppia esatta { s BigInt, fs }): `parti` e `salta` lo accettano (o i secondi
// da oggi, Number, come prima); `istante()` lo restituisce ESATTO: l'istante d'ingresso più i femtosecondi scorsi nel bagno
// (lo stato si disegna a τ arrotondato al passo di 10 fs, ma l'istante che torna al mondo non perde quell'arrotondamento:
// entrare e uscire in pausa ridà al mondo lo stesso istante, bit per bit).
import { istante as istanteDi, daSecondi, piu } from '../tempo/istante.js';
export const VELOCITA_BAGNO = [-3000, -300, -30, -3, 3, 30, 300, 3000];
const FS_SECONDO = 1e15;
export function creaOrologio() {
  const o = { secondo: 0, tau: 0, velocita: 300, pausa: false, ultimo: null };
  let inizio = istanteDi(0n, 0), s0 = 0, tau0 = 0; // (l'istante d'ingresso, e (secondo, τ) di allora)
  const normalizza = () => { while (o.tau < 0) { o.tau += FS_SECONDO; o.secondo--; } while (o.tau >= FS_SECONDO) { o.tau -= FS_SECONDO; o.secondo++; } };
  /** L'istante del mondo (s), per chi torna al mondo. */
  o.t = () => o.secondo + o.tau * 1e-15;
  /** Si parte dall'istante del mondo: un Istante ({ s, fs }) o tm in secondi da oggi (Number; 0 = adesso); τ arrotondato al
   *  passo di 10 fs. (Il secondo è un Number: esatto fino a 2⁵³ s ≈ 2,9·10⁸ anni da oggi; oltre, il bagno si apre al secondo
   *  double più vicino, dichiarato.) */
  o.parti = (tm) => {
    const I = tm && typeof tm === 'object' && 's' in tm ? istanteDi(tm.s, tm.fs) : daSecondi(Number(tm ?? 0) || 0);
    inizio = I; o.secondo = Number(I.s); o.tau = Math.round(I.fs / 10) * 10; o.ultimo = null; normalizza(); s0 = o.secondo; tau0 = o.tau;
  };
  /** Un salto a un istante del mondo (come parti, ma il tempo vero continua da dove era). */
  o.salta = (I) => { const u = o.ultimo; o.parti(I); o.ultimo = u; };
  /** L'istante del mondo, esatto (Istante): quello d'ingresso più i femtosecondi scorsi qui. */
  o.istante = () => piu(inizio, BigInt(o.secondo - s0), o.tau - tau0);
  /** Ogni fotogramma, col tempo vero t (ms, quello di requestAnimationFrame). */
  o.avanza = (t) => { if (o.ultimo !== null && !o.pausa) { o.tau += ((t - o.ultimo) / 1000) * o.velocita; normalizza(); } o.ultimo = t; };
  /** Un tasto: true se era dell'orologio. */
  o.tasto = (k) => {
    if (k === 'p') { o.pausa = !o.pausa; return true; }
    if (k === '.' || k === ',') { const q = VELOCITA_BAGNO.findIndex((v) => v >= o.velocita); o.velocita = VELOCITA_BAGNO[Math.max(0, Math.min(VELOCITA_BAGNO.length - 1, (q < 0 ? VELOCITA_BAGNO.length - 1 : q) + (k === '.' ? 1 : -1)))]; return true; }
    return false;
  };
  return o;
}

// orologio_bagno.js — L'OROLOGIO DEL BAGNO (PROGETTO_DINAMICA.md, il tempo come coordinata): agganciato da
// molecole_pdb/vista_pieno.js. Il tempo è assoluto, la coppia (secondo, τ): secondo è il secondo intero del mondo (secondi da
// oggi, come N.tempo.t; 0 = adesso, regola 11), τ i femtosecondi dentro quel secondo (due numeri, perché a 10⁹ s la virgola
// mobile non distingue i femtosecondi). velocita: fs di bagno per secondo vero; negativa: all'indietro, esattamente.
// Tasti: p pausa, «.» più veloce, «,» più lento (oltre il più lento si passa all'indietro). Le velocità della scala sono
// un'impostazione di comando (A MANO, dichiarata), non fisica.
export const VELOCITA_BAGNO = [-3000, -300, -30, -3, 3, 30, 300, 3000];
const FS_SECONDO = 1e15;
export function creaOrologio() {
  const o = { secondo: 0, tau: 0, velocita: 300, pausa: false, ultimo: null };
  const normalizza = () => { while (o.tau < 0) { o.tau += FS_SECONDO; o.secondo--; } while (o.tau >= FS_SECONDO) { o.tau -= FS_SECONDO; o.secondo++; } };
  /** L'istante del mondo (s), per chi torna al mondo. */
  o.t = () => o.secondo + o.tau * 1e-15;
  /** Si parte dall'istante del mondo tm (s); τ arrotondato al passo di 10 fs. */
  o.parti = (tm) => { tm = Number(tm ?? 0) || 0; o.secondo = Math.floor(tm); o.tau = Math.round(((tm - o.secondo) * FS_SECONDO) / 10) * 10; o.ultimo = null; normalizza(); };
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

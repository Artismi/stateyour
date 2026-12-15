// anticipo.js — LA SCALA SUCCESSIVA SI PREPARA PRIMA CHE SERVA, con un tetto di memoria.
//
// Ogni PRODOTTO (una tessera, una finestra del suolo, la scena micro, il luogo del bagno, una cella di atomi) è funzione pura
// del suo indirizzo: farlo prima o dopo non cambia ciò che si vede, cambia solo QUANDO è pronto. Ognuno dice in quale fascia
// di scala serve, [sMin, sMax] in s della camera (ln dei metri occhio–punto guardato), quanto costa farlo (ms, stimati e poi
// misurati: la media mobile dei tempi veri) e quanta memoria tiene (byte).
//
// LA REGOLA. A ogni fotogramma, con la scala s e la velocità della rotella v (ln al secondo, < 0 scendendo):
//  · il TEMPO CHE MANCA a un prodotto è 0 se s è nella sua fascia; (s − sMax)/(−v) se ci si scende dentro; (sMin − s)/v se ci
//    si sale dentro; ∞ se ci si allontana. FERMI (|v| < FERMO) i fili sono liberi: si prepara tutta la colonna del punto
//    guardato, sopra e sotto (ANTICIPO_FERMO decadi: tutte), le più vicine in scala prima; il tetto di memoria decide che cosa resta.
//  · si chiede ogni prodotto il cui tempo che manca è minore del suo costo per MARGINE più il lavoro già in coda sul suo filo
//    (vedi piano), prima i più urgenti. Un prodotto che dipende da un altro aspetta quello, e quello è anticipato per lui.
//  · LA MEMORIA: oltre il tetto si libera il prodotto usato meno di recente fra quelli che non servono nella fascia protetta
//    [s − PROTEZIONE, s + PROTEZIONE] (in decadi) né sono attesi entro il loro costo; mai uno in uso.
// Niente di questo tocca lo stato della camera: la vista non aspetta mai un prodotto; finché non c'è, lo strato mostra il
// continuo (il colore di sopra), e il conto dice quanti sono arrivati tardi.
export const LN10 = Math.LN10;
// MARGINE: si chiede con il doppio del costo stimato di anticipo (A MANO, dichiarato: la stima è una media e i tempi veri
// variano di un fattore ~2 fra le celle e fra i luoghi). ANTICIPO_FERMO: una decade (la scala vicina nei due versi, dieci
// scatti). PROTEZIONE: due decadi (ciò che si è appena lasciato non si butta: tornare indietro lo ritrova).
// FERMO: 0,05 ln/s (un passo di rotella ogni due secondi: sotto, la rotella è ferma).
export const MARGINE = 2, ANTICIPO_FERMO = Infinity, PROTEZIONE = 2, FERMO = 0.05;

/** Il tempo (s) che manca prima che un prodotto con fascia [sMin, sMax] serva, a scala s e velocità v (ln/s). */
export function tempoCheManca(s, v, sMin, sMax) {
  if (s >= sMin && s <= sMax) return 0;
  if (s > sMax) return v < 0 ? (s - sMax) / -v : Infinity;
  return v > 0 ? (sMin - s) / v : Infinity;
}
/** La distanza in decadi fra s e la fascia. */
export const decadiDa = (s, sMin, sMax) => (s > sMax ? (s - sMax) / LN10 : s < sMin ? (sMin - s) / LN10 : 0);

/**
 * Il piano: quali prodotti chiedere adesso, in ordine. `prodotti`: [{ chiave, sMin, sMax, costoMs, dipende?: [chiavi], filo? }];
 * `stato`: Map chiave → 'pronto' | 'chiesto'; `coda`: { filo: ms di lavoro già chiesto e non finito }. Funzione pura.
 * LA SCADENZA di un prodotto è il tempo che gli manca; quella di una dipendenza è anticipata del costo (per MARGINE) di chi
 * la aspetta. Si chiede quando la scadenza è minore del costo per MARGINE PIÙ il lavoro che il suo filo ha già in coda (i
 * fili fanno una cosa per volta, nell'ordine in cui le ricevono): così una fila di prodotti sullo stesso filo parte in tempo.
 */
export function piano(prodotti, s, v, stato, { latenzaMs = 0, coda = {} } = {}) {
  const per = new Map(prodotti.map((p) => [p.chiave, p])), scad = new Map(prodotti.map((p) => [p.chiave, tempoCheManca(s, v, p.sMin, p.sMax)]));
  for (let giro = 0; giro < 4; giro++) for (const p of prodotti) for (const k of p.dipende || []) if (per.has(k)) scad.set(k, Math.min(scad.get(k), scad.get(p.chiave) - (MARGINE * p.costoMs) / 1000));
  const fermo = Math.abs(v) < FERMO, chiave = (p) => (fermo ? decadiDa(s, p.sMin, p.sMax) : scad.get(p.chiave));
  const cand = prodotti.filter((p) => !stato.has(p.chiave) && !(p.dipende || []).some((k) => stato.get(k) !== 'pronto'))
    .sort((a, b) => chiave(a) - chiave(b) || (a.chiave < b.chiave ? -1 : 1));
  const q = { ...coda }, out = [];
  for (const p of cand) { const f = p.filo ?? '', serve = (MARGINE * p.costoMs + (q[f] || 0) + latenzaMs) / 1000;
    if (scad.get(p.chiave) <= serve || (fermo && decadiDa(s, p.sMin, p.sMax) <= ANTICIPO_FERMO)) { out.push(p.chiave); q[f] = (q[f] || 0) + p.costoMs; } }
  return out;
}

/**
 * La memoria dei prodotti: { metti(chiave, valore, byte), prendi(chiave), libera(s, v, fasce) } col tetto in byte.
 * `fasce`: Map chiave → { sMin, sMax, costoMs } dei prodotti conosciuti; `alLibera(chiave, valore)` per chi tiene risorse.
 */
export function creaMemoria(tetto, { alLibera = () => {} } = {}) {
  const voci = new Map(); let totale = 0, orologio = 0;
  return {
    get totale() { return totale; }, get voci() { return voci; }, tetto,
    metti(chiave, valore, byte) { const v = voci.get(chiave); if (v) totale -= v.byte; voci.set(chiave, { valore, byte, uso: ++orologio }); totale += byte; },
    prendi(chiave) { const v = voci.get(chiave); if (!v) return null; v.uso = ++orologio; return v.valore; },
    ha: (chiave) => voci.has(chiave),
    /** Libera finché il totale non sta sotto il tetto; → le chiavi liberate. */
    libera(s, v, fasce) {
      if (totale <= tetto) return [];
      const protetto = (k) => { const f = fasce.get(k); if (!f) return false; if (decadiDa(s, f.sMin, f.sMax) <= PROTEZIONE) return true; return tempoCheManca(s, v, f.sMin, f.sMax) <= (MARGINE * f.costoMs) / 1000; };
      const candidati = [...voci.entries()].filter(([k]) => !protetto(k)).sort((a, b) => a[1].uso - b[1].uso), via = [];
      for (const [k, x] of candidati) { if (totale <= tetto) break; voci.delete(k); totale -= x.byte; via.push(k); alLibera(k, x.valore); }
      return via;
    },
  };
}

/** La stima del costo: la media mobile esponenziale dei tempi veri (peso 1/4 all'ultimo: A MANO, dichiarato). */
export function creaStime(iniziali) {
  const m = new Map(Object.entries(iniziali));
  return { di: (tipo) => m.get(tipo) ?? 1000, misura(tipo, ms) { const a = m.get(tipo); m.set(tipo, a == null ? ms : 0.75 * a + 0.25 * ms); }, tutte: () => Object.fromEntries(m) };
}

// navigazione.js — LA NAVIGAZIONE, una sola per tutte le viste (lo spazio in 3D, la roccia e le sue finestre, il bagno
// molecolare, la scala quantistica). Il giudizio dell'utente dopo la prova su Windows: «se vai indietro con lo zoom poi è
// difficile tornare avanti, e viceversa; la navigazione è labirintica». La regola, come in Google Earth:
//  · LO STATO della vista è (punto, scala logaritmica s, orientamento). La rotella cambia SOLO s, di un passo fisso (PASSO:
//    un decimo di decade, uguale nei due versi), verso il punto che sta sotto il cursore (l'ÀNCORA): niente oggetti scelti
//    dall'app, nessun passo che dipende da ciò che c'è vicino. Trascinare col sinistro sposta, col destro si orbita, W A S D
//    volano: quelli cambiano punto e orientamento, non s.
//  · UN GESTO è una serie di scatti col cursore sullo stesso pixel e senza altri comandi in mezzo: l'àncora e lo stato
//    d'inizio (stato0) restano fissi, e lo stato è una FUNZIONE PURA di (stato0, àncora, n·PASSO), con n il numero intero di
//    scatti contati dall'inizio (avanti meno indietro). Così N scatti avanti e N indietro riportano n a 0 e lo stato a stato0,
//    bit per bit; e ripassare per lo stesso n ridà lo stesso stato, qualunque sia la strada. Le viste calcolano lo stato in
//    forma chiusa (zoomVerso): p(s) = p0 + (A − p0)·(1 − eˢ), che a s = 0 vale p0 esattamente (1 − e⁰ = 0).
//  · L'INERZIA è solo nel mostrare: il valore mostrato insegue n·PASSO col tempo caratteristico TAU, e quando gli resta meno di
//    FINE (in logaritmo) lo raggiunge esattamente. Lo stato a riposo dipende solo da n.
//  · I PASSAGGI FRA VISTE sono funzione pura della scala: ogni vista dice a quale scala lascia il posto alla vicina (una soglia
//    sola, la stessa nei due versi), e il gesto prosegue nella vista nuova (creaCatena). Il passaggio cade sempre su un
//    multiplo intero del passo (il primo, nel verso del moto, in cui la soglia è passata): così anche la vista nuova parte da
//    uno stato che dipende solo da n, e tornando indietro oltre quel multiplo si ritrova la vista di prima nel suo stato.
// Niente porte, niente isteresi, niente bersagli: le viste lo rispettano nei loro moduli (nucleo.js, vista_pieno.js, mappa.js).

// ln del fattore di uno scatto: un decimo di decade (10^(1/10) ≈ 1,259). La scelta di «Powers of Ten» (Eames 1977), dieci
// passi per ogni potenza di dieci, e quella dei visori di mappe (il passo di Google Earth e di Cesium è dello stesso ordine)
export const PASSO = Math.LN10 / 10;
// l'inerzia: TAU (s) è il tempo in cui il valore mostrato percorre 1 − 1/e del cammino che resta (80 ms: sotto i 100 ms che
// Card, Moran e Newell 1983 danno come soglia della risposta «immediata»); LIMITE è il più che un fotogramma consuma (in ln:
// 0,35, cioè al più un fattore 1,42 in un fotogramma, perché le viste che si preparano a pezzi — le tessere, le celle — non
// saltino); FINE: sotto un decimillesimo di logaritmo (lo 0,01 % della scala, meno di un pixel su uno schermo di 10⁴ pixel)
// il valore mostrato raggiunge il bersaglio esatto
export const TAU = 0.08, LIMITE = 0.35, FINE = 1e-4;

// QUANTO VALE UNO SCATTO della rotella vera. I navigatori danno deltaY in pixel (100 per tacca: Chromium e Firefox), in
// righe (3 per tacca) o in pagine (1). Si contano i deltaY accumulati e si emettono scatti interi: una tacca è uno scatto,
// e un tappetino che manda deltaY piccoli li somma finché fanno una tacca. Lo stesso |deltaY| nei due versi dà lo stesso
// numero di scatti, quindi andata e ritorno si annullano (la somma è di numeri interi, o di numeri con poche cifre: esatta).
export const UNITA_SCATTO = [100, 3, 1];
export function creaContatore() {
  let somma = 0, modo = 0;
  return (e) => {
    const m = e.deltaMode | 0; if (m !== modo) { somma = 0; modo = m; }
    const u = UNITA_SCATTO[m] || UNITA_SCATTO[0]; if (!Number.isFinite(e.deltaY)) return 0;
    somma += e.deltaY; const n = Math.trunc(somma / u); somma -= n * u; return n; // (in avanti, deltaY < 0, avvicina: n < 0)
  };
}

// LA FORMA CHIUSA dello zoom verso un'àncora: p(s) = p0 + (A − p0)·(1 − eˢ) per ogni componente (s > 0 allontana). A s = 0 è
// p0 bit per bit. Vale per i punti (vettori) e per i numeri.
export function zoomVerso(p0, A, s) {
  if (s === 0) return Array.isArray(p0) ? p0.slice() : p0;
  const f = 1 - Math.exp(s);
  return Array.isArray(p0) ? p0.map((x, i) => x + (A[i] - x) * f) : p0 + (A - p0) * f;
}
// una grandezza che scala col passo (una distanza, un lato): q(s) = q0·eˢ, esatta a s = 0
export const scalaCon = (q0, s) => (s === 0 ? q0 : q0 * Math.exp(s));

// quanto del cammino che resta tocca a un fotogramma lungo dt secondi
export function consuma(resto, dt) {
  let L = resto * (dt > 0 ? 1 - Math.exp(-dt / TAU) : 1); L = Math.max(-LIMITE, Math.min(LIMITE, L));
  return Math.abs(resto - L) < FINE ? resto : L;
}

// LA ROTELLA: i gesti e la loro inerzia. inizio(x, y) → l'àncora (con dentro ciò che serve per la forma chiusa: lo stato
// d'inizio), o null se lì la rotella non fa niente (la vista non è pronta); passo(s, àncora) mette la vista allo stato di s
// (s dall'inizio del gesto) e può dire, restituendo un numero, che oltre quel valore di s non si va (il fondo della scala:
// gli scatti oltre non si contano); fine(àncora) quando il valore mostrato ha raggiunto il bersaglio.
// `fotogramma` e `annulla` si possono sostituire (le prove: i fotogrammi a mano).
export function creaRotella({ inizio, passo, fine = null, fotogramma = (f) => requestAnimationFrame(f), annulla = (k) => cancelAnimationFrame(k) }) {
  let g = null, giro = 0, prima = 0;
  const bersaglio = () => g.n * PASSO;
  // la vista allo stato di s; se la vista ha un fondo (restituisce un s diverso), il bersaglio torna al multiplo del passo più
  // vicino al fondo dal lato da cui si viene, e gli scatti in più non si contano
  function mostra(s, verso) {
    const v = passo(s, g.ancora), r = typeof v === 'number' ? v : s; if (r === s) { g.s = s; return; }
    g.n = verso < 0 ? Math.ceil(r / PASSO - 1e-9) : Math.floor(r / PASSO + 1e-9); const T = bersaglio(); if (T !== r) passo(T, g.ancora); g.s = T;
  }
  function avanti(ms) {
    giro = 0; if (!g) return; const dt = prima ? Math.min(0.1, (ms - prima) / 1000) : 1 / 60; prima = ms;
    const T = bersaglio(); if (g.s !== T) { const L = consuma(T - g.s, dt); mostra(Math.abs(T - (g.s + L)) < FINE ? T : g.s + L, Math.sign(T - g.s)); }
    if (g.s !== bersaglio()) { giro = fotogramma(avanti); return; }
    prima = 0; if (fine) fine(g.ancora);
  }
  const R = {
    // n scatti interi (< 0 avvicina) col cursore in (x, y), pixel della pagina. Un cursore su un altro pixel è un gesto nuovo
    scatto(n, x, y) {
      if (!n) return false;
      if (!g || g.x !== x || g.y !== y) { R.chiudi(); const a = inizio(x, y); if (a == null) return false; g = { ancora: a, x, y, n: 0, s: 0 }; }
      g.n += n; if (!giro) { prima = 0; giro = fotogramma(avanti); } return true;
    },
    // un altro comando (trascinare, i tasti, un volo): il gesto finisce dove deve finire (subito al bersaglio) e l'àncora si scorda
    chiudi() { if (giro) { annulla(giro); giro = 0; } if (g && g.s !== bersaglio()) { mostra(bersaglio(), Math.sign(bersaglio() - g.s)); if (fine) fine(g.ancora); } g = null; prima = 0; },
    get gesto() { return g; },
    get attivo() { return !!g && g.s !== bersaglio(); },
  };
  return R;
}

// LA CATENA DELLE VISTE dentro un gesto: un gesto che passa da una vista all'altra è una pila di tratti { vista, stato0, s0,
// verso } (s0: dove comincia il tratto, in s del gesto, sempre un multiplo del passo; verso: −1 se ci si è entrati
// avvicinandosi, +1 allontanandosi). Una vista è { inizio(x, y) → stato0 | null (null: non è pronta), applica(stato0, s) → il
// suo stato a s (s dall'inizio del tratto; se restituisce un numero, è l's raggiunto: un fondo), passa(stato0, s, verso) →
// null o la vista vicina in cui si entra a quello s (montata adesso), lascia(vicina, indietro) quando la si lascia,
// riprendi(daChi) quando ci si torna }. applica e passa sono funzioni pure dello stato0 e di s; passa si chiede solo sui
// multipli del passo, nell'ordine in cui li si attraversa (vedi in cima).
export function creaCatena(v0, x, y) {
  const st0 = v0 ? v0.inizio(x, y) : null; if (st0 == null) return null;
  const tratti = [{ vista: v0, stato0: st0, s0: 0, verso: 0 }];
  let ultimo = 0; // (l's dell'ultimo stato mostrato)
  const qui = () => tratti[tratti.length - 1];
  const torna = (s) => { while (tratti.length > 1 && (s - qui().s0) * qui().verso < 0) { const t = tratti.pop(); t.vista.lascia?.(qui().vista, true); qui().vista.riprendi?.(t.vista); } };
  const intero = (a) => Math.abs(a - Math.round(a)) < 1e-9;
  return {
    tratti, x, y,
    // porta la vista allo stato di s (s del gesto); → l's raggiunto (diverso da s se si è arrivati a un fondo)
    vai(s) {
      const verso = Math.sign(s - ultimo);
      if (verso) {
        const a = ultimo / PASSO, b = s / PASSO, j0 = intero(a) ? Math.round(a) + verso : verso < 0 ? Math.floor(a) : Math.ceil(a), j1 = intero(b) ? Math.round(b) : verso < 0 ? Math.ceil(b) : Math.floor(b);
        for (let j = j0; verso < 0 ? j >= j1 : j <= j1; j += verso) {
          const sj = j * PASSO; torna(sj); const t = qui();
          if (tratti.length > 1 && verso === -t.verso) continue; // (verso l'inizio del tratto si torna indietro, non si passa altrove)
          const nuova = t.vista.passa?.(t.stato0, sj - t.s0, verso); if (!nuova) continue;
          t.vista.applica(t.stato0, sj - t.s0); t.vista.lascia?.(nuova, false); const st = nuova.inizio(x, y);
          if (st == null) { t.vista.riprendi?.(nuova); ultimo = sj; return sj; } // (la vista nuova non è pronta: ci si ferma alla soglia)
          tratti.push({ vista: nuova, stato0: st, s0: sj, verso });
        }
      }
      torna(s); const t = qui(), r = t.vista.applica(t.stato0, s - t.s0), fatto = typeof r === 'number' ? t.s0 + r : s; ultimo = fatto; return fatto;
    },
    get vista() { return qui().vista; },
  };
}

// corpo_specie.js — IL CORPO DI OGNI SPECIE, DAL SUO INDIRIZZO. Dossier 24.
//
// Una nicchia ha un corpo calcolato (creatura.js: la forma che la fisica dà a quel modo di vivere, a quella taglia). Le sue specie
// non sono copie: ciascuna è la punta di una linea, e lungo la linea la forma è cambiata. La regola è quella dei caratteri
// (tratti.js, Ornstein–Uhlenbeck sull'albero, Hansen 1997 [R]), applicata ai campi del corpo: i campi di creatura.js (densità,
// cinque tessuti, fase del battito) sono il corpo della nicchia più una somma di onde nel volume, e l'ampiezza di ogni onda è un
// carattere che deriva lungo l'albero con ottimo zero (la forma della nicchia è l'ottimo). Due specie sorelle hanno le stesse
// onde fino al loro antenato comune: si somigliano tanto quanto sono parenti. Le onde (direzione e fase) sono della nicchia d'origine,
// le stesse per tutte le sue specie: è l'insieme delle direzioni in cui la forma di quella stirpe può cambiare.
// Il corpo così ottenuto si VALUTA (misura_corpo.js: la fisica dice quanto rende, R*, alla taglia, temperatura e ossigeno della
// specie) oppure si RICRESCE (creatura.js con giri) quando lo si vuole all'ottimo locale.
// SCELTE DICHIARATE [L]: 6 onde per campo, numeri d'onda interi da −2 a 2 per asse (forme grandi quanto il corpo o la sua metà);
// ampiezza tipica 0,3 (in unità dei campi, che vanno per lo più da −3 a 3); memoria 300 Ma, come la cresta (CARATTERI).
import { serie } from '../camera/eredita.js';

export const GENI = Object.freeze({ onde: 6, campi: 8, ampiezza: 0.3, memoria: 300 });
export const quantiGeni = (G = GENI) => G.campi * G.onde + 2; // più i due battiti (ln frequenza di crociera e di fuga)

/** Le onde della stirpe: indirizzo della nicchia d'origine → [campo][onda] = { k: [kx, ky, kz], f } */
export function ondeDellaStirpe(indirizzo, G = GENI) {
  const u = serie(indirizzo, 'vita/corpo/onde');
  return Array.from({ length: G.campi }, (_, q) => Array.from({ length: G.onde }, (_, m) => { const b = 4 * (q * G.onde + m); return { k: [0, 1, 2].map((z) => Math.round(-2.5 + 5 * u(b + z)) || (z === 0 ? 1 : 0)), f: 2 * Math.PI * u(b + 3) }; }));
}

/** stato: lo .stato del corpo della nicchia (creatura.js); n: [X, Y, Z] della sua griglia; geni: vettore della specie (ampiezze, poi
 *  i due battiti); onde: ondeDellaStirpe → lo stato della specie, che creatura.js e misuraCorpo leggono come qualunque stato */
export function statoDellaSpecie(stato, n, geni, onde, G = GENI) {
  const [X, Y, Z] = n, norma = 1 / Math.sqrt(G.onde / 2);
  return { ...stato, x: stato.x.map((campo, q) => { if (q >= G.campi) return campo; const W = onde[q], A = W.map((_, m) => geni[q * G.onde + m] * norma);
    return campo.map((v, c) => { const i = c % X, j = ((c / X) | 0) % Y, k = (c / (X * Y)) | 0; let s = v; for (let m = 0; m < W.length; m++) s += A[m] * Math.sin(2 * Math.PI * (W[m].k[0] * i / X + W[m].k[1] * j / Y + W[m].k[2] * k / Z) + W[m].f); return s; }); }),
    lf: stato.lf + geni[G.campi * G.onde], lff: stato.lff + geni[G.campi * G.onde + 1] };
}

// protocellule.js — ANFIFILI, VESCICOLE E LA RAF DENTRO (prototipo 4). Dossier: research_notes/Vita/4_protocellule.md.
//
// REGIME B (equilibrio d'aggregazione). La legge per specie è quella del codice: molecole_forze.js aggregazione() dà la
// CMC (Tanford 1980), il parametro d'impacchettamento p = v/(a0·l) (Israelachvili, Mitchell e Ninham 1976) e la forma
// (micelle, doppio strato…). Qui si aggiungono:
//   · IL MODELLO A PSEUDOFASE (Shinoda e Hutchinson 1962): sotto la CMC tutto è monomero; sopra, il monomero resta alla
//     CMC e il resto è aggregato. c_mono + c_agg = c_tot esattamente (la massa si conserva);
//   · IL SALE 1:1 (Corrin e Harkins 1947, JACS 69, 683): ln CMC = cost − β·ln(c_controioni), con c_controioni = CMC + c_sale
//     e β = 0,6, la stessa frazione di controioni legati che aggregazione() usa (misurata sui saponi). Si risolve il punto
//     fisso CMC = CMC₀·(CMC₀/(CMC + c_sale))^β (monotono: bisezione in log, 200 passi, gli stessi bit ovunque);
//   · I CATIONI DOPPI (Mg²⁺, Ca²⁺): precipitano i saponi M(RCOO)₂ quando [M²⁺]·[RCOO⁻]² supera il loro Ksp. Il Ksp per
//     catena NON è nel progetto né qui: si passa come ingresso con la sua fonte; senza, l'esito è «ignoto» (non sì né no).
// REGIME A (forma chiusa):
//   · le vescicole del luogo: molecole per vescicola di raggio R e spessore del doppio strato d = 2·l (Tanford):
//     n = (4π R² + 4π (R − d)²)/a0; il loro numero per litro è c_agg·N_A/n. Il raggio non lo fissa l'equilibrio (dipende
//     da come si formano: è cinetica) → si dà come banda, mai come un numero solo;
//   · la permeazione di un soluto (Fick attraverso il doppio strato): dc_in/dt = (3P/R')·(c_out − c_in), R' = R − d, quindi
//     c_in(t) = c_out + (c_in0 − c_out)·e^(−3P t/R'). Il coefficiente P va dato con la sua fonte (nessuno è scritto a mano qui);
//   · crescita e divisione alla Gánti: una vescicola che incorpora anfifili a ritmo proporzionale all'area raddoppia l'area
//     in t₂ = ln 2 / k_inc, e lì si divide (chemoton: Gánti 2003, cap. 4). k_inc è un ingresso (cinetica non nel progetto).
// LA RAF IN UNA VESCICOLA (regime B, campione per indirizzo): alla chiusura una vescicola di volume interno V = 4/3·π·R'³
// prende di ogni specie un numero di Poisson di media λ = c·N_A·V (molecole indipendenti e diluite: Poisson è esatto).
// La probabilità che contenga almeno una copia di ciascun membro necessario è Π(1 − e^(−λ_i)); il campione deterministico
// usa poisson() di gillespie.js con serie(indirizzo, 'vita/poisson/vescicola…').
// DETERMINISMO: solo le funzioni a bit fissi di eventi.js e gillespie.js (logEsatto, expEsatto, poisson); Math.pow e
// Math.log non entrano negli esiti campionati (entrano solo in aggregazione(), che è già del codice).
import { aggregazione } from '../camera/molecole_forze.js';
import { logEsatto } from '../camera/eventi.js';
import { expEsatto, poisson, N_A } from './gillespie.js';

export const BETA_CONTROIONI = 0.6; // la stessa di molecole_forze.js (saponi di sodio, Corrin e Harkins 1947)

/** L'anfifilica nel luogo: { cmc0, cmc (con il sale 1:1), forma, p, a0 (Å²), l (Å), d (m) } o null se non si aggrega. */
export function anfifilica(smiles, { T = 298.15, pH = 7, sale = 0 } = {}) {
  const a = aggregazione(smiles, { T, pH }); if (!a.cmc) return null;
  const l = 1.5 + 1.265 * a.coda; // Å, la lunghezza della catena di Tanford (la stessa di aggregazione)
  return { smiles, cmc0: a.cmc, cmc: cmcConSale(a.cmc, sale, a.caricaNellAggregato > 0.5 ? BETA_CONTROIONI : 0), forma: a.forma, p: a.impacchettamento, a0: a.areaTesta, l, d: 2 * l * 1e-10, carica: a.caricaNellAggregato };
}

/** Corrin–Harkins: CMC con c_sale mol/L di sale 1:1. Punto fisso per bisezione su ln CMC (monotono), 200 passi. */
export function cmcConSale(cmc0, cSale, beta = BETA_CONTROIONI) {
  if (!(cSale > 0) || !(beta > 0)) return cmc0;
  const f = (lc) => lc - logEsatto(cmc0) + beta * (logEsatto(expEsatto(lc) + cSale) - logEsatto(cmc0)); // = 0 al punto fisso
  let lo = logEsatto(cmc0) - 50, hi = logEsatto(cmc0);
  for (let i = 0; i < 200; i++) { const m = 0.5 * (lo + hi); if (f(m) > 0) hi = m; else lo = m; }
  return expEsatto(0.5 * (lo + hi));
}

/** Pseudofase: { mono, agg } in mol/L (somma esatta = cTot). */
export const ripartisci = (cTot, cmc) => (cTot <= cmc ? { mono: cTot, agg: 0 } : (() => { const agg = cTot - cmc; return { mono: cTot - agg, agg }; })()); // (mono = totale − aggregato: la somma torna al totale)

/** I cationi doppi: { esito: 'precipita' | 'no' | 'ignoto', Q, Ksp } per [M²⁺] e l'anione libero (≈ il monomero carico). */
export function saponeDoppio(cM2, cAnione, Ksp = null) {
  const Q = cM2 * cAnione * cAnione;
  return Ksp == null ? { esito: 'ignoto', Q, Ksp } : { esito: Q > Ksp ? 'precipita' : 'no', Q, Ksp };
}

/** Le vescicole: molecole per vescicola, vescicole per litro, volume interno (L) per raggio R (m). */
export function vescicole(anf, cAgg, R) {
  const a0 = anf.a0 * 1e-20, Ri = R - anf.d; if (!(Ri > 0)) return null;
  const n = (4 * Math.PI * (R * R + Ri * Ri)) / a0;
  return { molecolePerVescicola: n, perLitro: (cAgg * N_A) / n, volumeInterno: ((4 / 3) * Math.PI * Ri ** 3) * 1000 };
}

/** Permeazione chiusa: c_in(t) con P (m/s, con la sua fonte) e raggio interno R' (m). */
export const dentro = (t, { cIn0, cOut, P, Ri }) => cOut + (cIn0 - cOut) * expEsatto((-3 * P * t) / Ri);

/** Tempo di raddoppio dell'area (crescita proporzionale all'area con costante k_inc, 1/s): Gánti. */
export const raddoppio = (kInc) => 0.6931471805599453 / kInc;

/**
 * La RAF può stare in una vescicola del luogo? membri: { specie: mol/L } (le specie della RAF che non sono cibo sempre
 * presente: catalizzatori e intermedi prodotti). → { P (probabilità di almeno una copia di tutti), lambda, campione (copie
 * per indirizzo), tutti (il campione le ha tutte) }
 */
export function rafInVescicola(membri, V, indirizzo) {
  const nomi = Object.keys(membri).sort(), lambda = {}, campione = {}; let lnP = 0;
  for (const k of nomi) { const l = membri[k] * N_A * V; lambda[k] = l; lnP += logEsatto(-(expEsatto(-l) - 1)); campione[k] = poisson(l, indirizzo, `vescicola/${k}`); }
  return { P: expEsatto(lnP), lambda, campione, tutti: nomi.every((k) => campione[k] > 0) };
}

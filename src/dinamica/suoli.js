// suoli.js — dossier 18 §3: il suolo nasce dalla roccia e dal clima.
//  · PRODUZIONE (Heimsath, Dietrich, Nishiizumi e Finkel 1997, Nature 388 [a memoria]): la roccia sotto il suolo si consuma a
//    P = P0·clima·exp(−s/h0), h0 = 0,5 m: più suolo c'è, meno la roccia sente pioggia e gelo. Il suolo guadagna
//    P·fres·ρ_roccia/ρ_suolo (fres: residuo della roccia, litologie.js; ρr/ρs = 2,6/1,4 [a memoria]); il resto se ne va
//    in soluzione (carsismo: calcare con fres 0,05 abbassa la superficie quasi senza suolo).
//  · TRASPORTO: il creep dei versanti muove il suolo, non la roccia a blocchi nuda: peso 1 − exp(−s/h0) (flusso
//    proporzionale allo spessore, Furbish e altri; Heimsath 2005 [a memoria]). Fiumi e versanti tolgono e posano suolo:
//    s = max(0, s + Δh); il deposito cumulato (dep) segna le alluvioni.
//  · TIPO (classi WRB 2015, semplificate [a memoria]; criteri dichiarati in classifica()).
export const SUOLI = { h0: 0.5, rapporto: 2.6 / 1.4 };
export function produci(h, s, k, P0, fres, clima, dt) {
  const P = P0 * clima * Math.exp(-s[k] / SUOLI.h0) * dt, g = P * fres * SUOLI.rapporto;
  s[k] += g; h[k] += g - P;
}
export const TIPI = {
  Leptosol: null, // suolo sottile: il colore è quello della roccia
  Fluvisol: [0.22, 0.19, 0.15], Vertisol: [0.12, 0.11, 0.09], Andosol: [0.09, 0.08, 0.07], Calcisol: [0.45, 0.41, 0.34],
  TerraRossa: [0.30, 0.14, 0.08], Arenosol: [0.45, 0.38, 0.27], Regosol: null, Cambisol: [0.20, 0.15, 0.10],
}; // colori: riflettanze 650/550/450 nm da colori Munsell tipici [a memoria, DEBOLI: solo resa]
// criteri: s < 0,25 m Leptosol (roccia entro 25 cm, WRB); deposito > metà dello spessore e pendenza < 5 % Fluvisol; roccia
// madre argillosa, s ≥ 0,5 m e pendenza < 15 % Vertisol; vulcanica Andosol; carbonatica: clima arido Calcisol, altrimenti
// terra rossa (Luvisol/Cambisol cromico); sabbiosa Arenosol; pendenza > 50 % Regosol; altrimenti Cambisol.
export function classifica(s, dep, famiglia, pend, arido) {
  if (s < 0.25) return 'Leptosol';
  if (dep > 0.5 * s && pend < 0.05) return 'Fluvisol';
  if (famiglia === 'argilla' && s >= 0.5 && pend < 0.15) return 'Vertisol';
  if (famiglia === 'vulcanico') return 'Andosol';
  if (famiglia === 'carbonato') return arido ? 'Calcisol' : 'TerraRossa';
  if (famiglia === 'sabbia') return 'Arenosol';
  if (pend > 0.5) return 'Regosol';
  return 'Cambisol';
}

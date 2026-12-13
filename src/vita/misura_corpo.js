// misura_corpo.js — UN CORPO GIÀ TROVATO, IN CONDIZIONI NUOVE. Dossier 24.
// Un corpo ottimo non si rifà da zero quando cambiano un po' le condizioni (temperatura, ossigeno, taglia): si rivaluta così com'è.
// Per il teorema dell'inviluppo (Milgrom e Segal 2002 [R]) l'ottimo spostato differisce dal vecchio corpo rivalutato solo al
// secondo ordine nello spostamento: la rivalutazione costa secondi, la ricerca ore. Ciò che si perde (la forma che si
// riadatta) è dichiarato come `da`: le condizioni in cui il corpo è stato trovato.
// b: il json salvato da cre.mjs (n, s, cibo, modo, T, O2); stato: il suo .stato; qui: { T, O2, raggio } → ciò che serve all'ecosistema
import { creatura, VITA } from './creatura.js';

export function misuraCorpo(b, stato, qui = {}) {
  const cibo = b.cibo ?? b.nome, modo = b.modo ?? 'nuota', fermo = modo === 'fermo', fine = 8, [X, Y, Z] = b.n, R0 = qui.raggio ?? 3e-3;
  const T = qui.T ?? b.T ?? 298.15, O2 = qui.O2 ?? b.O2 ?? 1;
  const r = creatura('cosmo 1/creatura/' + b.s, { fini: [5, fine], giri: [0, 0], stato, fermo, T, O2, raggio: R0, lungo: X / fine, largo: Y / fine, alto: Z / fine, vita: cibo === 'preda' ? {} : { cibo, Vp: 0 } });
  const lati = fermo ? 1 : 2, h = r.h, tot = r.Rl * r.G * lati; let C = 0; const e = [X, 0, Y, 0];
  r.d.forEach((v, q) => { C += v; if (v > 0.5) { /* impronta: l'ombra del corpo sul fondo */ const i = q % X, j = ((q / X) | 0) % Y; e[0] = Math.min(e[0], i); e[1] = Math.max(e[1], i); e[2] = Math.min(e[2], j); e[3] = Math.max(e[3], j); } });
  const Cb = C * h ** 3 * VITA.carbonio * lati, impronta = fermo ? (e[1] - e[0] + 1) * (e[3] - e[2] + 1) * h * h : 0; // mol C; m² di fondo (chi nuota non ne occupa)
  return { cibo, modo, T, O2, raggio: R0, da: { T: b.T ?? 298.15, O2: b.O2 ?? 1, raggio: 3e-3 }, R: r.R, tot, Cb, impronta, U: r.U, resa: r.resa, residuo: r.residuo };
}

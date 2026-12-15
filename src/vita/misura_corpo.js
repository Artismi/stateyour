// misura_corpo.js — UN CORPO GIÀ TROVATO, IN CONDIZIONI NUOVE. Dossier 24.
// Un corpo ottimo non si rifà da zero quando cambiano un po' le condizioni (temperatura, ossigeno, taglia): si rivaluta così com'è.
// Per il teorema dell'inviluppo (Milgrom e Segal 2002 [R]) l'ottimo spostato differisce dal vecchio corpo rivalutato solo al
// secondo ordine nello spostamento: la rivalutazione costa secondi, la ricerca ore. Ciò che si perde (la forma che si
// riadatta) è dichiarato come `da`: le condizioni in cui il corpo è stato trovato.
// b: il json salvato da cre.mjs (n, s, cibo, modo, T, O2); stato: il suo .stato; qui: { T, O2, raggio, giri } → ciò che serve all'ecosistema.
// giri > 0: la ricerca riparte dal corpo salvato e lo riadatta alle condizioni nuove per quei giri (alla maglia fine); restituisce
// anche il nuovo stato, da cui si può ripartire per la taglia vicina.
import { creatura, VITA } from './creatura.js';

export function misuraCorpo(b, stato, qui = {}) {
  const cibo = b.cibo ?? b.nome, modo = b.modo ?? 'nuota', fermo = modo === 'fermo', fine = 8, [X, Y, Z] = b.n, R0 = qui.raggio ?? 3e-3;
  const T = qui.T ?? b.T ?? 298.15, O2 = qui.O2 ?? b.O2 ?? 1;
  const r = creatura('cosmo 1/creatura/' + b.s, { fini: [5, fine], giri: [0, qui.giri ?? 0], stato, fermo, T, O2, raggio: R0, lungo: X / fine, largo: Y / fine, alto: Z / fine, vita: cibo === 'preda' ? {} : { cibo, Vp: 0 } });
  const lati = fermo ? 1 : 2, h = r.h, tot = r.Rl * r.G * lati; let C = 0; const e = [X, 0, Y, 0];
  r.d.forEach((v, q) => { C += v; if (v > 0.5) { /* impronta: l'ombra del corpo sul fondo */ const i = q % X, j = ((q / X) | 0) % Y; e[0] = Math.min(e[0], i); e[1] = Math.max(e[1], i); e[2] = Math.min(e[2], j); e[3] = Math.max(e[3], j); } });
  const Cb = C * h ** 3 * VITA.carbonio * lati, impronta = fermo ? (e[1] - e[0] + 1) * (e[3] - e[2] + 1) * h * h : 0; // mol C; m² di fondo (chi nuota non ne occupa)
  // la forma: quanto è lungo, largo e alto il corpo (mm, il corpo intero: chi è calcolato a metà si specchia), e di che tessuti è fatto
  const ext = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]; r.d.forEach((v, q) => { if (v < 0.5) return; const p = [q % X, ((q / X) | 0) % Y, (q / (X * Y)) | 0]; for (let a = 0; a < 3; a++) { ext[2 * a] = Math.min(ext[2 * a], p[a]); ext[2 * a + 1] = Math.max(ext[2 * a + 1], p[a]); } });
  const mm = (a) => +(((ext[2 * a + 1] - ext[2 * a] + 1) * h * 1e3) * (a === 1 && !fermo ? 2 : 1)).toPrecision(3), tess = ['T', 'Z', 'M', 'S', 'B'].map((k) => r.P[k].reduce((x, y) => x + y, 0)), tt = tess.reduce((x, y) => x + y, 0) || 1;
  const forma = { lungo: mm(0), largo: mm(1), alto: mm(2), tessuti: Object.fromEntries(['assorbe', 'digerisce', 'contrae', 'sostiene', 'trasporta'].map((k, i) => [k, +(tess[i] / tt).toFixed(3)])) };
  return { ...(qui.corpo ? { corpo: r } : {}), cibo, modo, T, O2, raggio: R0, forma, da: { T: b.T ?? 298.15, O2: b.O2 ?? 1, raggio: 3e-3 }, R: r.R, tot, Cb, impronta, U: r.U, resa: r.resa, residuo: r.residuo, giri: qui.giri ?? 0, stato: qui.giri ? r.stato : null };
}

// siti_acqua.js — agganciato da molecole_pdb/bagno_pieno.js (cellaIniziale): i centri delle molecole dei liquidi d'acqua.
// faseIn(M, x, y, z) è quella di bagno_pieno.js (passata per non importarla in giro).
import { TEMPLATE_MW } from '../camera/acqua_mw.js';
import { serie } from '../camera/eredita.js';
import { rad3 } from './mate.js'; // (gli stessi bit su ogni motore)
// I SITI DEI LIQUIDI D'ACQUA DALL'EQUILIBRIO (PROGETTO_DINAMICA.md, regime B): invece di una griglia scossa e impacchettata
// (che non è la struttura dell'acqua: accesa la dinamica di mW la cella si scaldava a ~1700 K), i centri delle molecole di
// una fase liquida che contiene acqua sono i siti della scatola d'equilibrio di mW (acqua_mw.js: Monte Carlo a 298,15 K,
// Molinero e Moore 2009), ripetuta in tutto lo spazio come un reticolo (continua fra le celle, senza cuciture), con uno
// scarto del luogo e scalata alla densità della fase (lato·∛(n_scatola/n)). La specie di ogni sito si tira nelle frazioni
// molari come prima: gli ioni prendono un sito d'acqua. LIMITE: la scatola si ripete ogni ~3 nm (scalata).
const SITI_MW = (() => { const T = TEMPLATE_MW, L = T.latoNm * 10, b = typeof Buffer !== 'undefined' ? Uint8Array.from(Buffer.from(T.posizioni, 'base64')) : Uint8Array.from(atob(T.posizioni), (c) => c.charCodeAt(0));
  const q = new Int16Array(b.buffer); return { L, n: T.N / L ** 3, f: Float64Array.from(q, (v) => (v + 32768) / 65536) }; })();
export const conAcqua = (F) => F.stato === 'liquido' && F.specie?.some((x) => x.nome === 'H2O');
export function sitiAcqua(M, f, b0, b1, faseIn) {
  const F = M.fasi[f], Lt = SITI_MW.L * rad3(SITI_MW.n / F.n), s = serie(M.indirizzo, `pieno/acqua ${f}`), o = [s(0) * Lt, s(1) * Lt, s(2) * Lt], siti = [], N = SITI_MW.f.length / 3;
  const t0 = [0, 1, 2].map((e) => Math.floor((b0[e] - o[e]) / Lt)), t1 = [0, 1, 2].map((e) => Math.floor((b1[e] - o[e]) / Lt));
  for (let c = t0[2]; c <= t1[2]; c++) for (let b = t0[1]; b <= t1[1]; b++) for (let a = t0[0]; a <= t1[0]; a++) for (let m = 0; m < N; m++) {
    const p = [o[0] + (a + SITI_MW.f[3 * m]) * Lt, o[1] + (b + SITI_MW.f[3 * m + 1]) * Lt, o[2] + (c + SITI_MW.f[3 * m + 2]) * Lt];
    if (p[0] >= b0[0] && p[0] < b1[0] && p[1] >= b0[1] && p[1] < b1[1] && p[2] >= b0[2] && p[2] < b1[2] && faseIn(M, ...p) === f) siti.push(p); }
  return siti;
}

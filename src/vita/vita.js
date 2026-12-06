// vita.js — LA CATENA: dalla chimica del luogo alla biosfera. Dossier: research_notes/Vita/9_catena.md.
// Composizione pura dei prototipi 3, 3b, 6a, 6b, 7a, 8. Ciò che è ignoto resta un ramo con peso null.
import { abiogenesi } from './polimeri.js';
import { abiogenesiAttivata } from './attivati.js';
import { tappeto } from './tappeti.js';
import { profilo, RHO_TAPPETO, K_PAR_TAPPETO } from './profili.js';
import { ossigenoDelPianeta } from './atmosfera.js';
import { raggioMassimo, pO2DaInventario, piramide } from './ecosistemi.js';
import { TMOL_PER_BAR } from './atmosfera.js';

const centro = ([a, b]) => Math.sqrt(a * b);

/**
 * luogo: { indirizzo, V (L), c0, aw, T (K), M0 (monomeri attivati, mol/L), stampo, Tstella, I (W/m² medi), riducente, O0, Sb (mol/m³), A (m²) }
 * pianeta: { indirizzo, flussi: { FB, FV, FM, phiCH4 } }, rami: { evento: esito }, t: anni dalla nascita della fotosintesi ossigenica
 */
export function vitaDelLuogo(luogo, pianeta, rami = {}, t = 0) {
  // 1. abiogenesi: due vie, stesso evento
  const eq = abiogenesi(luogo, rami), att = abiogenesiAttivata({ ...luogo, M0: luogo.M0 ?? 0 }, rami);
  const possibile = eq.possibile || att.possibile, esito = possibile ? (rami[eq.evento] ?? 0) | 0 : 0;
  const out = { abiogenesi: { evento: eq.evento, possibile, esito, peso: null, catene: { equilibrio: eq.catene, attivata: att.catene } } };
  if (!esito) return out;
  // 2. tappeto: il ramo della fotosintesi ossigenica è del pianeta
  const evOss = `${pianeta.indirizzo}/vita/fotosintesi_ossigenica`, oss = (rami[evOss] ?? 0) | 0;
  const tap = tappeto(luogo, { [`${luogo.indirizzo}/vita/abiogenesi`]: 1, [`${luogo.indirizzo}/vita/fotosintesi_ossigenica`]: oss });
  out.tappeto = { tipo: tap.tipo, X: tap.X, rgb: tap.rgb, riflettanza: tap.riflettanza };
  if (!tap.tipo) return out;
  // 3–4. profili a mezzogiorno e NPP alla luce media (limite superiore)
  const base = { tipo: tap.tipo, X: tap.X, rho: centro(RHO_TAPPETO), T: luogo.T, Tstella: luogo.Tstella, O0: luogo.O0, Sb: luogo.Sb, Kpar: centro(K_PAR_TAPPETO) };
  const mezzo = profilo({ ...base, I: Math.PI * luogo.I }), medio = profilo({ ...base, I: luogo.I });
  const NPP = Math.max(0, medio.flussoSu + medio.flussoSolfuro);
  out.profilo = { fronte: mezzo.zf, Omax: mezzo.Omax, zOmax: mezzo.zOmax, NPP };
  // 5. aria del pianeta
  const aria = ossigenoDelPianeta(pianeta.indirizzo, pianeta.flussi, rami);
  const O2 = aria.ossico ? aria.O(t) : aria.anossico ? aria.anossico.O2 : 0, pO2 = pO2DaInventario(O2);
  out.aria = { Koxy: aria.Koxy, ossico: aria.ossico, O2, pO2, CH4bar: aria.anossico?.CH4bar ?? null, evento: evOss, peso: null };
  // 6. organismi
  const r = pO2 > 0 ? raggioMassimo({ pO2, T: luogo.T }) : 0;
  out.organismi = { rMax: r, piramide: r > 0 ? piramide({ NPP, A: luogo.A ?? 1, T: luogo.T, r }) : { livelli: [], nMax: 0 } };
  return out;
}
export { TMOL_PER_BAR };

// scambio.js — QUANDO SERVE UN ORGANO DI RESPIRAZIONE. Dossier: research_notes/Vita/15b_scambio_gas.md.
//
// Bilancio fra l'O₂ che il metabolismo chiede e quello che entra per diffusione (Fick) attraverso la pelle. Se la pelle non
// basta, la superficie mancante è quella di un organo di scambio (polmone, branchia), qualunque nome gli si dia dopo.
// Funzione pura: nessun organo scritto.
import { D_O2, KJ_PER_O2 } from './profili.js';
import { ossigenoSciolto } from './ecosistemi.js';
import { LEGGI } from './fauna.js';

export const ECTOTERMO = 1 / 8; // metabolismo degli ectotermi rispetto a Kleiber [da leggere; banda 1/5–1/20]
export const DELTA = [1e-6, 20e-6]; // m, spessore della barriera di scambio [da leggere]
// distanza di diffusione della pelle che respira, misurata: salamandra pezzata 31 µm, rana leopardo 41 µm (J Anat 2018,
// doi 10.1111/joa.12843, tab. 3 [Va: letta in estratto, allineamento delle colonne incerto]); wallaby neonato 30–35 µm
export const DELTA_PELLE = [31e-6, 41e-6];

/** Metabolismo (W) di massa M (kg). */
export const metabolismo = (M, termia = 'endotermo') => LEGGI.kleiber * Math.pow(M, 0.75) * (termia === 'ectotermo' ? ECTOTERMO : 1);
/** Superficie della pelle (m², Meeh). */
export const pelle = (M) => LEGGI.meeh * Math.pow(M, 2 / 3);
/** Differenza di concentrazione massima attraverso la barriera (mol/m³): O₂ sciolto alla pO₂ del mezzo. */
export const salto = (pO2 = 0.21, T = 298.15) => ossigenoSciolto(pO2, T);

/** Superficie di scambio richiesta (m²) per il metabolismo di M, con barriera δ. */
export function superficieRichiesta(M, { termia = 'endotermo', delta = DELTA[0], pO2 = 0.21, T = 298.15, D = D_O2 } = {}) {
  const J = metabolismo(M, termia) / (KJ_PER_O2 * 1e3); // mol O₂/s
  return (J * delta) / (D * salto(pO2, T));
}

/** Massa critica oltre la quale la pelle non basta (forma chiusa). */
export function massaCritica({ termia = 'endotermo', delta = DELTA[0], pO2 = 0.21, T = 298.15, D = D_O2 } = {}) {
  const B0 = LEGGI.kleiber * (termia === 'ectotermo' ? ECTOTERMO : 1);
  return Math.pow((LEGGI.meeh * D * salto(pO2, T) * KJ_PER_O2 * 1e3) / (B0 * delta), 1 / (0.75 - 2 / 3));
}

/** Serve un organo di scambio? → { serve, richiesta (m²), pelle (m²), mancante (m²) } */
export function serveOrgano(M, o = {}) {
  const r = superficieRichiesta(M, o), p = pelle(M);
  return { serve: r > p, richiesta: r, pelle: p, mancante: Math.max(0, r - p) };
}

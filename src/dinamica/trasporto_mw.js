// trasporto_mw.js — I COEFFICIENTI DI TRASPORTO DELL'ACQUA mW A 298,15 K, MISURATI NEL PROGETTO (compito 4; dossier
// research_notes/Ricerca e sviluppo/4_trasporto_mw.md). Non sono scritti a mano: vengono dagli strumenti indicati
// (strumenti/rilassamento_mw.mjs per D, strumenti/trasporto_mw.mjs per η e κ_T, 1000 molecole, V8 di Electron), ognuno con la
// sua barra d'errore (errore standard fra corse indipendenti). Rifare le misure se cambia la legge (mw_legge.js).
export const TRASPORTO_MW_298 = Object.freeze({
  D: { valore: 6.236e-9, errore: 0.100e-9, unita: 'm²/s', metodo: 'Einstein (MSD 10–30 ps), 5 corse × 60 ps, scatola di L = 31,07 Å', confronto: '6,5·10⁻⁹ (Molinero e Moore 2009, Tab. 1)' },
  Dinfinito: { valore: 6.92e-9, errore: 0.11e-9, unita: 'm²/s', metodo: 'D + ξkT/(6πηL), ξ = 2,837297 (Yeh e Hummer 2004)' },
  eta: { valore: 2.91e-4, errore: 0.21e-4, unita: 'Pa·s', metodo: 'Green–Kubo sulle 5 componenti del deviatore, plateau 2–4 ps, 8 corse × 100 ps', confronto: 'nessun valore pubblicato trovato per mW' },
  kappaT: { valore: 1.926e-5 / 101325, errore: 0.017e-5 / 101325, unita: '1/Pa', metodo: 'S(k → 0) = ρkTκ_T, S₀ + a·k² su k < 0,8 Å⁻¹, 8 corse', confronto: '1,9·10⁻⁵ atm⁻¹ (Molinero e Moore 2009, p. 8)' },
});
/** IL FATTORE DI TEMPO DI mW (proposta, non applicata): mW diffonde s volte più in fretta dell'acqua vera
 *  (D_∞(mW)/D_sperimentale, con D_sperimentale = 2,3·10⁻⁹ m²/s, Molinero e Moore 2009 Tab. 1). Un picosecondo di dinamica mW
 *  corrisponde, per la diffusione, a s picosecondi d'acqua vera; la viscosità dà lo stesso rapporto entro l'errore (0,890/0,291
 *  = 3,06 ± 0,22). Chi vuole il tempo vero nel bagno moltiplica per s il tempo di mW. */
export const FATTORE_TEMPO_MW = Object.freeze({ s: 3.01, errore: 0.05 });

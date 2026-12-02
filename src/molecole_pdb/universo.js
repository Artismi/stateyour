// universo.js — LE MOLECOLE DELLA CHIMICA DI QUESTO UNIVERSO, per l'Atlante.
//
// Le specie vengono dalle regole (camera/molecole_reazioni.js, molecole_rete.js, reazioni.js): nel punto guardato la rete
// è quella che mappa.js calcola per la finestra d'acqua sotto il micron (window.__chimicaQui); se non si è guardato niente,
// la rete di un'acqua prebiotica d'esempio (formaldeide, acido cianidrico, ammoniaca, anidride carbonica a 1 mM, 25 °C, pH 7).
// Tutte le molecole stanno IN POTENZA nelle regole: la rete se ne fa vedere solo il fronte che si espande a ogni generazione
// (profondità), e ognuna si apre in 3D con costruttore.js (o con la forma delle regole dell'universo, se openchemlib non sa).
import { sistema } from '../camera/reazioni.js';
import { formula } from '../camera/molecole_grafo.js';

export const ESEMPIO = { T: 298.15, pH: 7, molecole: { 'C=O': 1e-3, 'C#N': 1e-3, N: 1e-3, 'O=C=O': 1e-3 } };

// → { dove, chiavi: [{ chiave, formula, abbondanza }], reazioni, esempio: bool }
export function specieQui({ profondita = 2, massimo = 80 } = {}) {
  const qui = typeof window !== 'undefined' ? window.__chimicaQui : null;
  let chiavi, medie = null, dove, reazioni, esempio = false;
  if (qui?.chiavi?.length) ({ chiavi, medie, dove, reazioni } = qui);
  else { const S = sistema(ESEMPIO, { profondita, atomiMassimi: 6 }); chiavi = S.chiavi.slice(0, S.nRete); reazioni = S.reazioni.length; esempio = true;
    dove = `nessun punto guardato: la rete di un'acqua prebiotica d'esempio (HCHO, HCN, NH₃, CO₂ a 1 mM, 25 °C, pH 7; ${profondita} generazioni)`; }
  const lista = chiavi.map((k, i) => ({ chiave: k, formula: (() => { try { return formula(k); } catch { return k; } })(), abbondanza: medie ? medie[i] : null }));
  if (medie) lista.sort((a, b) => b.abbondanza - a.abbondanza);
  return { dove, specie: lista.slice(0, massimo), tutte: lista.length, reazioni, esempio };
}

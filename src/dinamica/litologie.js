// litologie.js — dossier 18: il catalogo delle rocce. Le proprietà meccaniche vengono dalla roccia, non dallo scenario:
//  · ERODIBILITÀ dei fiumi: l'abrasione del letto va come σ_T⁻² (resistenza a trazione; Sklar e Dietrich 2001, Geology 29,
//    esperimenti su 2 ordini di grandezza [a memoria]). Moltiplicatore di K = (σ_rif/σ_T)², σ_rif = 10 MPa.
//  · PENDENZA CRITICA Sc dei versanti: dalla resistenza dell'ammasso (Selby 1980, classi RMS: ammassi molto forti 60–90°,
//    forti 50–60°, moderati 40–50°, deboli 30–40°, molto deboli < 30° [a memoria]).
//  · MODO di degradarsi: 'blocchi' (banchi × giunti, blocchi.js), 'omogeneo' (continuo, granuli e argilla).
//  · σ_T: valori tipici di laboratorio (Goodman 1989, tabelle [a memoria]); colori: riflettanza 650/550/450 nm, ordini di
//    grandezza delle librerie spettrali USGS, per i colori delle formazioni [a memoria, DEBOLI: solo resa].
const tg = (g) => Math.tan((g * Math.PI) / 180);
export const LITOLOGIE = {
  calcareMassiccio: { sT: 8, Sc: tg(75), tipo: 'blocchi', banco: 5, colore: [0.42, 0.39, 0.34] },
  calcareSottile: { sT: 6, Sc: tg(60), tipo: 'blocchi', banco: 1.5, colore: [0.37, 0.35, 0.31] },
  dolomia: { sT: 9, Sc: tg(78), tipo: 'blocchi', banco: 10, colore: [0.48, 0.45, 0.40] },
  arenariaEolica: { sT: 5, Sc: tg(72), tipo: 'blocchi', banco: 8, colore: [0.56, 0.47, 0.35] },
  arenariaRossa: { sT: 4, Sc: tg(65), tipo: 'blocchi', banco: 3, colore: [0.44, 0.25, 0.16] },
  siltiteRossa: { sT: 2, Sc: tg(36), tipo: 'omogeneo', banco: 0, colore: [0.40, 0.21, 0.14] },
  argillite: { sT: 1.5, Sc: tg(32), tipo: 'omogeneo', banco: 0, colore: [0.27, 0.28, 0.23] },
  marna: { sT: 1.5, Sc: tg(30), tipo: 'omogeneo', banco: 0, colore: [0.36, 0.34, 0.29] },
  argilla: { sT: 0.3, Sc: tg(25), tipo: 'omogeneo', banco: 0, colore: [0.33, 0.30, 0.24] },
  flysch: { sT: 2.5, Sc: tg(38), tipo: 'omogeneo', banco: 0, colore: [0.31, 0.29, 0.25] },
  granito: { sT: 10, Sc: tg(70), tipo: 'blocchi', banco: 4, colore: [0.35, 0.32, 0.30] },
  gneiss: { sT: 9, Sc: tg(65), tipo: 'blocchi', banco: 2, colore: [0.27, 0.25, 0.23] },
  scisto: { sT: 7, Sc: tg(55), tipo: 'blocchi', banco: 1, colore: [0.15, 0.13, 0.12] },
  basalto: { sT: 12, Sc: tg(80), tipo: 'blocchi', banco: 2, colore: [0.10, 0.10, 0.10] },
};
const SIGMA_RIF = 10;
// pila = [[litologia, spessore m], ...] dal basso verso l'alto → strati per paesaggio.js/blocchi.js (K, Sc, tipo, banco, colori)
export function strati(pila, extra = {}) {
  const L = pila.map(([n]) => { const l = LITOLOGIE[n]; if (!l) throw new Error('litologia ignota: ' + n); return l; });
  return {
    nomi: pila.map(([n]) => n), spessori: pila.map(([, s]) => s), K: L.map((l) => (SIGMA_RIF / l.sT) ** 2), Sc: L.map((l) => l.Sc),
    tipo: L.map((l) => l.tipo), banco: L.map((l) => l.banco), colori: L.map((l) => l.colore), direzione: 0.35, immersione: 0, ...extra,
  };
}

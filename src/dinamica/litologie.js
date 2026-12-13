// litologie.js — dossier 18: il catalogo delle rocce. Le proprietà meccaniche vengono dalla roccia, non dallo scenario:
//  · ERODIBILITÀ dei fiumi: l'abrasione del letto va come σ_T⁻² (resistenza a trazione; Sklar e Dietrich 2001, Geology 29,
//    esperimenti su 2 ordini di grandezza [a memoria]). Moltiplicatore di K = (σ_rif/σ_T)², σ_rif = 10 MPa.
//  · PENDENZA CRITICA Sc dei versanti: dalla resistenza dell'ammasso (Selby 1980, classi RMS: ammassi molto forti 60–90°,
//    forti 50–60°, moderati 40–50°, deboli 30–40°, molto deboli < 30° [a memoria]).
//    Rocce tenere (siltite, argillite, marna, argilla, flysch): angolo di attrito «completamente rammollito» delle argille
//    e argilliti alterate, 20–30° (Stark e Eid 1994; Skempton 1985 [a memoria, DEBOLI]); prima 30–38° (dossier 20 §1).
//  · MODO di degradarsi: 'blocchi' (banchi × giunti, blocchi.js), 'omogeneo' (continuo, granuli e argilla).
//  · SUOLO (suoli.js): P0 = produzione massima di suolo dalla roccia (m/anno di roccia, Heimsath e altri 1997: 5·10⁻⁵–10⁻⁴
//    su granito e grovacca [a memoria]; le altre rocce in proporzione, DEBOLI), fres = frazione che resta come suolo (residuo
//    insolubile: calcari 1–10 % [a memoria]), famiglia della roccia madre per il tipo di suolo;
//  · σ_T: valori tipici di laboratorio (Goodman 1989, tabelle [a memoria]); colori: riflettanza 650/550/450 nm, ordini di
//    grandezza delle librerie spettrali USGS.
//  · COLORE dai minerali (dossier 19): modi (frazioni di massa), grana (µm) e velo di pigmento → minerali.js (riflettanze
//    USGS misurate, miscela di Hapke). I modi e le grane qui sono [a memoria, DEBOLI]: verranno dalla storia del luogo.
import { coloreRoccia } from './minerali.js';
const tg = (g) => Math.tan((g * Math.PI) / 180);
export const LITOLOGIE = {
  calcareMassiccio: { sT: 8, Sc: tg(75), tipo: 'blocchi', banco: 5, modi: { calcite: 0.975, illite: 0.02, carbonio: 0.005 }, grana: 5, P0: 3e-05, fres: 0.05, famiglia: 'carbonato' },
  calcareSottile: { sT: 6, Sc: tg(60), tipo: 'blocchi', banco: 1.5, modi: { calcite: 0.9, illite: 0.08, quarzo: 0.01, carbonio: 0.01 }, grana: 5, P0: 3e-05, fres: 0.08, famiglia: 'carbonato' },
  dolomia: { sT: 9, Sc: tg(78), tipo: 'blocchi', banco: 10, modi: { dolomite: 0.97, calcite: 0.03 }, grana: 100, P0: 2e-05, fres: 0.03, famiglia: 'carbonato' },
  arenariaEolica: { sT: 5, Sc: tg(72), tipo: 'blocchi', banco: 8, modi: { quarzo: 0.95, microclino: 0.03, caolinite: 0.01 }, grana: 200, velo: { goethite: 0.001, ematite: 0.001 }, P0: 5e-05, fres: 0.9, famiglia: 'sabbia' },
  arenariaRossa: { sT: 4, Sc: tg(65), tipo: 'blocchi', banco: 3, modi: { quarzo: 0.7, microclino: 0.1, illite: 0.15, calcite: 0.02 }, grana: 200, velo: { ematite: 0.03 }, P0: 6e-05, fres: 0.85, famiglia: 'sabbia' },
  siltiteRossa: { sT: 2, Sc: tg(28), tipo: 'omogeneo', banco: 0, modi: { quarzo: 0.4, illite: 0.45, muscovite: 0.06, calcite: 0.05 }, grana: 30, velo: { ematite: 0.04 }, P0: 0.0001, fres: 0.8, famiglia: 'argilla' },
  argillite: { sT: 1.5, Sc: tg(24), tipo: 'omogeneo', banco: 0, modi: { illite: 0.5, quarzo: 0.25, clorite: 0.1, caolinite: 0.1, carbonio: 0.02, pirite: 0.01 }, grana: 10, P0: 0.00012, fres: 0.8, famiglia: 'argilla' },
  marna: { sT: 1.5, Sc: tg(26), tipo: 'omogeneo', banco: 0, modi: { calcite: 0.5, illite: 0.35, quarzo: 0.1, carbonio: 0.005 }, grana: 5, P0: 0.00015, fres: 0.5, famiglia: 'argilla' },
  argilla: { sT: 0.3, Sc: tg(20), tipo: 'omogeneo', banco: 0, modi: { illite: 0.35, montmorillonite: 0.2, caolinite: 0.1, calcite: 0.15, quarzo: 0.18, carbonio: 0.005 }, grana: 10, P0: 0.0002, fres: 0.85, famiglia: 'argilla' },
  flysch: { sT: 2.5, Sc: tg(30), tipo: 'omogeneo', banco: 0, modi: { quarzo: 0.35, illite: 0.3, calcite: 0.2, albite: 0.1, clorite: 0.05, carbonio: 0.005 }, grana: 50, P0: 0.0001, fres: 0.75, famiglia: 'misto' },
  granito: { sT: 10, Sc: tg(70), tipo: 'blocchi', banco: 4, modi: { quarzo: 0.3, microclino: 0.35, albite: 0.25, biotite: 0.06, muscovite: 0.03, magnetite: 0.01 }, grana: 2000, P0: 6e-05, fres: 0.7, famiglia: 'cristallino' },
  gneiss: { sT: 9, Sc: tg(65), tipo: 'blocchi', banco: 2, modi: { quarzo: 0.3, microclino: 0.2, albite: 0.25, biotite: 0.15, orneblenda: 0.08, magnetite: 0.02 }, grana: 1000, P0: 5e-05, fres: 0.7, famiglia: 'cristallino' },
  scisto: { sT: 7, Sc: tg(55), tipo: 'blocchi', banco: 1, modi: { muscovite: 0.35, quarzo: 0.3, biotite: 0.15, clorite: 0.1, almandino: 0.07, albite: 0.03 }, grana: 500, P0: 6e-05, fres: 0.75, famiglia: 'cristallino' },
  basalto: { sT: 12, Sc: tg(80), tipo: 'blocchi', banco: 2, modi: { labradorite: 0.5, augite: 0.33, olivina: 0.07, magnetite: 0.05, ilmenite: 0.02 }, grana: 200, P0: 8e-05, fres: 0.5, famiglia: 'vulcanico' },
};
for (const l of Object.values(LITOLOGIE)) l.colore = coloreRoccia(l.modi, l.grana, l.velo);
const SIGMA_RIF = 10;
// pila = [[litologia, spessore m], ...] dal basso verso l'alto → strati per paesaggio.js/blocchi.js (K, Sc, tipo, banco, colori)
export function strati(pila, extra = {}) {
  const L = pila.map(([n]) => { const l = LITOLOGIE[n]; if (!l) throw new Error('litologia ignota: ' + n); return l; });
  return {
    nomi: pila.map(([n]) => n), spessori: pila.map(([, s]) => s), K: L.map((l) => (SIGMA_RIF / l.sT) ** 2), Sc: L.map((l) => l.Sc),
    tipo: L.map((l) => l.tipo), banco: L.map((l) => l.banco), colori: L.map((l) => l.colore), P0: L.map((l) => l.P0), fres: L.map((l) => l.fres), famiglia: L.map((l) => l.famiglia), direzione: 0.35, immersione: 0, ...extra,
  };
}

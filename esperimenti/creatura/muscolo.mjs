// La potenza che ogni creatura chiede ai suoi muscoli, letta con le leggi del muscolo a scala cellulare (dossier 22):
// capillari (Krogh) e mitocondri (simmorfosi) che servirebbero. Uso: node muscolo.mjs <json> <lavoro pagato W>
import fs from 'node:fs';
import { domandaMuscolo, progettoMuscolo } from '../../src/vita/istologia.js';
const [f, W] = process.argv.slice(2), b = JSON.parse(fs.readFileSync(f, 'utf8'));
let V = 0, Vm = 0; b.d.forEach((v, q) => { V += v / 100; Vm += v / 100 * b.P[2][q] / 100; });
const u = 2 * b.h ** 3, kg = Vm * u * 1060, P = W / kg; // mezzo corpo × 2
for (const pot of [P]) { const d = domandaMuscolo({ M: V * u * 1060, termia: 'ectotermo', potenza: pot }), p = progettoMuscolo({ domanda: d }); console.log(f, JSON.stringify({ massa_mg: V * u * 1060e6, muscolo_mg: kg * 1e6, W_per_kg: pot, domanda: d, ...p })); }

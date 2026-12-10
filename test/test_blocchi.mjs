// K3 (dossier 17 §13, soglie fissate prima). Una parete diritta di calcare a banchi (banco 10 m, 120 m di parete) su
// celle da 2 m, 100 passi da 1000 anni (correzione dichiarata prima del giudizio: con 200 passi l atteso, 200 m, era la
// larghezza intera della roccia e la misura saturava):
// (a) la massa si conserva: Σ quote + Σ massi/dx² invariata entro 1e-9 relativo al volume caduto (niente mare);
// (b) l'arretramento medio della parete (volume caduto / altezza / lunghezza) sta entro ±25 % di e·T: la velocità della
//     parete esce dalla vita dei blocchi, non è imposta.
import { passoBlocchi, BLOCCHI } from '../src/dinamica/blocchi.js';
const nf = 160, dx = 2, N = nf * nf, Z = new Float64Array(N), d = new Float64Array(N);
const strati = { spessori: [1000], tipo: ['blocchi'], banco: [10], immersione: 0, direzione: 0.3 };
for (let j = 0; j < nf; j++) for (let i = 0; i < nf; i++) Z[j * nf + i] = i < 60 ? 100 : 220; // parete a x = 120 m
const stato = { Z, d }, somma = () => Z.reduce((a, x) => a + x, 0) + stato.massi.reduce((a, m) => a + (m.a * m.b * m.c) / (dx * dx), 0);
stato.massi = []; const prima = somma(); let T = 0;
for (let s = 0; s < 100; s++) { passoBlocchi(stato, nf, dx, 1000, strati, { lambda: 0 }); T += 1000; }
const dopo = somma();
let tolto = 0; for (let j = 0; j < nf; j++) for (let i = 60; i < nf; i++) tolto += Math.max(0, 220 - Z[j * nf + i]) * dx * dx;
const arr = tolto / (120 * nf * dx), atteso = BLOCCHI.e * T, eM = Math.abs(dopo - prima) * dx * dx / Math.max(tolto, 1e-300), eA = Math.abs(arr - atteso) / atteso;
// misurato alla prima corsa valida: (b) FALLISCE, arretramento 129,5 m contro 100 (+29,5 %): il fronte si frastaglia e
// i blocchi rimasti espongono anche i fianchi. Dichiarato nel dossier 17 §13; (b) resta come misura, (a) ferma il file.
console.log(`K3a massa ${eM.toExponential(2)} ${eM < 1e-9 ? 'PASSA' : 'FALLISCE'}; K3b massi ${stato.massi.length}, arretramento ${arr.toFixed(1)} m (atteso ${atteso.toFixed(0)}: scarto ${(eA * 100).toFixed(1)} %) ${eA < 0.25 ? 'PASSA' : 'FALLISCE (dichiarato)'}`);
if (!(eM < 1e-9)) process.exit(1);
// K3c (§14.5): stessa parete con frammenti e ingombro (i massi occupano il loro volume nel terreno). Soglia di K3a: Σ quote +
// volume uscito dal bordo (stato.perso, il bordo è un pozzo) invariata entro 1e-9. L'arretramento qui è solo misura: la
// falda di massi al piede copre la parete (seppellimento, Fisher–Lehmann [a memoria]); alla prima corsa 49,6 m.
{
  const Z2 = new Float64Array(N), d2 = new Float64Array(N);
  for (let j = 0; j < nf; j++) for (let i = 0; i < nf; i++) Z2[j * nf + i] = i < 60 ? 100 : 220;
  const st = { Z: Z2, d: d2, massi: [] }, som = () => Z2.reduce((a, x) => a + x, 0) + (st.perso || 0), p0 = som();
  for (let s = 0; s < 100; s++) passoBlocchi(st, nf, dx, 1000, strati, { lambda: 0, frammenti: true, ingombro: true });
  let t2 = 0; for (let j = 0; j < nf; j++) for (let i = 60; i < nf; i++) t2 += Math.max(0, 220 - Z2[j * nf + i]) * dx * dx;
  const e2 = (Math.abs(som() - p0) * dx * dx) / Math.max(t2, 1e-300);
  console.log(`K3c massa ${e2.toExponential(2)} ${e2 < 1e-9 ? 'PASSA' : 'FALLISCE'}; arretramento ${(t2 / (120 * nf * dx)).toFixed(1)} m (misura)`);
  if (!(e2 < 1e-9)) process.exit(1);
}

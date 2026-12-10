// test_minerali.mjs — dossier 19 §2. M1: la lastra equivalente di Hapke prevede la riflettanza dei grani grossi da quella
// dei fini, sulle serie granulometriche della USGS v7 (R a 650/550/450 nm, media ±25 nm) [letto]. Soglia fissata prima
// della corsa: |errore relativo| < 25 % su R550 in ogni serie. Diametri al centro dell'intervallo dichiarato nel nome del
// campione. Indici di rifrazione [a memoria]: clorite 1,58, antigorite 1,56, iperstene 1,70.
import { wGrana, aW, aR, coloreRoccia, Q_GRANA } from '../src/dinamica/minerali.js';
const SERIE = [
  ['clorite SMR-13 .d (30–45 µm) → .a (104–150 µm)', 1.58, [0.3235, 0.3509, 0.2605], 37.5, [0.1864, 0.2222, 0.1861], 127],
  ['antigorite NMNH96917 .e (32 µm) → .b (165 µm)', 1.56, [0.3650, 0.4213, 0.3657], 32, [0.2021, 0.2522, 0.2171], 165],
  ['iperstene PYX02 .d (23 µm) → .c (180 µm)', 1.70, [0.5497, 0.5220, 0.4495], 23, [0.2904, 0.2602, 0.2070], 180],
];
let ok = true;
for (const [nome, n, Rf, df, Rg, dg] of SERIE) {
  const p = Rf.map((R) => aR(wGrana(aW(R), n, df, dg))), e = (p[1] - Rg[1]) / Rg[1];
  console.log(`M1 (lastra pura, FALLISCE dichiarato) ${nome}: previsto ${p.map((v) => v.toFixed(3)).join('/')} misurato ${Rg.join('/')}; errore R550 ${(100 * e).toFixed(1)} % ${Math.abs(e) < 0.25 ? 'PASSA' : 'FALLISCE'}`);
  ok &&= Math.abs(e) < 0.25;
}
// M1b: esponente tarato sulla clorite (prima serie), verifica sulle altre due, stessa soglia
let okb = true;
for (const [nome, n, Rf, df, Rg, dg] of SERIE.slice(1)) {
  const p = Rf.map((R) => aR(wGrana(aW(R), n, df, dg, Q_GRANA))), e = (p[1] - Rg[1]) / Rg[1];
  console.log(`M1b ${nome}: previsto ${p.map((v) => v.toFixed(3)).join('/')}; errore R550 ${(100 * e).toFixed(1)} % ${Math.abs(e) < 0.25 ? 'PASSA' : 'FALLISCE'}`);
  okb &&= Math.abs(e) < 0.25;
}
// M2: senza correzione (stessa grana) il colore della roccia è quello della miscela delle polveri; monominerale = minerale
const c = coloreRoccia({ calcite: 1 }, 100), e2 = Math.max(...c.map((v, b) => Math.abs(v - [0.904, 0.883, 0.850][b])));
console.log(`M2 calcite pura alla grana della polvere (100 µm): scarto ${e2.toExponential(2)} ${e2 < 1e-9 ? 'PASSA' : 'FALLISCE'}`);
process.exitCode = okb && e2 < 1e-9 ? 0 : 1;

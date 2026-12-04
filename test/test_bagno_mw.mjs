// test_bagno_mw.mjs — la dinamica vera dell'acqua nelle celle del mezzo pieno (dinamica/bagno_mw.js), nel mare della prova
// del bagno (prove/bagno_molecolare/contesti.mjs). Si lancia con node strumenti/nodo.cjs test/test_bagno_mw.mjs (~1 min).
//  1. la stessa cella, in un mezzo preparato da capo, dà gli stessi spostamenti bit per bit (rilassamento e 50 passi);
//  2. dopo il rilassamento la dinamica è reversibile: 50 passi avanti e 50 indietro ridanno lo stato bit per bit;
//  3. la temperatura media su 400 passi sta entro 3 deviazioni canoniche, T·√(2/(3N)), dalla T del luogo;
//  4. due molecole d'acqua mobili non si avvicinano più del minimo della funzione di distribuzione radiale di mW (2,3 Å
//     circa: si prende il punto dove φ₂ vale +kT·10, cioè una probabilità di Boltzmann di e⁻¹⁰, dalla legge stessa).
import { contesti } from '../prove/bagno_molecolare/contesti.mjs';
import { preparaMezzo, cella } from '../src/molecole_pdb/bagno_pieno.js';
import { preparaCellaMW, passoCellaMW, temperaturaCella, rilassata } from '../src/dinamica/bagno_mw.js';
import { avanti, indietro, posizioni } from '../src/dinamica/mw_reversibile.js';
import { phi2 } from '../strumenti/acqua_mw.mjs';

let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NO '} ${m}`); if (!c) ko++; };
const l = contesti().find((x) => x.nome === 'mare'), prepara = async () => { const M = await preparaMezzo(l); return { M, D: preparaCellaMW(M, cella(M, 1, 1, 1), (a, b, d) => cella(M, a, b, d)) }; };
const { M, D } = await prepara(), { D: D2 } = await prepara();
let ugu = true; while (!rilassata(D)) { const a = passoCellaMW(D), b = passoCellaMW(D2); for (const [q, v] of a) ugu &&= v.every((x, e) => x === b.get(q)[e]); }
console.log(`  mare: ${D.mobili.length} molecole mobili, ${D.S.N - D.S.nMob} di contorno, rilassate in ${D.passiRilassamento} passi`);
for (let n = 0; n < 50; n++) { const a = passoCellaMW(D), b = passoCellaMW(D2); for (const [q, v] of a) ugu &&= v.every((x, e) => x === b.get(q)[e]); }
ok(ugu, 'stessa cella, stessi spostamenti bit per bit (rilassamento e 50 passi)');
{ const X0 = Float64Array.from(D.S.X), V0 = Float64Array.from(D.S.V); for (let n = 0; n < 50; n++) avanti(D.S); for (let n = 0; n < 50; n++) indietro(D.S);
  ok(D.S.X.every((x, k) => x === X0[k]) && D.S.V.every((v, k) => v === V0[k]), '50 passi avanti e 50 indietro: stato identico bit per bit'); }
let sT = 0, dmin = Infinity; const kT = 0.0019872041 * M.T; let rmin = 1.5; while (phi2(rmin) > 10 * kT) rmin += 0.001;
for (let n = 0; n < 400; n++) { passoCellaMW(D); sT += temperaturaCella(D);
  if (n % 20 === 19) { const P = posizioni(D.S); for (let a = 0; a < D.S.nMob; a++) for (let b = a + 1; b < D.S.nMob; b++) dmin = Math.min(dmin, Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2])); } }
const Tm = sT / 400, s3 = 3 * M.T * Math.sqrt(2 / (3 * D.S.nMob));
ok(Math.abs(Tm - M.T) < s3, `temperatura media ${Tm.toFixed(1)} K (luogo ${M.T.toFixed(1)} K, 3σ = ${s3.toFixed(1)} K)`);
ok(dmin > rmin, `distanza minima fra molecole mobili ${dmin.toFixed(2)} Å > ${rmin.toFixed(2)} Å (φ₂ = 10 kT)`);
if (ko) { console.log(`${ko} prove non passano`); process.exit(1); } else console.log('tutte le prove passano');

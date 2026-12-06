// alchimia.mjs — confronti L0/L1 del dossier 10 (AlChemy). Uso: node strumenti/nodo.cjs strumenti/alchimia.mjs L0|L1 SEME
// [URTI=100000]. Una riga JSON: diversità nel tempo, statistiche degli urti, chiusura (Al2) se diversità ≤ 200, i 5 più copiosi.
import { creaReattore } from '../src/dinamica/alchimia.js';
const [livello = 'L1', seme = '1', urti = '100000'] = process.argv.slice(2);
const R = creaReattore({ maxPassi: 500, probCopia: livello === 'L0' ? 1 : 0 }, Number(seme)), t0 = performance.now();
const diversita = [[0, R.diversita()]];
const passo = Math.max(5000, Number(urti) / 20);
for (let k = 0; k < Number(urti); k += passo) { R.urti(passo); diversita.push([k + passo, R.diversita()]); }
const st = R.stato(), fin = R.diversita();
const chiusura = fin <= 200 ? R.chiuso() : 'non valutata', nucleo = fin <= 200 ? R.nucleo() : 'non valutato';
const primi = st.slice().sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 5);
console.log(JSON.stringify({ livello, seme: Number(seme), urti: Number(urti), diversita, stat: R.stat, chiusura, nucleo, primi, sec: +((performance.now() - t0) / 1000).toFixed(1) }));

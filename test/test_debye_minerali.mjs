// test_debye_minerali.mjs — la temperatura di Debye dall'elasticità (dinamica/debye_minerali.js, Anderson 1963) contro quella
// pubblicata del periclasio, MgO: θ_D = 946 K (Anderson 1963, dall'elasticità) [a memoria], entro l'1 %; e θ_E = θ_D/√3.
import { thetaDebye, thetaEinstein } from '../src/dinamica/debye_minerali.js';
import { CELLE } from '../src/molecole_pdb/minerali_celle.js';
import { matriceCella, cellaPiena } from '../src/molecole_pdb/bagno.js';
let ok = true; const prova = (n, c, i = '') => { console.log(`${c ? 'ok ' : 'NO '} ${n} ${i}`); if (!c) ok = false; };
const t = CELLE.periclasio, n = cellaPiena(t).atomi.length / matriceCella(t.cella).V, th = thetaDebye('periclasio', n);
prova('θ_D del periclasio', Math.abs(th / 946 - 1) < 0.01, `${th.toFixed(1)} K contro 946 K`);
prova('θ_E = θ_D/√3', Math.abs(thetaEinstein(th) * Math.sqrt(3) - th) < 1e-9);
prova('senza moduli: null', thetaDebye('quarzo', n) === null);
console.log(ok ? 'tutte le prove passano' : 'QUALCHE PROVA NON PASSA'); if (!ok) process.exit(1);

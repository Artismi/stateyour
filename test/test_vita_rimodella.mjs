// test_vita_rimodella.mjs — l'osso nei corpi fisici (rimodella.js). Soglie fissate nel dossier 15 (passo 4) prima della misura.
// node strumenti/nodo.cjs test/test_vita_rimodella.mjs
import { corpo, ambiente, LEGGI } from '../src/vita/corpi.js';
import { giro, rigiditaLegame } from '../src/vita/rimodella.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

function colonna(rho, z0) {
  const s = 1e-3, x = [], idx = (a, b, c) => (c * 2 + b) * 2 + a;
  for (let c = 0; c < 10; c++) for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) x.push([a * 2 * s, b * 2 * s, z0 + c * 2 * s]);
  const legami = [];
  for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) { const d = Math.hypot(...x[i].map((u, q) => u - x[j][q])); if (d < 2 * s * Math.sqrt(3) + 1e-9) legami.push({ i, j, E: rigiditaLegame(0, 0) }); }
  const B = corpo({ x, s: x.map(() => s), rho: x.map(() => rho), legami }); B.b = new Float64Array(B.n); B.strato = x.map((_, i) => Math.floor(i / 4));
  return B;
}
const media = (B, f) => { let s = 0, n = 0; for (let i = 0; i < B.n; i++) if (f(i)) { s += B.b[i]; n++; } return s / n; };

const terra = colonna(1050, 1e-3), At = ambiente({ fluido: 'aria', suolo: true });
for (let g = 0; g < 30; g++) giro(At, terra);
const basso = media(terra, (i) => terra.strato[i] === 0), alto = media(terra, (i) => terra.strato[i] === 9), tutto = media(terra, () => true);
const profilo = Array.from({ length: 10 }, (_, c) => media(terra, (i) => terra.strato[i] === c).toFixed(2)).join(' ');
prova('R1 terra: più osso alla base che in cima (> 0,1)', basso - alto > 0.1, `base ${basso.toFixed(3)}, cima ${alto.toFixed(3)}; strati dal basso: ${profilo}`);
prova('R2 terra: osso presente (b medio > 0,05)', tutto > 0.05, tutto.toFixed(3));
const acqua = colonna(997.05, 0.05), Aa = ambiente({ fluido: 'acqua', suolo: false });
for (let g = 0; g < 30; g++) giro(Aa, acqua);
const ba = media(acqua, () => true);
prova('R3 acqua neutra: niente osso (b medio < 0,01)', ba < 0.01, ba.toFixed(4));

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);

// test_vita_rimodella.mjs — l'osso nei corpi fisici (rimodella.js). Soglie fissate nel dossier 15 (passo 4) prima della misura.
// node strumenti/nodo.cjs test/test_vita_rimodella.mjs
import { corpo, ambiente, LEGGI } from '../src/vita/corpi.js';
import { giro, rigiditaLegame } from '../src/vita/rimodella.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };

function colonna(rho, z0, N = 10) {
  const s = 1e-3, x = [], idx = (a, b, c) => (c * 2 + b) * 2 + a;
  for (let c = 0; c < N; c++) for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) x.push([a * 2 * s, b * 2 * s, z0 + c * 2 * s]);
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

// 4b. la taglia
{
  const basi = [10, 20, 40].map((N) => { const B = colonna(1050, 1e-3, N); for (let g = 0; g < 30; g++) giro(At, B); return media(B, (i) => B.strato[i] === 0); });
  prova('R4 osso di base crescente con la taglia', basi[0] < basi[1] && basi[1] < basi[2], basi.map((x) => x.toFixed(3)).join(' < '));
  prova('R5 base a 8 cm ≥ 2× base a 2 cm', basi[2] >= 2 * basi[0], `${(basi[2] / basi[0]).toFixed(2)}×`);
}

// 4c. crescita e mineralizzazione insieme
function cresci(Nfin) {
  const s = 1e-3; let B = colonna(1050, 1e-3, 4);
  const ricostruisci = (B, nuovo) => {
    const x = Array.from({ length: B.n }, (_, i) => [B.x[3 * i], B.x[3 * i + 1], B.x[3 * i + 2]]), b = Array.from(B.b);
    if (nuovo) { const top = x.slice(-4); for (const p of top) { x.push([p[0], p[1], p[2] + 2 * s]); b.push(0); } }
    const legami = []; for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) { const d = Math.hypot(...x[i].map((u, q) => u - x[j][q])); if (d < 2 * s * Math.sqrt(3) * 1.05) legami.push({ i, j, E: rigiditaLegame(b[i], b[j]) }); }
    const C = corpo({ x, s: x.map(() => s), rho: x.map(() => 1050), legami }); C.b = Float64Array.from(b); C.strato = x.map((_, i) => Math.floor(i / 4)); return C;
  };
  for (let N = 4; N < Nfin; N++) { for (let g = 0; g < 3; g++) giro(At, B); B = ricostruisci(B, true); }
  for (let g = 0; g < 15; g++) giro(At, B);
  let zmax = 0; for (let i = 0; i < B.n; i++) zmax = Math.max(zmax, B.x[3 * i + 2]);
  return { base: media(B, (i) => B.strato[i] === 0), altezza: zmax, B };
}
{
  const r = [10, 20, 40].map(cresci), basi = r.map((x) => x.base);
  prova('R4 (crescita) osso di base crescente con la taglia', basi[0] < basi[1] && basi[1] < basi[2], basi.map((x) => x.toFixed(3)).join(' < ') + `; altezze ${r.map((x) => (x.altezza * 100).toFixed(1)).join(', ')} cm`);
  prova('R5 (crescita) base a 8 cm ≥ 2× base a 2 cm', basi[2] >= 2 * basi[0], `${(basi[2] / basi[0]).toFixed(2)}×`);
  const B = r[2].B; console.log('     N = 40, b per strato dal basso: ' + Array.from({ length: 40 }, (_, c) => media(B, (i) => B.strato[i] === c).toFixed(2)).join(' '));
}

console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);

// test_vita_rimodella_corpi.mjs — osso genetico + meccanostato nei corpi evoluti (P15 passo 5). Soglie nel dossier 15, fissate prima.
// node strumenti/nodo.cjs test/test_vita_rimodella_corpi.mjs
import { prestazione, NGEN2 } from '../src/vita/evoluzione.js';
import { giro } from '../src/vita/rimodella.js';
import { serie } from '../src/camera/eredita.js';

let falliti = 0;
const prova = (nome, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'NO  '} ${nome}${info ? ' — ' + info : ''}`); if (!ok) falliti++; };
const u = serie('cosmo 1/prova rimodella/genomi', 'genomi'); let k = 0, meglio = 0, coppie = 0, bA = 0, bB = 0, dEmax = -Infinity;
const media = (a) => a.reduce((s, x) => s + x, 0) / a.length;
for (let i = 0; i < 20; i++) {
  const gen = Float64Array.from({ length: NGEN2 }, () => Math.sqrt(-2 * Math.log(1 - u(2 * k))) * Math.cos(2 * Math.PI * u(2 * k++ + 1)));
  const o = { indirizzo: `cosmo 1/prova rimodella/corpo ${i}`, fluido: 'aria', lato: 0.05, alto: 0.03, s: 1e-3, nmax: 64 };
  const pA = prestazione(o, gen, { finestra: 5 });
  const pB = prestazione({ ...o, dopoSviluppo: (W, C) => { for (let g = 0; g < 10; g++) giro(W.A, C); for (let q = 0; q < 3 * C.n; q++) C.v[q] = 0; } }, gen, { finestra: 5 });
  if (!pA || !pB) { console.log(`     ${i}: non vitale (A ${!!pA}, B ${!!pB})`); continue; }
  coppie++; if (pB.quota >= pA.quota) meglio++; bA += media(pA.b) ; bB += media(pB.b); dEmax = Math.max(dEmax, pB.E1 - pB.E0);
  console.log(`     ${i}: n ${pA.n}, quota ${(pA.quota * 1e3).toFixed(2)} → ${(pB.quota * 1e3).toFixed(2)} mm, b ${media(pA.b).toFixed(3)} → ${media(pB.b).toFixed(3)}, v ${(pA.v * 1e3).toFixed(2)} → ${(pB.v * 1e3).toFixed(2)} mm/s`);
}
console.log(`     M1: E1 − E0 massimo in B ${dEmax.toExponential(2)} J (si riporta)`);
prova('M2 la quota col meccanostato non scende (≥ 60% dei corpi)', coppie > 0 && meglio / coppie >= 0.6, `${meglio}/${coppie}`);
console.log(`     M3: b medio ${(bA / coppie).toFixed(3)} → ${(bB / coppie).toFixed(3)}`);
console.log(falliti ? `\n${falliti} prove fallite` : '\ntutte le prove passano');
process.exit(falliti ? 1 : 0);

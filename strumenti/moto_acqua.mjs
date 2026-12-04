// moto_acqua.mjs — genera src/dinamica/moto_acqua.js: la gabbia e l'attrito di una molecola d'acqua liquida, MISURATI dalla
// dinamica vera di mW (dinamica/mw_reversibile.js) nella scatola d'equilibrio (camera/acqua_mw.js, 298,15 K), invece dei
// numeri a mano del moto del bagno (σ = 0,3 Å, attrito 1/100 fs).
//   · LA FREQUENZA DI EINSTEIN del liquido: per un sistema all'equilibrio ⟨|∇U|²⟩ = kT⟨∇²U⟩, quindi la curvatura media della
//     gabbia è Ω₀² = ⟨F²⟩/(3·m·kT) (Hansen e McDonald, Theory of Simple Liquids, la frequenza di Einstein);
//   · IL COEFFICIENTE DI DIFFUSIONE D dalla pendenza dello spostamento quadratico medio, ⟨Δr²⟩ = 6Dt, fra 2 e 10 ps
//     (Molinero e Moore 2009 danno per mW 6,5·10⁻⁵ cm²/s a 298 K: il confronto è stampato);
//   · L'ATTRITO dalla relazione di Einstein, γ = kT/(m·D).
// Lanciare a mano: node strumenti/nodo.cjs strumenti/moto_acqua.mjs (~1 min).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, forze, scatolaMW, DT, MASSA } from '../src/dinamica/mw_reversibile.js';
import { generatoreMC } from './acqua_mw.mjs';

const KCAL = 0.0019872041, CONV = 4.184e-4, T = TEMPLATE_MW.T, { pos, L } = scatolaMW(TEMPLATE_MW);
const S = creaStato(pos, L, T, generatoreMC('moto acqua/velocità')), N = S.N;
for (let i = 0; i < 200; i++) avanti(S); // (le velocità di Maxwell–Boltzmann si mescolano con le posizioni)
const sposta = new Float64Array(3 * N); let F2 = 0, nF = 0; const msd = [];
for (let n = 1; n <= 1000; n++) {
  avanti(S); for (let k = 0; k < 3 * N; k++) sposta[k] += S.V[k] * S.u;          // lo spostamento vero, senza il giro periodico
  if (n % 10 === 0) { forze(S); for (let k = 0; k < 3 * N; k++) F2 += S.F[k] ** 2; nF += N;
    let m = 0; for (let k = 0; k < 3 * N; k++) m += sposta[k] ** 2; msd.push([n * DT, m / N]); }
}
const Omega0 = Math.sqrt(((F2 / nF) * CONV) / (3 * MASSA * KCAL * T));                 // 1/fs
const fit = msd.filter(([t]) => t >= 2000 && t <= 10000), mt = fit.reduce((a, [t]) => a + t, 0) / fit.length, mm = fit.reduce((a, [, m]) => a + m, 0) / fit.length;
const pend = fit.reduce((a, [t, m]) => a + (t - mt) * (m - mm), 0) / fit.reduce((a, [t]) => a + (t - mt) ** 2, 0), D = pend / 6; // Å²/fs
const sv2 = (KCAL * T * CONV) / MASSA, gamma = sv2 / D, sigma = Math.sqrt(sv2) / Omega0;
const testo = `// moto_acqua.js — GENERATO da strumenti/moto_acqua.mjs (non si scrive a mano): la gabbia e l'attrito di una molecola
// d'acqua liquida misurati dalla dinamica di mW a ${T} K (${N} molecole, ${1000 * DT / 1000} ps).
//   Ω₀ = √(⟨F²⟩/(3mkT)) = ${Omega0.toExponential(4)} 1/fs (${(Omega0 / (2 * Math.PI * 2.99792458e-5)).toFixed(0)} cm⁻¹), la frequenza di Einstein del liquido;
//   D = ${(D * 1e-16 / 1e-15).toExponential(3)} cm²/s dallo spostamento quadratico medio (Molinero e Moore 2009: 6,5·10⁻⁵ cm²/s);
//   γ = kT/(mD) = ${gamma.toExponential(4)} 1/fs (1/${(1 / gamma).toFixed(1)} fs); σ = v_termica/Ω₀ = ${sigma.toFixed(4)} Å per asse.
export const MOTO_ACQUA = { T: ${T}, Omega0: ${Omega0}, D: ${D}, gamma: ${gamma}, sigma: ${sigma} };
`;
fs.writeFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/dinamica/moto_acqua.js'), testo);
console.log(testo);

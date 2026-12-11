// moto_acqua.mjs — genera src/dinamica/moto_acqua.js: la gabbia e l'attrito di una molecola d'acqua liquida, MISURATI dalla
// dinamica vera di mW (dinamica/mw_reversibile.js) nella scatola d'equilibrio (camera/acqua_mw.js, 298,15 K), invece dei
// numeri a mano del moto del bagno (σ = 0,3 Å, attrito 1/100 fs).
//   · LA FREQUENZA DI EINSTEIN del liquido: per un sistema all'equilibrio ⟨|∇U|²⟩ = kT⟨∇²U⟩, quindi la curvatura media della
//     gabbia è Ω₀² = ⟨F²⟩/(3·m·kT) (Hansen e McDonald, Theory of Simple Liquids, la frequenza di Einstein);
//   · IL COEFFICIENTE DI DIFFUSIONE D dalla pendenza dello spostamento quadratico medio, ⟨Δr²⟩ = 6Dt, fra 2 e 10 ps
//     (Molinero e Moore 2009 danno per mW 6,5·10⁻⁵ cm²/s a 298 K: il confronto è stampato);
//   · L'ATTRITO dalla relazione di Einstein, γ = kT/(m·D).
// Lanciare a mano: node strumenti/nodo.cjs strumenti/moto_acqua.mjs (~7 min: sette temperature).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEMPLATE_MW } from '../src/camera/acqua_mw.js';
import { creaStato, avanti, forze, scatolaMW, rilassa, temperatura, DT, MASSA } from '../src/dinamica/mw_reversibile.js';
import { generatoreMC } from './acqua_mw.mjs';

const KCAL = 0.0019872041, CONV = 4.184e-4, T0 = TEMPLATE_MW.T, { pos, L } = scatolaMW(TEMPLATE_MW);
// LE TEMPERATURE: la stessa misura a più temperature del liquido (da sotto lo zero, sottoraffreddato, a sopra l'ebollizione a
// 1 atm: le acque profonde e calde), sempre nella scatola d'equilibrio a 298 K, portata a T col termostato isocinetico
// (rilassa, mw_reversibile.js) e poi lasciata andare. DICHIARATO: il volume resta quello di 298 K (la densità di mW cambia
// di pochi per cento in questo intervallo); le temperature della lista sono la griglia della misura, non parametri fisici.
const TEMPERATURE = [260, 280, T0, 320, 340, 360, 380], PASSI = 3000; // (30 ps per temperatura: solo durata della misura)
function misura(T) {
  const S = creaStato(pos, L, T, generatoreMC(T === T0 ? 'moto acqua/velocità' : `moto acqua/velocità ${T}`)), N = S.N;
  if (T !== T0) rilassa(S, T);
  for (let i = 0; i < 200; i++) avanti(S); // (le velocità di Maxwell–Boltzmann si mescolano con le posizioni)
  const sposta = new Float64Array(3 * N); let F2 = 0, nF = 0, sT = 0; const msd = [];
  for (let n = 1; n <= PASSI; n++) {
    avanti(S); for (let k = 0; k < 3 * N; k++) sposta[k] += S.V[k] * S.u;          // lo spostamento vero, senza il giro periodico
    if (n % 10 === 0) { forze(S); for (let k = 0; k < 3 * N; k++) F2 += S.F[k] ** 2; nF += N; sT += temperatura(S);
      let m = 0; for (let k = 0; k < 3 * N; k++) m += sposta[k] ** 2; msd.push([n * DT, m / N]); }
  }
  const Tm = sT / msd.length; // (la temperatura vera della corsa senza termostato: entra in kT)
  const Omega0 = Math.sqrt(((F2 / nF) * CONV) / (3 * MASSA * KCAL * Tm));                 // 1/fs
  const fit = msd.filter(([t]) => t >= 2000 && t <= PASSI * DT), mt = fit.reduce((a, [t]) => a + t, 0) / fit.length, mm = fit.reduce((a, [, m]) => a + m, 0) / fit.length;
  const pend = fit.reduce((a, [t, m]) => a + (t - mt) * (m - mm), 0) / fit.reduce((a, [t]) => a + (t - mt) ** 2, 0), D = pend / 6; // Å²/fs
  const sv2 = (KCAL * Tm * CONV) / MASSA, gamma = sv2 / D, sigma = Math.sqrt(sv2) / Omega0;
  console.log(`T ${T} (misurata ${Tm.toFixed(1)}): Ω₀ ${(Omega0 / (2 * Math.PI * 2.99792458e-5)).toFixed(0)} cm⁻¹, D ${(D * 0.1).toExponential(3)} cm²/s`);
  return { T: Tm, Omega0, D, gamma, sigma, N };
}
const righe = TEMPERATURE.map(misura), a298 = righe[TEMPERATURE.indexOf(T0)];
const retta = (xs, ys) => { const n = xs.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n, p = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0); return [my - p * mx, p]; };
const [la, lb] = retta(righe.map((r) => 1 / r.T), righe.map((r) => Math.log(r.D))), [lc, ld] = retta(righe.map((r) => r.T), righe.map((r) => r.Omega0));
const legge = { a: la, b: -lb, c: lc, d: ld, Tmin: TEMPERATURE[0], Tmax: TEMPERATURE[TEMPERATURE.length - 1] };
console.log('energia d\'attivazione della diffusione', (legge.b * 8.314462618e-3).toFixed(2), 'kJ/mol');
const testo = `// moto_acqua.js — GENERATO da strumenti/moto_acqua.mjs (non si scrive a mano): la gabbia e l'attrito di una molecola
// d'acqua liquida misurati dalla dinamica di mW (${a298.N} molecole, ${PASSI * DT / 1000} ps per temperatura, volume di 298 K).
//   Ω₀ = √(⟨F²⟩/(3mkT)), la frequenza di Einstein del liquido; D dallo spostamento quadratico medio (Molinero e Moore 2009:
//   6,5·10⁻⁵ cm²/s a 298 K); γ = kT/(mD); σ = v_termica/Ω₀ per asse. T è la temperatura misurata della corsa.
//   ${righe.map((r) => `${r.T.toFixed(1)} K: ${(r.Omega0 / (2 * Math.PI * 2.99792458e-5)).toFixed(0)} cm⁻¹, D = ${(r.D * 0.1).toExponential(3)} cm²/s`).join('\n//   ')}
import { esp } from './mate.js'; // (gli stessi bit su ogni motore)
export const TABELLA_ACQUA = ${JSON.stringify(righe.map(({ T, Omega0, D }) => ({ T, Omega0, D })))};
export const MOTO_ACQUA = { T: ${a298.T}, Omega0: ${a298.Omega0}, D: ${a298.D}, gamma: ${a298.gamma}, sigma: ${a298.sigma} };
const KCAL = 0.0019872041, CONV = 4.184e-4, MASSA = ${MASSA};
/** Ω₀ e γ alla temperatura T, dalle LEGGI ADATTATE a tutte le misure (minimi quadrati): ln D = a − b/T (Arrhenius: una
 *  sola energia d'attivazione nell'intervallo) e Ω₀ = c + d·T. Le misure di una corsa sono rumorose (D di qualche per cento);
 *  l'adattamento le media. Fuori dalla griglia si estrapola la stessa legge entro ${TEMPERATURE[0]}–${TEMPERATURE[TEMPERATURE.length - 1]} K e
 *  si tiene il capo oltre (DICHIARATO). */
export const LEGGE_ACQUA = ${JSON.stringify(legge)};
export function motoAcqua(T) {
  const Tc = Math.min(LEGGE_ACQUA.Tmax, Math.max(LEGGE_ACQUA.Tmin, T)), Omega0 = LEGGE_ACQUA.c + LEGGE_ACQUA.d * Tc, D = esp(LEGGE_ACQUA.a - LEGGE_ACQUA.b / Tc);
  return { T, Omega0, D, gamma: (KCAL * T * CONV) / MASSA / D };
}
`;
fs.writeFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/dinamica/moto_acqua.js'), testo);
console.log(testo);

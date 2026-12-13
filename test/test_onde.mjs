// Soglie fissate prima della misura (dossier 16 §5):
// W1 la varianza della superficie sintetizzata è esattamente Σ F·Δk² (ampiezze fisse), entro 1e-10 relativo.
// (W2, «parte immaginaria nulla», scritta prima ma non misurabile con quota() che rende la sola parte reale: tolta,
// dichiarato nel dossier 16 §5; la realtà del campo è garantita per costruzione dalle coppie coniugate.)
// W3 la banda del riquadro (L = 10 λ_picco, M = 256) cattura lo spettro: Σ F·Δk² sta entro il 10% di m0 = αU⁴/(4βg²)
//    (la coda oltre il Nyquist e sotto 2π/L: stima ω⁻⁵ della coda alta < 1%, sotto il picco esponenzialmente poca).
// W4 l'onda corre: dopo un periodo di picco T_p la superficie non torna uguale (dispersione) ma la varianza resta.
import { mare, altezzaSignificativa, PM } from '../src/dinamica/onde.js';
const U = 10, g = 9.81, wp = 0.877 * g / U; // ω di picco del PM: (4β/5)^(1/4)·g/U (derivato: massimo di S(ω))
const lp = (2 * Math.PI * g) / (wp * wp), L = 10 * lp, M = 256;
const o = mare({ M, L, U, seme: 3 }), z = o.quota(0);
let v = 0, m = 0; for (const x of z) m += x; m /= z.length; for (const x of z) v += (x - m) ** 2; v /= z.length;
const w1 = Math.abs(v - o.varianzaAttesa) / o.varianzaAttesa;
console.log(`W1 varianza ${v.toExponential(4)} attesa ${o.varianzaAttesa.toExponential(4)} scarto ${w1.toExponential(2)} ${w1 < 1e-10 ? 'PASSA' : 'FALLISCE'}`);
const m0 = (PM.alfa * U ** 4) / (4 * PM.beta * g * g), w3 = Math.abs(o.varianzaAttesa - m0) / m0;
console.log(`W3 Σ/m0 = ${(o.varianzaAttesa / m0).toFixed(4)} (Hs ${altezzaSignificativa(U).toFixed(3)} m) ${w3 < 0.1 ? 'PASSA' : 'FALLISCE'}`);
const z2 = o.quota((2 * Math.PI) / wp); let v2 = 0, d = 0; for (let q = 0; q < z.length; q++) { v2 += z2[q] ** 2; d += (z2[q] - z[q]) ** 2; } v2 /= z.length; d /= z.length;
const w4 = Math.abs(v2 - v) / v < 1e-10 && d > 0.1 * v;
console.log(`W4 dopo T_p: varianza ${(v2 / v).toFixed(12)} differenza/varianza ${(d / v).toFixed(3)} ${w4 ? 'PASSA' : 'FALLISCE'}`);
if (!(w1 < 1e-10 && w3 < 0.1 && w4)) process.exit(1);

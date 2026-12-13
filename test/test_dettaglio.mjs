// Soglie fissate prima della misura (dossier 16):
// D1 la quota simulata si conserva: ogni blocco r×r ha la media della sua cella grossa entro 1e-9 relativo al rilievo.
// D2 lo spettro del dettaglio continua quello grosso: sulla griglia fine, nell'ottava [2kN, 4kN), la potenza media sta
//    entro un fattore 2^±0,5 da C·k^(−β) (scarto statistico di una media geometrica su molti modi, più la correzione per
//    blocchi che toglie potenza alle scale vicine a kN: per questo l'ottava di controllo parte da 2kN).
// D3 determinismo: due chiamate con lo stesso seme danno lo stesso campo bit per bit.
import { dettaglia, potenzaRadiale } from '../src/dinamica/dettaglio.js';
const nc = 64, dx = 1000, r = 8, beta = 4; // campo grosso con spettro k^-4 (superficie con β_2D = 4: valore di prova)
// campo grosso di prova: rumore filtrato k^-β fino a Nyquist, costruito con dettaglia stessa da una griglia 8² (seme 7)
const base = new Float64Array(64); for (let c = 0; c < 64; c++) base[c] = 100 * Math.sin(c * 1.7) + 50 * Math.cos(c * 0.3);
const Z = dettaglia(base, 8, dx * 8, 8, beta, 7);
const F = dettaglia(Z, nc, dx, r, beta, 3), n = nc * r;
let rel = 0, mx = 0; for (const v of Z) mx = Math.max(mx, Math.abs(v));
for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) { let m = 0; for (let b = 0; b < r; b++) for (let a = 0; a < r; a++) m += F[(j * r + b) * n + i * r + a]; rel = Math.max(rel, Math.abs(m / (r * r) - Z[j * nc + i]) / mx); }
console.log(`D1 conservazione ${rel.toExponential(2)} ${rel < 1e-9 ? 'PASSA' : 'FALLISCE'}`);
const kN = Math.PI / dx, o = potenzaRadiale(Z, nc, dx, kN / 2, kN), C = o.P * o.k ** beta, f = potenzaRadiale(F, n, dx / r, 2 * kN, 4 * kN);
const lr = Math.log2(f.P / (C * f.k ** -beta));
console.log(`D2 spettro log2(misurato/atteso) ${lr.toFixed(3)} su ${f.n} modi ${Math.abs(lr) < 0.5 ? 'PASSA' : 'FALLISCE'}`);
const G = dettaglia(Z, nc, dx, r, beta, 3); let ug = true; for (let q = 0; q < F.length; q++) if (F[q] !== G[q]) { ug = false; break; }
console.log(`D3 determinismo ${ug ? 'PASSA' : 'FALLISCE'}`);
if (!(rel < 1e-9 && Math.abs(lr) < 0.5 && ug)) process.exit(1);

// test del citosol affollato: il liquido di sfere dure raggiunge φ e mostra la struttura di un liquido (picco a contatto in g(r))
import { liquido, gDiR } from '../src/vita/citosol.js';
import { seme } from '../src/vita/istologia.js';
const L = 40, R = 1.7, s = seme([0], 'vita/citosol/test');
const a = liquido({ seme: s, scatola: [0, 0, 0, L, L, L], specie: [{ n: 1, R }], phi: 0.3, passate: 30, periodico: true });
const b = liquido({ seme: s, scatola: [0, 0, 0, L, L, L], specie: [{ n: 1, R }], phi: 0.3, passate: 30, periodico: true });
const g = gDiR(a.molecole, [L, L, L], 0.2, 12), dr = 0.2, k0 = Math.floor((2 * R) / dr);
const picco = Math.max(...g.slice(k0, k0 + 3)), dentro = Math.max(...g.slice(0, k0 - 1)), coda = g.slice(-10).reduce((x, y) => x + y) / 10;
const err = [];
if (JSON.stringify(a.molecole[5].p) !== JSON.stringify(b.molecole[5].p)) err.push('non deterministico');
if (a.mancate > 0 || Math.abs(a.phi - 0.3) > 0.01) err.push(`φ ${a.phi}`);
if (dentro > 0) err.push('sovrapposizioni');
// Carnahan–Starling: g(σ⁺) = (1−φ/2)/(1−φ)³ = 2.48 a φ 0.3; con la larghezza del cassetto ±25% [fissata prima]
const cs = (1 - 0.15) / 0.7 ** 3; if (picco < 0.75 * cs || picco > 1.25 * cs) err.push(`picco ${picco.toFixed(2)} vs CS ${cs.toFixed(2)}`);
if (Math.abs(coda - 1) > 0.1) err.push(`coda ${coda}`);
if (err.length) { console.error('citosol: FALLITO —', err.join('; ')); process.exit(1); }
console.log(`citosol: ok — ${a.molecole.length} molecole, φ ${a.phi.toFixed(3)}, g(contatto) ${picco.toFixed(2)} (Carnahan–Starling ${cs.toFixed(2)}), accettati ${(a.accettati * 100).toFixed(0)}%`);

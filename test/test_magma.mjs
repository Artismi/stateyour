// Soglie fissate prima della misura (dossier 15 §9):
// G1 GRD 2008, tab. 2 (andesite senza ferro, 2 % in peso di H2O): B e C calcolati dalle moli % stampate (due decimali)
//    distano dai valori stampati (7720, 334) meno del limite di arrotondamento Σ|∂/∂m_i|·0,005 + 0,5 (l'arrotondamento
//    dei valori stampati); log η a 1273 K entro 0,005 + la propagazione degli stessi limiti.
// B1 Bingham: una colonna 1D di lava su fondo piatto si ferma (il fronte resta fermo per un tempo pari a quello già
//    trascorso, contato solo dopo il tempo viscoso della colonna t_v = L0²/(c·h0³): correzione dichiarata, dossier 15 §9 — prima «flusso nullo su tutte le facce», mal posto perché il fattore di
//    Jeffreys va a zero come (1−r)² e lo raggiunge solo asintoticamente; dominio allargato a 1600 celle: con 400 la
//    colata toccava i bordi), conserva il volume (1e-12 relativo) e arriva almeno al fronte minimo x_N ≥ (3V/(4√k))^(2/3), k = 2τ0/(ρg) (ogni profilo fermo sta sotto il
//    profilo critico h² = k·(x_N − x), quindi V ≤ (4/3)√k·x_N^(3/2) per metà simmetrica).
import { grdBC, log10Viscosita, GRD, fattoreBingham } from '../src/dinamica/magma.js';
import { passoLava, passoStabileLava } from '../src/dinamica/lava.js';
const m = { SiO2: 62.38, TiO2: 0.41, Al2O3: 11.79, FeO: 0.03, MnO: 0.02, MgO: 4.8, CaO: 9.73, Na2O: 3.41, K2O: 0.59, P2O5: 0.05, H2O: 6.8 };
const { B, C } = grdBC(m);
let dB = 0, dC = 0; for (const k of Object.keys(m)) { const e = 1e-6, mm = { ...m, [k]: m[k] + e }, r = grdBC(mm); dB += Math.abs((r.B - B) / e) * 0.005; dC += Math.abs((r.C - C) / e) * 0.005; }
const sB = dB + 0.5, sC = dC + 0.5, L = log10Viscosita(m, 1273), sL = 0.005 + dB / (1273 - C) + (B * dC) / (1273 - C) ** 2;
const g1 = Math.abs(B - 7720) < sB && Math.abs(C - 334) < sC && Math.abs(L - 3.67) < sL;
console.log(`G1 B ${B.toFixed(1)} (±${sB.toFixed(1)}) C ${C.toFixed(2)} (±${sC.toFixed(2)}) logη ${L.toFixed(4)} (±${sL.toFixed(3)}) ${g1 ? 'PASSA' : 'FALLISCE'}`);

const rho = 2600, g = 9.81, nu = 10, c = g / (3 * nu), tau0 = 500, N = 1600, dx = 1, h = new Float64Array(N), b = new Float64Array(N);
for (let i = 780; i < 820; i++) h[i] = 20;
const V0 = h.reduce((a, x) => a + x, 0) * dx;
let t = 0, fermo = false, passi = 0, tFronte = 0, largo = 0;
const bing = { tau0, rho, g }, tv = 20 ** 2 / (c * 20 ** 3);
while (passi < 2e7) {
  const dt = Math.min(passoStabileLava(h, c, dx, 1), 1); passoLava(h, b, N, 1, dx, dt, c, [], bing); passi++; t += dt;
  let w = 0; for (let i = 0; i < N; i++) if (h[i] > 0) w++;
  if (w !== largo) { largo = w; tFronte = t; } else if (t >= tv && t - tFronte >= tFronte) { fermo = true; break; }
}
const V = h.reduce((a, x) => a + x, 0) * dx, k = (2 * tau0) / (rho * g);
let l = N, r = 0; for (let i = 0; i < N; i++) if (h[i] > 0) { l = Math.min(l, i); r = Math.max(r, i); }
const xN = ((r - l + 1) * dx) / 2, minimo = ((3 * (V / 2)) / (4 * Math.sqrt(k))) ** (2 / 3), eV = Math.abs(V - V0) / V0;
const b1 = fermo && eV < 1e-12 && xN >= minimo;
console.log(`B1 fermo ${fermo} passi ${passi} volume ${eV.toExponential(1)} x_N ${xN} minimo ${minimo.toFixed(2)} ${b1 ? 'PASSA' : 'FALLISCE'}`);
if (!(g1 && b1)) process.exit(1);

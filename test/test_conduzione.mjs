// Soglie fissate prima della misura (dossier 15 §4):
// G1 semispazio: T iniziale T_m ovunque, superficie a T_s; dopo t l'errore massimo / (T_m − T_s) è sotto (dz/δ)² + dt/t,
//    δ = 2√(κt) (ordini dello schema: spazio O(dz²), Eulero all'indietro O(dt)).
// G2 geoterma stazionaria con calore radiogenico e flusso dal basso: lo stato finale dista dalla forma chiusa meno di
//    (dz/h_r)² relativo al salto di temperatura in fondo.
// E1 erf: contro valori noti (erf(0,5) = 0,5204998778130465, erf(2) = 0,9953222650189527, erf(3) = 0,9999779095030014,
//    Abramowitz e Stegun tab. 7.1) entro 1e-15.
import { passoCalore, geotermaStazionaria, semispazio, erf } from '../src/dinamica/conduzione.js';

const e1 = Math.max(Math.abs(erf(0.5) - 0.5204998778130465), Math.abs(erf(2) - 0.9953222650189527), Math.abs(erf(3) - 0.9999779095030014));
console.log(`E1 erf ${e1.toExponential(2)} ${e1 < 1e-15 ? 'PASSA' : 'FALLISCE'}`);

const k = 3.3, rho = 3300, c = 1200, kap = k / (rho * c), Ts = 273, Tm = 1600, anno = 3.15576e7;
const t = 50e6 * anno, del = 2 * Math.sqrt(kap * t), dz = del / 100, n = Math.ceil((6 * del) / dz) + 1, passi = 2000, dt = t / passi;
let T = new Float64Array(n).fill(Tm); T[0] = Ts;
for (let p = 0; p < passi; p++) T = passoCalore(T, dz, dt, { k, rho, c, Ts, fondo: { T: Tm } });
let g1 = 0; for (let i = 0; i < n; i++) g1 = Math.max(g1, Math.abs(T[i] - semispazio(i * dz, t, { Ts, Tm, kap })) / (Tm - Ts));
const s1 = (dz / del) ** 2 + dt / t;
console.log(`G1 semispazio ${g1.toExponential(3)} soglia ${s1.toExponential(3)} ${g1 < s1 ? 'PASSA' : 'FALLISCE'}`);

const hr = 10e3, rhoH0 = 2e-6, qm = 0.03, kc = 2.5, L = 40e3, dz2 = hr / 40, n2 = L / dz2 + 1;
const H = Float64Array.from({ length: n2 }, (_, i) => rhoH0 * Math.exp((-i * dz2) / hr));
let U = new Float64Array(n2).fill(Ts);
for (let p = 0; p < 400; p++) U = passoCalore(U, dz2, 1e16, { k: kc, rho: 2700, c: 1000, H, Ts, fondo: { q: qm + rhoH0 * hr * Math.exp(-L / hr) } }); // il flusso della forma chiusa a z = L (correzione dichiarata, §4)
const par = { Ts, qm, k: kc, rhoH0, hr }, salto = geotermaStazionaria(L, par) - Ts;
let g2 = 0; for (let i = 0; i < n2; i++) g2 = Math.max(g2, Math.abs(U[i] - geotermaStazionaria(i * dz2, par)) / salto);
const s2 = (dz2 / hr) ** 2;
console.log(`G2 geoterma ${g2.toExponential(3)} soglia ${s2.toExponential(3)} ${g2 < s2 ? 'PASSA' : 'FALLISCE'}`);
if (!(e1 < 1e-15 && g1 < s1 && g2 < s2)) process.exit(1);
// G3 (dossier 15 §4): lo spessore termico di Turcotte e Schubert, y_L = 2,32·√(κt) (eq. 4.126: T − T0 = 0,9·ΔT), a 80 Ma
// con κ = 1 mm²/s è 116 km: la nostra inversa di erf lo ritrova entro l'arrotondamento a tre cifre (±0,5 km).
import { profonditaIsoterma, OCEANO } from '../src/dinamica/conduzione.js';
import { spessoreElastico } from '../src/dinamica/flessione.js';
{
  const yL = profonditaIsoterma(273.15 + 0.9 * OCEANO.dT, 80e6 * 3.15576e7, { Ts: 273.15, Tm: 273.15 + OCEANO.dT, kap: OCEANO.kap }) / 1e3;
  const ok = Math.abs(yL - 116) <= 0.5;
  console.log(`G3 y_L(80 Ma) ${yL.toFixed(2)} km (116 ± 0,5) ${ok ? 'PASSA' : 'FALLISCE'}; Te(10, 50, 100 Ma) = ${[10, 50, 100].map((a) => (spessoreElastico(a * 1e6) / 1e3).toFixed(1)).join(', ')} km`);
  if (!ok) process.exit(1);
}

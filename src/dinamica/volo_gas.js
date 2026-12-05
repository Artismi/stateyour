// volo_gas.js — IL MOTO DELLE MOLECOLE DI UN GAS: VOLO LIBERO FRA UN URTO E L'ALTRO, al posto della gabbia di 3 Å e
// dell'attrito di 1/(500 fs) scritti a mano (bagno_pieno.worker.js).
//   · IL DIAMETRO D'URTO E L'ENERGIA dalle costanti critiche (stati corrispondenti): σ = 2,44·(Tc/Pc)^(1/3) Å con Pc in atm,
//     ε/k = 0,77·Tc (Bird, Stewart e Lightfoot, Transport Phenomena, 1960, eq. 1.4-11). Tc e Pc sono quelli già usati per
//     l'equazione di stato (molecole_pdb/bagno.js, CRITICI). In una miscela, σ ed ε sono le medie sulle frazioni molari
//     delle specie di cui si hanno le costanti (DICHIARATO: è la media più semplice, non una regola di miscela pubblicata).
//   · LA DIFFUSIONE di Chapman ed Enskog (prima approssimazione, Lennard-Jones 12-6): D = (3/16)·√(2πkT/μ) / (n·π·σ²·Ω_D),
//     μ la massa ridotta fra la molecola e la massa media del gas, n la densità numerica vera della fase (viriale), Ω_D(T*)
//     l'integrale d'urto nella forma di Neufeld, Janzen e Aziz (1972), T* = kT/ε.
//   · IL TEMPO FRA DUE URTI τc = m·D/(kT): con urti che ridanno ogni volta la velocità di Maxwell–Boltzmann (urti che
//     «dimenticano»), D = kT·τc/m esattamente; così il volo restituisce la diffusione di Chapman ed Enskog.
//   · IL VOLO: tratti rettilinei a velocità di Maxwell–Boltzmann, durate esponenziali di media τc. Nel tempo del bagno diviso
//     nelle stesse FINESTRE della dinamica (IMPOSTAZIONI_MW.finestraFs), ogni finestra parte da una posizione d'equilibrio
//     (uniforme nel volume della molecola) e i suoi urti vengono da serie(indirizzo, «moto/gas cella …/finestra k»): la
//     posizione a τ è una funzione pura di (luogo, cella, corpo, τ), uguale avanti e indietro.
//   · IL VOLUME DELLA MOLECOLA: lo spostamento si ripiega nel cubo di lato a = n^(−1/3) attorno alla casa (il volume che ogni
//     molecola ha in media). Una molecola che esce da un lato rientra dall'altro: nel gas vero è un'altra molecola uguale che
//     entra. LIMITI (dichiarati): il ripiegamento e l'inizio di ogni finestra sono salti; le molecole del gas non si urtano
//     fra loro né con le pareti del poro (il tempo fra gli urti è quello medio della legge, non quello degli incontri veri).
import { esp, ln, cosen, pot, rad3 } from './mate.js'; // (gli stessi bit su ogni motore)
const KB = 1.380649e-23, UMA = 1.66053907e-27;
/** Ω_D(T*): Neufeld, Janzen e Aziz 1972 (J. Chem. Phys. 57, 1100). */
export const omegaD = (t) => 1.06036 / pot(t, 0.1561) + 0.193 / esp(0.47635 * t) + 1.03587 / esp(1.52996 * t) + 1.76474 / esp(3.89411 * t);

/** I parametri d'urto medi della fase gassosa F (specie [{nome, y, m}]); null se nessuna specie ha le costanti critiche. */
export function urtoGas(F, CRITICI) {
  let y = 0, s = 0, e = 0, m = 0;
  for (const x of F.specie || []) { const c = CRITICI[x.nome]; if (!c) continue; y += x.y; s += x.y * 2.44 * rad3(c[0] / (c[1] / 1.01325)); e += x.y * 0.77 * c[0]; m += x.y * x.m; }
  return y > 0 ? { sigma: s / y, epsK: e / y, mMedia: m / y } : null;
}
/** Il volo di una molecola di massa m (u) nel gas di densità n (1/Å³) a T: { a (Å), tc (fs), sv (Å/fs per asse), D (Å²/fs) }. */
export function voloGas(u, m, n, T) {
  const mu = ((m * u.mMedia) / (m + u.mMedia)) * UMA, sig = u.sigma * 1e-10;
  const D = ((3 / 16) * Math.sqrt((2 * Math.PI * KB * T) / mu)) / (n * 1e30 * Math.PI * sig * sig * omegaD(T / u.epsK)); // m²/s
  return { a: rad3(1 / n), tc: ((m * UMA * D) / (KB * T)) * 1e15, sv: Math.sqrt((KB * T) / (m * UMA)) * 1e-5, D: D * 1e5 };
}
/** Lo spostamento al tempo τ (fs) in out. V = voloGas(...); serieFinestra(k) dà la serie della finestra k; W la finestra (fs). */
export function valoreVolo(V, serieFinestra, base, W, tau, out = [0, 0, 0]) {
  const k = Math.floor(tau / W), t = tau - k * W;
  if (V.k !== k) { const s = serieFinestra(k); let i = base; const u = () => Math.min(1 - 1e-12, Math.max(1e-12, s(i++))), g = () => Math.sqrt(-2 * ln(u())) * cosen(2 * Math.PI * u());
    // i tratti della finestra: inizio, posizione, velocità (finché coprono W)
    const tratti = []; let t0 = 0, p = [(u() - 0.5) * V.a, (u() - 0.5) * V.a, (u() - 0.5) * V.a];
    while (t0 < W) { const v = [V.sv * g(), V.sv * g(), V.sv * g()], d = -V.tc * ln(u()); tratti.push({ t0, p, v }); p = [p[0] + v[0] * d, p[1] + v[1] * d, p[2] + v[2] * d]; t0 += d; }
    V.k = k; V.tratti = tratti; }
  let j = V.tratti.length - 1; while (V.tratti[j].t0 > t) j--;
  const r = V.tratti[j], dt = t - r.t0;
  for (let e = 0; e < 3; e++) { const x = r.p[e] + r.v[e] * dt; out[e] = x - V.a * Math.round(x / V.a); }
  return out;
}

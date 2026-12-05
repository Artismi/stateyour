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
//     molecola ha in media) A TRIANGOLO (compito 2): sulle facce la molecola si riflette (nel gas vero è un'altra molecola
//     uguale che entra mentre lei esce: per simmetria la sua immagine riflessa). La posizione è continua e l'equilibrio resta
//     uniforme nel cubo (prima: a dente di sega, un salto di a a ogni uscita).
//   · IL RACCORDO FRA LE FINESTRE (compito 2, dossier 2_finestre_senza_salti.md): la posizione srotolata ai confini delle
//     finestre P(k·W) viene dalla COSTRUZIONE DI LÉVY (ponte browniano diadico: il punto di mezzo di un intervallo di n
//     finestre è la media degli estremi più una gaussiana di varianza n·σ_W²/4), una funzione pura di k che costa 40 livelli;
//     σ_W² = 2D·(W − τc(1 − e^(−W/τc))) per asse è la varianza ESATTA dello spostamento in W del volo a urti che dimenticano
//     (la sua VACF è σ_v²·e^(−t/τc)). Dentro la finestra k il volo libero parte da P(kW) e una velocità costante di
//     correzione c = (P((k+1)W) − P(kW) − volo)/W lo porta a P((k+1)W): la posizione è continua a ogni τ.
//     LIMITI (dichiarati): oltre 2⁴⁰ finestre il blocco successivo riparte da un estremo uniforme modulo 2a (il periodo del
//     triangolo): continuo dopo il ripiegamento, con uno scarto < 2a su uno spostamento di deviazione ~2²⁰·σ_W; le gaussiane del
//     ponte hanno la varianza giusta ma il volo vero non è gaussiano su W ≲ τc (per questo W è un multiplo di τc, §2.3); le
//     molecole del gas non si urtano fra loro né con le pareti del poro; se nessun urto cade in una finestra (probabilità
//     e^(−W/τc)) il suo unico tratto ha la velocità del confine d'inizio e quella del confine di fine non si usa.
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
/** W della finestra del gas (fs): un multiplo di τc (il più piccolo che passa la prova del salto visivo, dossier §2.3). */
export const FINESTRE_GAS_TC = 256; // (strumenti/salto_gas.mjs: 4, 16, 64 falliscono, 256 passa)
export const finestraGas = (V) => FINESTRE_GAS_TC * V.tc;
/** Il ripiegamento a triangolo nel cubo [−a/2, a/2]: continuo, uniforme. */
export const triangolo = (x, a) => { const y = x + a / 2, m = y - 2 * a * Math.floor(y / (2 * a)); return (m <= a ? m : 2 * a - m) - a / 2; };
const LIVELLI = 40, BLOCCO = 2 ** LIVELLI;
const gauss3 = (s) => { const u = (i) => Math.min(1 - 1e-12, Math.max(1e-12, s(i))), g = []; for (let e = 0; e < 3; e++) g.push(Math.sqrt(-2 * ln(u(2 * e))) * cosen(2 * Math.PI * u(2 * e + 1))); return g; };
/** Le posizioni srotolate ai due capi della finestra k (Å, per asse), dalla costruzione di Lévy. */
export function ponte(V, serieFinestra, k, W) {
  const sW = Math.sqrt(2 * V.D * (W - V.tc * (1 - esp(-W / V.tc)))), K = Math.floor(k / BLOCCO), due = 2 * V.a;
  const capo = (Kb) => { const s = serieFinestra(`ponte blocco ${Kb}`); return [0, 1, 2].map((e) => s(e) * due); };
  const Pl = capo(K), U1 = capo(K + 1), G = gauss3(serieFinestra(`ponte blocco ${K} fine`)), sB = sW * Math.sqrt(BLOCCO);
  const Pr = Pl.map((x, e) => { const y = x + G[e] * sB; return y + (U1[e] - y - due * Math.floor((U1[e] - y) / due)); });
  let l = 0, r = BLOCCO; const j = k - K * BLOCCO;
  while (r - l > 1) { const m = (l + r) / 2, g = gauss3(serieFinestra(`ponte blocco ${K} ${l} ${r}`)), sd = sW * Math.sqrt((r - l) / 4);
    const Pm = Pl.map((x, e) => 0.5 * (x + Pr[e]) + sd * g[e]);
    if (j < m) { r = m; for (let e = 0; e < 3; e++) Pr[e] = Pm[e]; } else { l = m; for (let e = 0; e < 3; e++) Pl[e] = Pm[e]; } }
  return [Pl, Pr];
}
/** Lo spostamento dalla casa al tempo τ (fs) in out. V = voloGas(...); serieFinestra(k) dà la serie della finestra k (k anche
 *  un nome: «ponte …»); W la finestra (fs: finestraGas(V)). */
export function valoreVolo(V, serieFinestra, base, W, tau, out = [0, 0, 0]) {
  const k = Math.floor(tau / W), t = tau - k * W;
  if (V.k !== k || V.W !== W) { const s = serieFinestra(k); let i = base; const u = () => Math.min(1 - 1e-12, Math.max(1e-12, s(i++))), g = () => Math.sqrt(-2 * ln(u())) * cosen(2 * Math.PI * u());
    // i tratti della finestra (dalla posizione 0): inizio, posizione, velocità (finché coprono W)
    // (il tratto che attraversa un confine ha UNA velocità, dalla serie del confine, condivisa dalle due finestre: il volo vero
    // non cambia velocità al confine; gli urti sono un processo di Poisson, senza memoria, quindi tagliarli in finestre è esatto)
    const vConfine = (kk) => { const sc = serieFinestra(`confine ${kk}`); let ic = 0; const uc = () => Math.min(1 - 1e-12, Math.max(1e-12, sc(ic++))), gc = () => Math.sqrt(-2 * ln(uc())) * cosen(2 * Math.PI * uc()); return [V.sv * gc(), V.sv * gc(), V.sv * gc()]; };
    const tratti = []; let t0 = 0, p = [0, 0, 0];
    while (t0 < W) { const d = -V.tc * ln(u()), v = tratti.length === 0 ? vConfine(k) : t0 + d >= W ? vConfine(k + 1) : [V.sv * g(), V.sv * g(), V.sv * g()]; tratti.push({ t0, p, v }); p = [p[0] + v[0] * d, p[1] + v[1] * d, p[2] + v[2] * d]; t0 += d; }
    const f = tratti[tratti.length - 1], fine = f.p.map((x, e) => x + f.v[e] * (W - f.t0)), [P0, P1] = ponte(V, serieFinestra, k, W), due = 2 * V.a, sp = P0.map((x) => due * Math.floor(x / due));
    V.k = k; V.W = W; V.tratti = tratti; V.P0 = P0.map((x, e) => x - sp[e]); V.c = P1.map((x, e) => (x - P0[e] - fine[e]) / W); }
  let j = V.tratti.length - 1; while (V.tratti[j].t0 > t) j--;
  const r = V.tratti[j], dt = t - r.t0;
  for (let e = 0; e < 3; e++) out[e] = triangolo(V.P0[e] + r.p[e] + r.v[e] * dt + V.c[e] * t, V.a);
  return out;
}

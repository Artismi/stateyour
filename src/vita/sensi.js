// sensi.js — CHE COSA SENTE UNA CELLA che conta molecole o che si muove con l'acqua e con l'aria. Dossier: research_notes/Vita/26_olfatto_udito.md.
//
// Regola dell'utente (11 dicembre 2026): «noi aggiungiamo le necessità e le differenziazioni emergono». Qui NON c'è un naso, né una narice, né un orecchio.
// Ci sono soltanto LEGGI LOCALI per una cella della griglia del corpo (stile creatura.js: ogni cella ha frazioni di tipi cellulari), da usare dentro l'ottimizzatore:
//  1. una cella con una quota φ di CHEMIORECETTORI, sulla pelle, conta molecole: quante dipende dalla diffusione (Berg e Purcell 1977), dal numero di recettori
//     e dall'acqua che scorre sulla pelle (numero di Sherwood); il rumore è quello del conteggio (Poisson).
//  2. una cella con una quota φ di CELLULE CILIATE (fasci di stereociglia) sente la forza di un COLLETTORE: una massa più densa del tessuto (quota ψO, deposito
//     di carbonato) che l'onda sonora accelera meno del tessuto, oppure una lamina (quota ψM della faccia) su una cavità di gas (quota ψC del volume) che la
//     pressione spinge. Il rumore è quello termico del fascio (Denk, Webb e Hudspeth 1989), più quello dei canali di trasduzione e il tremolio dei neuroni.
//  3. più celle in punti diversi si COMBINANO con l'informazione di Fisher: la direzione della sorgente nasce dalle DIFFERENZE fra punti (concentrazione o
//     tempo di arrivo) e, per le masse dense, dall'asse lungo cui si muovono. La separazione fra le celle non è scritta da nessuna parte: è nella matrice.
// Ogni funzione restituisce il valore e le derivate esatte (forma chiusa) rispetto alle frazioni e alla posizione di ogni cella, e il costo con la sua derivata.
// Le domande «conviene un naso? due? dove?» NON sono qui: sono controlli a posteriori nella prova (test/test_vita_sensi.mjs).
//
// FONTI. [Va] letto (anche solo nel riassunto, detto caso per caso), [R] ricordato e da verificare. Ogni grandezza ignota è una BANDA [min, max], non un numero tarato.

export const COSTANTI = Object.freeze({ kB: 1.380649e-23, NA: 6.02214076e23, T: 298.15 }); // SI esatte; 25 °C
export const MEZZI = Object.freeze({
  // c: Del Grosso e Mader 1972 [R] (acqua dolce 20 °C 1482, mare ~1500); aria secca 20 °C 343,2 [R]. μ, ρ: tabelle comuni [R]. γ: aria biatomica 1,4.
  acqua: Object.freeze({ rho: 1000, c: 1482, mu: 1.0e-3, P0: 101325, gamma: 1.4, D: [5e-10, 1e-9] }), // D di piccole molecole sciolte; Berg e Purcell usano 1e-9 (1e-5 cm²/s)
  aria: Object.freeze({ rho: 1.204, c: 343.2, mu: 1.81e-5, P0: 101325, gamma: 1.4, D: [5e-6, 1e-5] }), // D di odoranti piccoli in aria [R]
});
export const OLFATTO = Object.freeze({
  s: 1e-9, // m, raggio di cattura di un recettore: Berg e Purcell 1977 (Biophys J 20:193) usano ~1 nm [R]
  sigmaR: [1e14, 1e16], // recettori/m² di membrana sensibile. Ancora: E. coli ~10⁴ recettori (Li e Hazelbauer 2004, J Bacteriol 186:3687 [R]) su 4π(1 µm)² → 8·10¹⁴. Banda dichiarata.
  fBP: [1, 2.4], // varianza rispetto all'assorbitore perfetto: 1 (stima ottima, Endres e Wingreen 2008, PNAS 105:15749 [R]); 12/5 per il recettore che «sorveglia» alla Berg e Purcell (stessa fonte [R])
  potenza: [1e3, 3e4], // W/m³ di tessuto sensoriale: da media del corpo umano (~80 W su 0,07 m³, Kleiber [R]) a materia grigia (Attwell e Laughlin 2001, J Cereb Blood Flow Metab 21:1133 [R])
});
export const UDITO = Object.freeze({
  Kb: 3.5e-4, // N/m, rigidezza di un fascio: Denk, Webb e Hudspeth 1989 (PNAS 86:5371) [Va, riassunto], dedotta da 3,5 nm efficaci di moto browniano (equipartizione)
  fc: [200, 800], // Hz, frequenza di taglio del moto browniano (oscillatore sovrasmorzato), stessa fonte [Va, riassunto] → attrito del fascio γb = Kb/(2π fc)
  vCellula: [1e-15, 5e-15], // m³, volume di una cellula ciliata (~8×8×30 µm) [R]: dà quante cellule stanno in una quota φ di una cella
  z: [0.2e-12, 0.7e-12], // N, forza di apertura del canale di trasduzione (Howard e Hudspeth 1988, Neuron 1:189 [R])
  Nch: [20, 100], // canali per fascio [R, stessa scuola]
  tauCh: [1e-4, 1e-3], // s, tempo di correlazione del rumore dei canali [R]
  Bliquido: 2.2e9, // Pa, modulo di compressione dell'acqua, preso per il tessuto [R]
  rhoO: 2930, // kg/m³, aragonite (gli otoliti sono 2,7–3,0 [R])
  rhoCorpo: [1030, 1080], // kg/m³, tessuto molle [R]
  sigmaN: [20e-6, 100e-6], // s, tremolio di un impulso agganciato alla fase (barbagianni: Köppl 1997, J Neurosci 17:3312 [R])
  frequenzaN: [100, 300], // impulsi/s per fibra [R]
  potenza: OLFATTO.potenza,
});
const { PI, sqrt, cbrt, hypot } = Math;
const mezzoDi = (m) => (typeof m === 'string' ? MEZZI[m] : m ?? MEZZI.acqua);
const media = (b) => (Array.isArray(b) ? sqrt(b[0] * b[1]) : b); // per una banda, la media geometrica; la prova usa gli estremi
/** mol/L → molecole/m³ */
export const molecole = (M) => M * 1e3 * COSTANTI.NA;

// ======================================================================= FORMULE DI CONTROLLO (pure fisica, nessuna decisione)
/** Berg e Purcell 1977 per una sfera di raggio a coperta da N recettori di raggio s: frequenza di cattura (molecole/s) e δc/c nel tempo T. */
export function bergPurcell({ a, D, c, T, N = Infinity, s = OLFATTO.s, fBP = 1 }) {
  const quota = N === Infinity ? 1 : (N * s) / (N * s + PI * a), nu = 4 * PI * D * a * c * quota;
  return { nu, quota, dcc: sqrt(fBP / (nu * T)), mezzo: (PI * a) / s }; // mezzo: recettori che danno metà del massimo
}
/** Sherwood di una sfera in flusso lento (Clift, Grace e Weber 1978, «Bubbles, drops and particles» [R]): Sh = 1 + (1+Pe)^⅓, Pe = U·d/D, d diametro. Pe→0: 2 (esatto). */
export const sherwood = (Pe) => 1 + cbrt(1 + Pe);
const dSherwood = (Pe) => 1 / (3 * cbrt(1 + Pe) ** 2);
/** Trasmissione d'intensità fra due mezzi a incidenza normale: 4 Z1 Z2 / (Z1+Z2)² (acustica classica, esatta). */
export const trasmissione = (Z1, Z2) => (4 * Z1 * Z2) / (Z1 + Z2) ** 2;
/** Guadagno di pressione di un trasformatore ideale: rapporto delle aree × leva. */
export const trasformatore = (Atimpano, Afinestra, leva = 1) => (Atimpano / Afinestra) * leva;
/** Differenza di tempo fra due punti di una sfera rigida di raggio a (Woodworth 1938 [R], alta frequenza): (a/c)(θ + sin θ). */
export const woodworth = (a, theta, c = MEZZI.aria.c) => (a / c) * (theta + Math.sin(theta));
/** Rumore termico di pressione su un ricevitore puntiforme (Mellen 1952, JASA 24:478 [R]; lo stesso in aria, Sivian e White 1933 [R]): densità 4π kT ρ f² / c (Pa²/Hz). */
export const rumoreTermicoPressione = (f, mezzo = MEZZI.aria) => (4 * PI * COSTANTI.kB * COSTANTI.T * mezzoDi(mezzo).rho * f * f) / mezzoDi(mezzo).c;

// ======================================================================= COMBINARE CELLE IN PUNTI DIVERSI
// Modello: ogni cella i misura una grandezza y_i = θ0 + θ·x_i (+ rumore), con peso w_i = 1/varianza; per l'olfatto y = ln c e θ = ∇ln c, x = posizione;
// per l'udito y = tempo di arrivo, θ = direzione di propagazione s, x = posizione/c. Le celle a massa densa danno anche θ lungo il loro asse (peso u_i).
// Informazione di Fisher (4×4, parametri θ0, θ): I = Σ w_i [1,x_i][1,x_i]ᵀ + Σ w_i Mv + Σ u_i [0,n_i][0,n_i]ᵀ + prior.
// Errore sulla direzione: σ² = tr(P I⁻¹), P proietta θ sul piano perpendicolare alla direzione vera e la divide per |θ|². Derivata: dσ² = −tr(Q dI), Q = I⁻¹ P I⁻¹.
function inversa(A) { // Gauss–Jordan con pivot parziale, n piccolo
  const n = A.length, M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => +(i === j))]);
  for (let k = 0; k < n; k++) { let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i; [M[k], M[p]] = [M[p], M[k]]; const d = M[k][k]; if (!d) throw new Error('matrice singolare');
    for (let j = 0; j < 2 * n; j++) M[k][j] /= d; for (let i = 0; i < n; i++) if (i !== k && M[i][k]) { const f = M[i][k]; for (let j = 0; j < 2 * n; j++) M[i][j] -= f * M[k][j]; } }
  return M.map((r) => r.slice(n));
}
const mul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
/**
 * punti: [{ w, x:[3], u?, n?:[3] }]; Mv: matrice 3×3 aggiunta al blocco θ di ogni punto pesato (moto: v vᵀ T²/12); dir: direzione vera di θ (unitaria); scala: |θ|.
 * prior: informazione a priori su θ in unità di 1/scala² (1: si sa solo l'ordine di grandezza) e su θ0.
 * → { s2 (rad²), I, Sigma, Q, dw: ∂σ²/∂w_i, du: ∂σ²/∂u_i, dx: ∂σ²/∂x_i (a w costante) }
 */
export function dispersione(punti, { Mv = null, dir, scala = 1, prior = 1, prior0 = 1e-12 } = {}) {
  const I = Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => (i === j ? (i ? prior / (scala * scala) : prior0) : 0)));
  const trMv = Mv ? Mv[0][0] + Mv[1][1] + Mv[2][2] : 0;
  for (const q of punti) { const r = [1, ...q.x]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) I[i][j] += q.w * r[i] * r[j]; if (Mv) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) I[i + 1][j + 1] += q.w * Mv[i][j];
    if (q.u) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) I[i + 1][j + 1] += q.u * q.n[i] * q.n[j]; }
  const S = inversa(I), P = Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => (i && j ? ((i === j ? 1 : 0) - dir[i - 1] * dir[j - 1]) / (scala * scala) : 0)));
  const SP = mul(S, P), Q = mul(SP, S); let s2 = 0; for (let i = 0; i < 4; i++) s2 += SP[i][i];
  const qf = (r) => { let t = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) t += r[i] * Q[i][j] * r[j]; return t; };
  const QMv = Mv ? [0, 1, 2].reduce((t, i) => t + [0, 1, 2].reduce((z, j) => z + Q[i + 1][j + 1] * Mv[j][i], 0), 0) : 0;
  const dw = [], du = [], dx = [];
  for (const q of punti) { const r = [1, ...q.x], Qr = [0, 1, 2, 3].map((i) => Q[i].reduce((t, v, j) => t + v * r[j], 0)); dw.push(-(qf(r) + QMv)); du.push(q.n ? -qf([0, ...q.n]) : 0); dx.push([1, 2, 3].map((k) => -2 * q.w * Qr[k])); }
  return { s2, I, Sigma: S, Q, dw, du, dx, trMv };
}

// ======================================================================= OLFATTO: una cella di pelle con chemiorecettori
/**
 * Conduttanza di cattura (m³/s) di una faccia di pelle di lato h con quota φ di membrana a recettori, in un flusso U che le scorre sopra.
 * Disco di raggio r = h/2 su un piano inerte, assorbitore perfetto: 4 D r (Berg 1993, «Random walks in biology» [R]). Con N recettori: fattore N s/(N s + π r),
 * la forma di Berg e Purcell per la sfera, presa per il disco (approssimazione dichiarata). Flusso: × Sh(Pe)/2, Pe = U·h/D (sfera di Clift presa per la toppa: dichiarato).
 * → { k, dk_dphi, dk_dU }
 */
export function cattura(phi, h, U = 0, { D = media(MEZZI.acqua.D), sigmaR = media(OLFATTO.sigmaR), s = OLFATTO.s } = {}) {
  const r = h / 2, A = PI * r * r, N = phi * A * sigmaR, k0 = 4 * D * r, den = N * s + PI * r, quota = (N * s) / den, dq = (A * sigmaR * s * PI * r) / (den * den);
  const Pe = (U * h) / D, g = sherwood(Pe) / 2, dg = (dSherwood(Pe) * h) / D / 2;
  return { k: k0 * quota * g, dk_dphi: k0 * dq * g, dk_dU: k0 * quota * dg, quota, Pe, guadagno: g, N };
}
/**
 * Informazione sulla direzione di una sorgente chimica da più celle.
 * celle: [{ phi, h, p:[3], c (molecole/m³ nel punto), dc:[3] (∇c nel punto), U?: velocità dell'acqua sulla pelle, dU?:[3] }]
 * o: { g:[3] = ∇ln c vero al corpo (dà direzione e scala), T: tempo d'integrazione (s), v:[3] velocità del corpo nel campo (s'integra lungo il percorso),
 *      mezzo, D, sigmaR, fBP, potenza, prior }
 * → { s2: errore² sulla direzione del gradiente (rad²), w, dphi: ∂s2/∂φ_i, dp: ∂s2/∂p_i, costo (W), dcosto: ∂costo/∂φ_i, spaziale, temporale }
 */
export function olfatto(celle, o) {
  const M = mezzoDi(o.mezzo), D = o.D ?? media(M.D), T = o.T, fBP = o.fBP ?? media(OLFATTO.fBP), sigmaR = o.sigmaR ?? media(OLFATTO.sigmaR), pot = o.potenza ?? media(OLFATTO.potenza);
  const scala = hypot(...o.g), dir = o.g.map((x) => x / scala), v = o.v ?? [0, 0, 0], Mv = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (v[i] * v[j] * T * T) / 12));
  const K = celle.map((q) => cattura(q.phi, q.h, q.U ?? 0, { D, sigmaR })), w = celle.map((q, i) => (T * K[i].k * q.c) / fBP);
  const R = dispersione(celle.map((q, i) => ({ w: w[i], x: q.p })), { Mv, dir, scala, prior: o.prior ?? 1 });
  const dphi = celle.map((q, i) => R.dw[i] * ((T * K[i].dk_dphi * q.c) / fBP));
  const dp = celle.map((q, i) => { const dU = q.dU ?? [0, 0, 0]; return [0, 1, 2].map((k) => R.dx[i][k] + R.dw[i] * ((T * (K[i].k * q.dc[k] + K[i].dk_dU * dU[k] * q.c)) / fBP)); });
  // quanto pesa lo spazio e quanto il percorso (solo lettura): tracce dei due contributi nel blocco del gradiente
  const W = w.reduce((a, b) => a + b, 0), cen = [0, 1, 2].map((k) => celle.reduce((t, q, i) => t + w[i] * q.p[k], 0) / (W || 1));
  const spaziale = celle.reduce((t, q, i) => t + w[i] * q.p.reduce((z, x, k) => z + (x - cen[k]) ** 2, 0), 0), temporale = W * R.trMv;
  const costo = celle.reduce((t, q) => t + pot * q.phi * q.h ** 3, 0), dcosto = celle.map((q) => pot * q.h ** 3);
  return { s2: R.s2, w, dphi, dp, costo, dcosto, spaziale, temporale, K, I: R.I };
}
/** Pennacchio da una sorgente puntiforme continua Q (molecole/s) in corrente uniforme U lungo x, diffusione D (soluzione esatta, pennacchio sottile [R: Csanady 1973]). → { c, dc } */
export function pennacchio(p, { Q, U, D }) {
  const [x, y, z] = p; if (x <= 0) return { c: 0, dc: [0, 0, 0] }; const r2 = y * y + z * z, c = (Q / (4 * PI * D * x)) * Math.exp((-U * r2) / (4 * D * x));
  return { c, dc: [c * (-1 / x + (U * r2) / (4 * D * x * x)), (c * -U * y) / (2 * D * x), (c * -U * z) / (2 * D * x)] };
}

// ======================================================================= UDITO: una cella con cellule ciliate e un collettore
/**
 * Forza utile e rumore di una cella, per un'onda piana di frequenza f e ampiezza di pressione P nel punto.
 * cella: { phi: quota di cellule ciliate, psiO: quota di volume di deposito denso, psiM: quota della faccia che è lamina su gas, psiC: quota di volume di gas, h }
 * Fisica: accelerazione dell'acqua/aria a = ωP/(ρc). Il corpo (sfera libera, onda lunga) si muove con β·a, β = 3ρ/(ρ+2ρ_corpo) (Landau e Lifšic, Meccanica dei fluidi §24 [R]).
 * Il deposito denso, legato ai fasci, sente F = (ρO − ρ_corpo)·V·β·a; la lamina sente F = P·A (il gas dietro non la spinge). Le due forze sono in quadratura: si sommano i quadrati.
 * Oscillatore: massa m = ρO V, rigidezza K = n Kb + (ψM A)²/C, C = V_gas/(γ P0) + (V − V_gas)/B (cedevolezza di ciò che sta dietro la lamina), attrito γ = n γb + 6π μ (h/2) (collettore nel liquido: dichiarato).
 * Rumore di forza (densità unilatera): 4 kT γ (Nyquist) + |Z|² S_r / n, con S_r rumore dei canali di un fascio riportato in spostamento: 4 τ (kT)² / (Nch p(1−p) z²), p = ½.
 * → { d2: (2E/N0) in T, F, Fi, N0, n, m, K, gamma, f0 e derivate di d2 rispetto a phi, psiO, psiM e a P }
 */
export function sentiCella(q, { f, P, T, mezzo = 'acqua', rhoCorpo = media(UDITO.rhoCorpo), fc = media(UDITO.fc), vCellula = media(UDITO.vCellula), z = media(UDITO.z), Nch = media(UDITO.Nch), tauCh = media(UDITO.tauCh) } = {}) {
  const M = mezzoDi(mezzo), { kB, T: Tk } = COSTANTI, w = 2 * PI * f, kT = kB * Tk, h = q.h, V = h ** 3, A = h * h, psiO = q.psiO ?? 0, psiM = q.psiM ?? 0, psiC = q.psiC ?? 0;
  const beta = (3 * M.rho) / (M.rho + 2 * rhoCorpo), a = (w * P) / (M.rho * M.c), ci = (UDITO.rhoO - rhoCorpo) * V * beta * (w / (M.rho * M.c)); // Fi = ci·psiO·P
  const Fi = ci * psiO * P, Fm = A * psiM * P, F2 = Fi * Fi + Fm * Fm;
  const n = (q.phi * V) / vCellula, dn = V / vCellula, gb = UDITO.Kb / (2 * PI * fc), Sr = (4 * tauCh * kT * kT) / (Nch * 0.25 * z * z);
  // dietro la lamina: gas (compressibile, Vg/(γP0)) più il resto della cella, quasi incomprimibile (V−Vg)/B: senza gas la lamina è quasi bloccata, ma con continuità
  const Vg = psiC * V, Cb = Vg / (M.gamma * M.P0) + (V - Vg) / UDITO.Bliquido, kc = (A * A) / Cb, Kc = kc * psiM * psiM;
  const m = UDITO.rhoO * V * psiO, K = n * UDITO.Kb + Kc, g = n * gb + 6 * PI * M.mu * (h / 2), X = K - m * w * w, Z2 = X * X + w * w * g * g;
  const vuoto = { d2: 0, dd: { phi: 0, psiO: 0, psiM: 0, P: 0 }, F: sqrt(F2), Fi, Fm, ci, n, m, K, gamma: g, N0: Infinity, a, beta, Z2, Sr };
  if (F2 === 0) return vuoto; // nessuna forza, nessun segnale (d2 ∝ ψ², derivata nulla in 0)
  if (!(n > 0)) { vuoto.dd.phi = (F2 * T * dn) / (Z2 * Sr); return vuoto; } // senza cellule: d2 → F2 T n / (|Z|² S_r), lineare in φ
  const N0 = 4 * kT * g + (Z2 * Sr) / n, d2 = (F2 * T) / N0;
  // derivate: d2 = F2 T / N0  →  d(d2) = T dF2/N0 − d2 dN0/N0
  const dN0 = (dK, dm, dg, dnn) => { const dZ2 = 2 * X * (dK - dm * w * w) + 2 * w * w * g * dg; return 4 * kT * dg + (dZ2 * Sr) / n - (Z2 * Sr * dnn) / (n * n); };
  const dphi = (-d2 * dN0(dn * UDITO.Kb, 0, dn * gb, dn)) / N0;
  const dpsiO = (T * 2 * Fi * ci * P) / N0 - (d2 * dN0(0, UDITO.rhoO * V, 0, 0)) / N0;
  const dpsiM = (T * 2 * Fm * A * P) / N0 - (d2 * dN0(2 * kc * psiM, 0, 0, 0)) / N0;
  return { d2, dd: { phi: dphi, psiO: dpsiO, psiM: dpsiM, P: (2 * d2) / P }, F: sqrt(F2), Fi, Fm, ci, N0, n, m, K, gamma: g, f0: m > 0 ? sqrt(K / m) / (2 * PI) : Infinity, a, beta, Z2, Sr };
}
/**
 * Informazione sulla direzione di una sorgente sonora lontana da più celle.
 * celle: [{ phi, psiO, psiM, psiC, h, p:[3], P (ampiezza di pressione nel punto, Pa), dP:[3], n?:[3] asse delle cellule ciliate (direzione in cui la massa densa le piega) }]
 * onda: { f, s:[3] direzione di propagazione (unitaria) }, o: { T, mezzo, sigmaN, frequenzaN, potenza, ... come sentiCella }
 * Tempo di arrivo t_i = t0 + s·p_i/c: peso w_i = 1 / (1/(ω² d2_i) + σN²/(n_i ν T)) (limite di Cramér–Rao per il ritardo di una sinusoide, più il tremolio di n_i fibre).
 * Asse: le celle con massa densa misurano la componente dell'accelerazione lungo n_i (ambiguità ± non contata): peso u_i = d2 della sola forza inerziale.
 * → { s2 (rad²), w, u, dphi, dpsiO, dpsiM, dp, costo, dcosto, massa (kg di deposito), gas (m³) }
 */
export function udito(celle, onda, o) {
  const M = mezzoDi(o.mezzo), T = o.T, om = 2 * PI * onda.f, sN = o.sigmaN ?? media(UDITO.sigmaN), nu = o.frequenzaN ?? media(UDITO.frequenzaN), pot = o.potenza ?? media(UDITO.potenza);
  const S = celle.map((q) => sentiCella(q, { ...o, f: onda.f, P: q.P, T, mezzo: M }));
  const W = S.map((r) => { // w = 1/(a + b), a = 1/(ω² d2), b = σN²/(n ν T)
    if (!(r.d2 > 0)) return { w: 0, dd2: 0, dn: 0 }; const A = 1 / (om * om * r.d2), B = (sN * sN) / (r.n * nu * T), w = 1 / (A + B);
    return { w, dd2: w * w * (A / r.d2), dn: w * w * (B / r.n) }; });
  const U = S.map((r, i) => (celle[i].n && r.d2 > 0 ? (r.Fi * r.Fi * T) / r.N0 : 0)); // stesso rumore, sola forza inerziale
  const R = dispersione(celle.map((q, i) => ({ w: W[i].w, x: q.p.map((x) => x / M.c), u: U[i], n: q.n })), { dir: onda.s, scala: 1, prior: o.prior ?? 1 });
  const out = { s2: R.s2, w: W.map((x) => x.w), u: U, S, dphi: [], dpsiO: [], dpsiM: [], dp: [] };
  celle.forEach((q, i) => { const r = S[i], V = q.h ** 3, dn = V / (o.vCellula ?? media(UDITO.vCellula)), dw = R.dw[i], du = R.du[i];
    const Ui = (k) => (r.d2 > 0 ? (k === 'P' ? 2 * U[i] / q.P : 0) : 0); // u ∝ Fi² ∝ P² a parità di N0 (N0 non dipende da P)
    const dU = (dFi2, dN0) => (r.d2 > 0 && q.n ? (T * dFi2) / r.N0 - (U[i] * dN0) / r.N0 : 0);
    // N0 e le sue derivate le ricava sentiCella in d2; si riusano: dN0 = (T dF2 − N0 d(d2)) / d2
    const dN0 = (dF2, dd2) => (r.d2 > 0 ? (T * dF2 - r.N0 * dd2) / r.d2 : 0);
    const ciP = r.ci * q.P, dN0phi = dN0(0, r.dd.phi), dN0O = dN0(2 * r.Fi * ciP, r.dd.psiO), dN0M = dN0(2 * r.Fm * q.h * q.h * q.P, r.dd.psiM);
    if (!(r.n > 0)) { // senza cellule: w e u crescono linearmente con φ (limite n → 0)
      const a1 = r.dd.phi, wl = a1 > 0 ? 1 / (1 / (om * om * a1) + (sN * sN) / (dn * nu * T)) : 0, ul = q.n && r.Z2 ? (r.Fi * r.Fi * T * dn) / (r.Z2 * r.Sr) : 0;
      out.dphi.push(dw * wl + du * ul); out.dpsiO.push(0); out.dpsiM.push(0); out.dp.push([0, 1, 2].map((k) => R.dx[i][k] / M.c)); return; }
    out.dphi.push(dw * (W[i].dd2 * r.dd.phi + W[i].dn * dn) + du * dU(0, dN0phi));
    out.dpsiO.push(dw * W[i].dd2 * r.dd.psiO + du * dU(2 * r.Fi * ciP, dN0O));
    out.dpsiM.push(dw * W[i].dd2 * r.dd.psiM + du * dU(0, dN0M));
    const dP = q.dP ?? [0, 0, 0], ddP = dw * W[i].dd2 * r.dd.P + du * Ui('P');
    out.dp.push([0, 1, 2].map((k) => R.dx[i][k] / M.c + ddP * dP[k])); });
  out.costo = celle.reduce((t, q) => t + pot * q.phi * q.h ** 3, 0); out.dcosto = celle.map((q) => pot * q.h ** 3);
  out.massa = celle.reduce((t, q) => t + UDITO.rhoO * (q.psiO ?? 0) * q.h ** 3, 0); out.gas = celle.reduce((t, q) => t + (q.psiC ?? 0) * q.h ** 3, 0);
  return out;
}

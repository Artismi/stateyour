// IL PAESAGGIO CHE SI FA DA SÉ: sollevamento U, fiumi che incidono (legge di potenza del flusso, E = K·A^m·S^n con n = 1,
// passo implicito di Braun e Willett 2013) e versanti che scivolano (versanti.js, Roering 1999). Fonti nel dossier 16.
// Il mare è il livello di base: sotto quota 0 non si erode e non si deposita (il delta non c'è ancora); il sollevamento
// vale ovunque. I laghi: la quota riempita (idrologia.riempi, con ε: Barnes 2014) dà i ricevitori D8; una cella in
// una conca non scava sotto il suo ricevitore.
import { scostamento } from './blocchi.js';
import { produci, SUOLI } from './suoli.js';
import { riempi, areaDinf } from './idrologia.js';
import { crolli } from './pareti.js';
import { passoVersanti, passoStabile, passoVersantiImplicito } from './versanti.js';

// INCISIONE LUNGO D∞ (dossier 20 §3): E = K·A^m·S con S la pendenza D∞ (Tarboton 1997: la faccetta più ripida delle otto,
// direzione continua r). Implicita come Braun e Willett 2013 ma lungo D∞: dal basso verso l'alto (ordine della superficie
// riempita), ogni cella va verso il punto a valle sulla sua faccetta, h_t = e1 + (e2 − e1)·tan r a distanza L = dx/cos r,
// con le quote a valle GIÀ aggiornate: h = (h0 + F·h_t)/(1 + F), F = K·A^m·dt/L. Stabile a ogni dt, non scava buche
// (h ≥ h_t). Prima versione esplicita: lenta e scavava sotto il livello di base (dichiarato). Senza deposito (G = 0).
const FAC = [[[1, 0], [1, -1]], [[0, -1], [1, -1]], [[0, -1], [-1, -1]], [[-1, 0], [-1, -1]], [[-1, 0], [-1, 1]], [[0, 1], [-1, 1]], [[0, 1], [1, 1]], [[1, 0], [1, 1]]];
function incisioneDinf(h, nx, ny, dx, dt, { K, Kc, m, A, Ac, ric, R, ordine, kw = 0 }) {
  const W = Float64Array.from(R), d2 = dx * Math.SQRT2;
  for (const k of ordine) {
    if (ric[k] < 0 || A[k] < Ac || h[k] < 0) continue; const i = k % nx, j = (k - i) / nx; if (i < 1 || j < 1 || i > nx - 2 || j > ny - 2) continue;
    const e0 = W[k]; let sm = 0, ht = e0, L = dx;
    for (const [[a1, b1], [a2, b2]] of FAC) {
      const e1 = W[(j + b1) * nx + i + a1], e2 = W[(j + b2) * nx + i + a2], s1 = (e0 - e1) / dx, s2 = (e1 - e2) / dx, r = Math.atan2(s2, s1);
      let sl, t, l; if (r < 0) { sl = s1; t = e1; l = dx; } else if (r > Math.PI / 4) { sl = (e0 - e2) / d2; t = e2; l = d2; } else { sl = Math.hypot(s1, s2); t = e1 + (e2 - e1) * Math.tan(r); l = dx / Math.cos(r); }
      if (sl > sm) { sm = sl; ht = t; L = l; }
    }
    if (sm <= 0) continue;
    const F = ((Kc ? Kc[k] : K) * Math.pow(A[k], m) * dt) / L * (kw > 0 ? Math.min(1, (kw * Math.sqrt(A[k])) / dx) : 1); W[k] = Math.max(ht, (e0 + F * ht) / (1 + F));
  }
  for (let k = 0; k < h.length; k++) if (h[k] >= 0 && ric[k] >= 0) h[k] = Math.min(h[k], W[k]); // nei laghi (h < R) il fondo non scende con la superficie
}
const LISCI = new Map();
function campoLiscio(nx, ny, dx, scala, seme) {
  const key = `${nx},${ny},${dx},${scala},${seme}`; if (LISCI.has(key)) return LISCI.get(key);
  const hs = (i, j) => { let v = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(seme, 83492791)) >>> 0; v ^= v >>> 13; v = Math.imul(v, 0x5bd1e995) >>> 0; v ^= v >>> 15; return (v / 4294967296) * 2 - 1; };
  const G = new Float64Array(nx * ny); let m = 0, q = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i * dx) / scala, y = (j * dx) / scala, i0 = Math.floor(x), j0 = Math.floor(y), fx = x - i0, fy = y - j0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const v = (hs(i0, j0) * (1 - sx) + hs(i0 + 1, j0) * sx) * (1 - sy) + (hs(i0, j0 + 1) * (1 - sx) + hs(i0 + 1, j0 + 1) * sx) * sy; G[j * nx + i] = v; m += v; q += v * v; }
  m /= nx * ny; const sd = Math.sqrt(q / (nx * ny) - m * m) || 1; for (let k = 0; k < G.length; k++) G[k] = (G[k] - m) / sd;
  LISCI.set(key, G); return G;
}
// LARGHEZZA DEL CANALE (dossier 23): il canale occupa w = kw·√A metri della cella (geometria idraulica, w ∝ Q^0,5 con Q ∝ A:
// Leopold e Maddock 1953 [a memoria]); la cella si abbassa per la frazione min(1, w/dx). Senza questo ogni cella sopra Ac è un
// canale largo dx e l'erosione dipende dalla griglia [misurato: in 0,5 Ma 46 m a 100 m, 17 a 50, 2 a 25].
// GIUNTI (dossier 21, rifatti nel 23): RETE IRREGOLARE di fratture verticali, non più una griglia (si vedeva la scacchiera).
// Due famiglie con azimut medio azimut e azimut + 80°, dispersione ±15° (normale, σ 8°); lunghezze a potenza
// N(>L) ∝ L^(−2) da Lmin = passo/3 a Lmax = 4·passo; densità tale che la spaziatura media sia ≈ passo [a memoria, DEBOLI].
// Nei corridoi (larghezza ≈ 0,6 dx): K, arretramento × (1 + fattore), Sc / (1 + fattore/2).
const GIUNTI = new Map();
export function campoGiunti(nx, ny, dx, { passo = 400, fattore = 3, seme = 7, azimut = 0.4 } = {}) {
  const key = `${nx},${ny},${dx},${passo},${fattore},${seme},${azimut}`; if (GIUNTI.has(key)) return GIUNTI.get(key);
  let s = (seme * 2654435761) >>> 0 || 1; const caso = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(caso() + 1e-12)) * Math.cos(2 * Math.PI * caso());
  const Lx = nx * dx, Ly = ny * dx, Lmin = passo / 3, Lmax = 4 * passo, J = new Float64Array(nx * ny), w = Math.max(0.6 * dx, 2);
  // lunghezza totale per area = 1/passo per famiglia; lunghezza media della potenza troncata (esponente 2 sulla cumulata)
  const Lmed = (Lmin * Lmax * Math.log(Lmax / Lmin)) / (Lmax - Lmin), M = Math.round((Lx * Ly) / passo / Lmed);
  for (let f = 0; f < 2; f++) for (let q = 0; q < M; q++) {
    const L = Lmin / (1 - caso() * (1 - Lmin / Lmax)), th = azimut + f * 1.396 + 0.14 * gauss(), cx = caso() * Lx, cy = caso() * Ly;
    const ux = Math.cos(th), uy = Math.sin(th), passi = Math.ceil(L / (0.5 * dx)), r = Math.ceil(w / dx) + 1;
    for (let p = 0; p <= passi; p++) { const x = cx + ux * (p / passi - 0.5) * L, y = cy + uy * (p / passi - 0.5) * L, i0 = Math.round(x / dx), j0 = Math.round(y / dx);
      for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const i = i0 + a, j = j0 + b; if (i < 0 || j < 0 || i >= nx || j >= ny) continue;
        const ddx = i * dx - x, ddy = j * dx - y, dn = Math.abs(-uy * ddx + ux * ddy); J[j * nx + i] = Math.max(J[j * nx + i], Math.exp(-(dn * dn) / (w * w))); } }
  }
  for (let k = 0; k < J.length; k++) J[k] = 1 + fattore * J[k];
  GIUNTI.set(key, J); return J;
}
const VIC = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// ricevitori D8 sulla superficie riempita, ordine dal basso verso l'alto, area drenata (m²). uscite: maschera degli sbocchi
// (default: bordo e mare); apporto: area drenata che entra da fuori (m², per cella: un fiume con il suo bacino a monte, §16)
// dinf = true: l'AREA drenata è quella D∞ di Tarboton 1997 (idrologia.areaDinf, dossier 9) sulla superficie riempita, che
// divide il flusso fra i due vicini dell'angolo di massima pendenza: niente valli lungo le direzioni della griglia (dossier
// 20: anisotropia 1,36 con D8 contro 1,01 del vero). I RICEVITORI dell'incisione implicita restano D8 (Braun e Willett
// vogliono un ricevitore solo): approssimazione dichiarata. Con apporto esterno si resta in D8.
export function drenaggio(h, nx, ny, dx, uscite = null, apporto = null, dinf = false) {
  const N = nx * ny, W = Float64Array.from(h);
  for (let k = 0; k < N; k++) if (W[k] < 0) W[k] = 0; // il mare è piatto al suo livello
  let usc = null; if (uscite) { usc = Uint8Array.from(uscite); for (let k = 0; k < N; k++) if (h[k] < 0) usc[k] = 1; }
  const R = riempi(W, nx, ny, true, usc);
  const ric = new Int32Array(N).fill(-1), dist = new Float64Array(N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i; if (h[k] < 0 || (usc ? usc[k] : i === 0 || j === 0 || i === nx - 1 || j === ny - 1)) continue;
    let best = 0, r = -1, d = 0;
    for (const [a, b] of VIC) { if (i + a < 0 || j + b < 0 || i + a >= nx || j + b >= ny) continue; const q = (j + b) * nx + i + a, l = Math.hypot(a, b) * dx, s = (R[k] - R[q]) / l; if (s > best) { best = s; r = q; d = l; } }
    ric[k] = r; dist[k] = d;
  }
  const ordine = Array.from({ length: N }, (_, k) => k).sort((a, b) => R[a] - R[b] || a - b);
  let A;
  if (dinf && !apporto) { const Rr = new Float64Array(N); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) Rr[j * nx + i] = R[j * nx + i]; A = areaDinf(Rr, nx, ny, dx); }
  else { A = new Float64Array(N).fill(dx * dx); if (apporto) for (let k = 0; k < N; k++) A[k] += apporto[k]; for (let t = N - 1; t >= 0; t--) { const k = ordine[t]; if (ric[k] >= 0) A[ric[k]] += A[k]; } }
  drenaggio.ultimaR = R;
  return { ric, dist, ordine, A, riempita: R };
}

// LE COSTE (Sunamura 2015, Proc. Jpn. Acad. B 91, eq. 7 e 10 [letto]): una falesia arretra di dX/dt = K_c·ρgH_f/S_c
// (S_c resistenza a compressione della roccia, H_f altezza delle onde al piede, ε ≈ 0). Qui H_f = Hs·cos²(θ) per la
// faccia che guarda il vento (stessa distribuzione direzionale di onde.js), 0 per quelle riparate; Hs dallo spettro di
// Pierson–Moskowitz (onde.js). K_c: non è nel testo letto (solo in una figura); si ricava dall'intervallo che la fonte
// riporta per le rocce tenere (S_c ≲ 5 MPa: 10⁻² – 10⁰ m/anno) — scelta dichiarata del chiamante.
// Una cella di terra che tocca il mare accumula l'arretramento; quando ha arretrato di un lato di cella scende al
// livello del mare (la roccia tolta va al mare: niente spiagge ancora). La falesia resta ripida finché i versanti
// (frane a Sc) non la smussano: la forma esce dalla gara fra onde e pendii.
const acc = new WeakMap();
function costa(h, nx, ny, dx, dt, { Kc, Sc, Hs, dirVento, rho = 1025, g = 9.81 }) {
  let A = acc.get(h); if (!A) { A = new Float64Array(nx * ny); acc.set(h, A); }
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const k = j * nx + i; if (h[k] < 0) continue;
    let nxm = 0, nym = 0; // direzione verso il mare
    for (const [a, b] of VIC) if (h[(j + b) * nx + i + a] < 0) { nxm += a; nym += b; }
    const l = Math.hypot(nxm, nym); if (!l) continue;
    // le onde vengono dal mare verso la costa: viaggiano lungo dirVento, colpiscono la faccia che guarda contro di esse
    const c = -(nxm * Math.cos(dirVento) + nym * Math.sin(dirVento)) / l, Hf = c > 0 ? Hs * c * c : 0;
    A[k] += dt * Kc * (rho * g * Hf) / Sc;
    if (A[k] >= dx) { A[k] = 0; h[k] = -0.01; }
  }
}

// un passo dt (anni). par: { K (anno⁻¹·m^(1−2m)), m, U (m/anno, numero o array), versanti: { K, Sc } o null,
// coste: { Kc (m/anno), Sc (Pa), Hs (m), dirVento } o null }
// Ac (m²): area della testata di canale. Sopra Ac il fiume incide; sotto c'è solo versante (Montgomery e Dietrich 1988,
// Nature 336; 1992, Science 255 [a memoria]: 10³–10⁵ m², minore dove il pendio è ripido). Ac = 0: ogni cella è fiume
// (com'era). versanti.implicito: passo di Douglas–Rachford linearizzato (versanti.js, prova V2) in un colpo solo.
// STRATI (dossier 17 §1.3): la roccia è a strati fissi nella roccia (si alzano con lei). strati = { spessori: [m],
// K: [moltiplicatori di K], Sc: [pendenze critiche], immersione: rad (pendenza degli strati verso +x) }. Lo strato di una
// cella si legge alla sua quota nel riferimento della roccia, h − sollevamento cumulato (tenuto qui, per h).
// DEPOSITO (Yuan, Braun, Guerit e altri 2019, JGR Earth Surface 124 [a memoria]): ∂h/∂t = U − K·A^m·S + (G/A)·Q_s, con
// Q_s il volume eroso a monte per anno; si risolve col loro schema implicito (Braun–Willett) iterato alla Gauss–Seidel,
// finché la quota cambia meno di 1e-9 m (al più 500 giri). G adimensionale; G = 0 è il modello di sola erosione (prova P1).
const SOLLEVATO = new WeakMap();
export function stratoDi(h, k, nx, dx, strati) {
  const sol = SOLLEVATO.get(h), zr = h[k] - (sol ? sol[k] : 0) + scostamento((k % nx) * dx, Math.floor(k / nx) * dx, strati); // scarto: dove sta la superficie iniziale nella pila
  const P = strati.spessori.reduce((a, b) => a + b, 0); let t = ((zr % P) + P) % P, i = 0;
  while (t >= strati.spessori[i]) { t -= strati.spessori[i]; i++; }
  // facies laterali (§14): strati.facies(i, x, y) può sostituire l'unità con un'altra alla stessa quota (eteropia)
  return strati.facies ? strati.facies(i, (k % nx + 0.5) * dx, (Math.floor(k / nx) + 0.5) * dx) : i;
}
// GHIAIONE (pareti.js, dossier 17 §1.6): ghiaione = { d: Float64Array (spessore, stato del chiamante), e, riposo, nudo }.
// Le pareti nude arretrano e il ghiaione si posa a 32°; dove il ghiaione copre la roccia (d > nudo) valgono le sue
// proprietà: K dello strato più tenero e Sc = riposo. Fiumi e versanti tolgono o posano ghiaione (prima il ghiaione, poi la
// roccia: d = max(0, d + Δh)).
const SONDA = typeof process !== 'undefined' && process.env && process.env.DEBUG_MIN === '1';
function sonda(nome, h, nx, ny) { if (!SONDA) return; let m = 1e9, km = 0; for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; if (h[k] < m) { m = h[k]; km = k; } } console.error('  ' + nome.padEnd(10), m.toFixed(1), km % nx, Math.floor(km / nx)); }
export function passoPaesaggio(h, nx, ny, dx, dt, { K, m = 0.5, U = 0, versanti = null, coste = null, Ac = 0, G = 0, strati = null, ghiaione = null, fissi = null, uscite = null, apporto = null, suolo = null, dinf = false, scVar = null, giunti = null, kw = 0, frane = false, snellezza = 0, durezza = null }) {
  // suolo = { s: spessore (m), dep: deposito cumulato (m), clima: moltiplicatore della produzione } (suoli.js, dossier 18 §3)
  // fissi: celle a quota imposta (bordo di una finestra ritagliata da un paesaggio più grande: §14)
  const N = nx * ny, uu = (k) => (typeof U === 'number' ? U : U[k]);
  for (let k = 0; k < N; k++) if (!(fissi && fissi[k])) h[k] += uu(k) * dt; // il sollevamento alza anche il fondale: le terre emergono
  let Kc = null, ScC = null;
  if (strati) {
    if (!SOLLEVATO.has(h)) SOLLEVATO.set(h, new Float64Array(N));
    const sol = SOLLEVATO.get(h); for (let k = 0; k < N; k++) sol[k] += uu(k) * dt;
    Kc = new Float64Array(N); ScC = new Float64Array(N);
    for (let k = 0; k < N; k++) { const i = stratoDi(h, k, nx, dx, strati); Kc[k] = K * strati.K[i]; ScC[k] = strati.Sc[i]; }
  }
  if (suolo && strati && strati.P0) for (let k = 0; k < N; k++) { if (h[k] < 0 || (fissi && fissi[k])) continue; const u = stratoDi(h, k, nx, dx, strati); produci(h, suolo.s, k, strati.P0[u], strati.fres[u], suolo.clima ?? 1, dt); }
  const hPrima = ghiaione ? Float64Array.from(h) : null, hPrimaS = suolo ? Float64Array.from(h) : null;
  if (ghiaione) {
    const nudo = ghiaione.nudo ?? 0.5, rip = ghiaione.riposo ?? Math.tan((32 * Math.PI) / 180), Kt = strati ? Math.max(...strati.K) : 1;
    if (!Kc) { Kc = new Float64Array(N).fill(K); ScC = new Float64Array(N).fill(versanti ? versanti.Sc : 1.25); }
    for (let k = 0; k < N; k++) if (ghiaione.d[k] > nudo) { Kc[k] = K * Kt; ScC[k] = Math.min(ScC[k], rip); }
  }
  // SOGLIA DISTRIBUITA (dossier 20 §2): Sc di ogni cella × exp(σ·g), g un campo liscio a media 0 e varianza 1 (rumore di
  // valore su una griglia di passo scVar.scala, con seme): la resistenza dell'ammasso varia nello spazio (fratture,
  // alterazione, acqua) e l'istogramma delle pendenze non si ammassa più su un tetto rigido. σ e scala DEBOLI.
  const J0 = giunti ? campoGiunti(nx, ny, dx, giunti) : null;
  // DUREZZA (dossier 23): ogni banco (spessore tb, contato dalla quota di riferimento z0) ha una durezza propria, lognormale
  // σ_b, e il banco cambia lateralmente (lenti a scala 'scala', σ_l): D = exp(σ_b·g_banco + σ_l·G). Il banco più duro
  // incide e arretra 1/D volte, e tiene pendenze D^¼ volte più ripide [forma e valori DEBOLI]. Da qui cenge, gradini e torri
  // diverse fra loro; insieme ai giunti (la fibra verticale) decide dove la roccia cede.
  let Dz = null;
  if (durezza) { const { tb = 10, sigma = 0.5, sigmaLat = 0.3, scala = 1000, seme = 5, z0 = 0 } = durezza, Gl = campoLiscio(nx, ny, dx, scala, seme + 101);
    const hb = (n) => { let v = (Math.imul(n | 0, 2654435761) ^ Math.imul(seme, 40503)) >>> 0; v ^= v >>> 15; v = Math.imul(v, 0x2c1b3c6d) >>> 0; v ^= v >>> 12; v = Math.imul(v, 0x297a2d39) >>> 0; v ^= v >>> 15; const u = (v + 0.5) / 4294967296, w = (Math.imul(v, 0x9e3779b1) >>> 0) / 4294967296 + 1e-9; return Math.sqrt(-2 * Math.log(w)) * Math.cos(2 * Math.PI * u); };
    const solD = SOLLEVATO.get(h); Dz = new Float64Array(N); for (let k = 0; k < N; k++) { const z = h[k] - (solD ? solD[k] : 0) - z0, n = Math.floor(z / tb), f = z / tb - n, a = hb(n), c = hb(n + 1), g = a + (c - a) * Math.max(0, Math.min(1, (f - 0.9) / 0.1)); Dz[k] = Math.exp(sigma * g + sigmaLat * Gl[k]); } }
  const J = J0 || Dz ? new Float64Array(N).map((_, k) => (J0 ? J0[k] : 1) / (Dz ? Dz[k] : 1)) : null; // moltiplicatore dell'arretramento
  if (J0 || Dz) { if (!Kc) { Kc = new Float64Array(N).fill(K); ScC = new Float64Array(N).fill(versanti ? versanti.Sc : 1.25); } for (let k = 0; k < N; k++) { if (Dz) { Kc[k] /= Dz[k]; ScC[k] *= Math.pow(Dz[k], 0.25); } if (!J0 || (strati && strati.tipo && strati.tipo[stratoDi(h, k, nx, dx, strati)] !== 'blocchi')) continue; Kc[k] *= J0[k]; ScC[k] /= 1 + (J0[k] - 1) / 2; } } // solo la roccia a blocchi: le tenere sono già fratturate ovunque
  if (scVar && ScC) { const G = campoLiscio(nx, ny, dx, scVar.scala, scVar.seme ?? 1); for (let k = 0; k < N; k++) ScC[k] *= Math.exp(scVar.sigma * G[k]); }
  const { ric, dist, ordine, A } = drenaggio(h, nx, ny, dx, uscite, apporto, dinf);
  const Fk = new Float64Array(N);
  for (let k = 0; k < N; k++) if (ric[k] >= 0 && A[k] >= Ac) Fk[k] = ((Kc ? Kc[k] : K) * dt * Math.pow(A[k], m)) / dist[k] * (kw > 0 ? Math.min(1, (kw * Math.sqrt(A[k])) / dx) : 1);
  const h0 = Float64Array.from(h), Qin = new Float64Array(N);
  if (dinf && G === 0) incisioneDinf(h, nx, ny, dx, dt, { K, Kc, m, A, Ac, ric, R: drenaggio.ultimaR, ordine, kw });
  else for (let it = 0; it < (G > 0 ? 500 : 1); it++) {
    if (G > 0) { // flusso di sedimento in ingresso (m³/anno) dal volume eroso a monte, dall'alto verso il basso
      Qin.fill(0);
      for (let t = ordine.length - 1; t >= 0; t--) { const k = ordine[t], r = ric[k]; if (r >= 0 && h0[k] >= 0) Qin[r] += Math.max(0, Qin[k] + ((h0[k] - h[k]) * dx * dx) / dt); }
    }
    let cambio = 0;
    for (const k of ordine) {
      const r = ric[k]; if (r < 0 || h0[k] < 0 || Fk[k] === 0) continue;
      const hr = Math.max(h[r], 0), dep = G > 0 ? (G * dt * Qin[k]) / A[k] : 0, nuovo = (h0[k] + Fk[k] * hr + dep) / (1 + Fk[k]);
      const v = h0[k] + dep > hr ? Math.max(nuovo, hr) : h0[k] + dep; cambio = Math.max(cambio, Math.abs(v - h[k])); h[k] = v;
    }
    if (cambio < 1e-9 && it > 0) break;
  }
  sonda('fiumi', h, nx, ny);
  if (coste) costa(h, nx, ny, dx, dt, coste);
  if (versanti) {
    const fisso = new Uint8Array(N); for (let k = 0; k < N; k++) if (h[k] < 0 || (fissi && fissi[k])) fisso[k] = 1;
    let Kv = null;
    if (strati && strati.tipo) { Kv = new Float64Array(N).fill(1); for (let k = 0; k < N; k++) if (strati.tipo[stratoDi(h, k, nx, dx, strati)] === 'blocchi' && !(ghiaione && ghiaione.d[k] > (ghiaione.nudo ?? 0.5))) Kv[k] = suolo ? 1 - Math.exp(-suolo.s[k] / SUOLI.h0) : 0; } // suolo: il creep muove il suolo sulla roccia dura
    if (versanti.implicito) passoVersantiImplicito(h, nx, ny, dx, dt, { ...versanti, ...(ScC ? { Sc: ScC } : {}), fisso, Kv });
    else { let t = 0; while (t < dt) { const d = Math.min(dt - t, passoStabile(h, nx, ny, dx, versanti)); passoVersanti(h, nx, ny, dx, d, { ...versanti, fisso }); t += d; } }
  }
  // FRANE (dossier 23): la roccia tenera (non a blocchi, o a blocchi sotto il ghiaione) non sta più ripida della sua Sc:
  // h[k] ≤ min sui vicini (h[q] + Sc·distanza). Proiezione esatta in ordine di quota crescente (2–3 passate: un vicino più
  // basso ha già il valore finale). Il materiale franato va al fiume, che lo porta via (colate che alimentano il canale):
  // massa NON conservata, dichiarato. Senza questo, a 10 m le argilliti restano muri (l'arretramento delle pareti, 0,1
  // mm/anno, è più lento del sollevamento).
  sonda('versanti', h, nx, ny);
  function franeTenere() {
    const B = new Uint8Array(N); if (strati && strati.tipo) for (let k = 0; k < N; k++) if (strati.tipo[stratoDi(h, k, nx, dx, strati)] === 'blocchi' && !(ghiaione && ghiaione.d[k] > (ghiaione.nudo ?? 0.5))) B[k] = 1;
    const ord = Array.from({ length: N }, (_, k) => k).sort((p, q) => h[p] - h[q]), D2 = Math.SQRT2 * dx;
    for (let pass = 0; pass < 3; pass++) { let cambi = 0;
      for (const k of ord) { if (B[k] || h[k] < 0 || (fissi && fissi[k])) continue; const i = k % nx, j = (k - i) / nx; if (i < 1 || j < 1 || i > nx - 2 || j > ny - 2) continue;
        let lim = Infinity; for (const [a, c] of VIC) { const q = (j + c) * nx + i + a, v = h[q] + ScC[k] * (a && c ? D2 : dx); if (v < lim) lim = v; }
        if (h[k] > lim + 1e-6) { if (ghiaione) ghiaione.d[k] = Math.max(0, ghiaione.d[k] - (h[k] - lim)); h[k] = lim; cambi++; } }
      if (!cambi) break; }
  }
  if (frane && ScC) franeTenere();

  sonda('frane', h, nx, ny);
  if (suolo) for (let k = 0; k < N; k++) { const dh = h[k] - hPrimaS[k]; if (h[k] < 0) { suolo.s[k] = 0; continue; } suolo.s[k] = Math.max(0, suolo.s[k] + dh); if (dh > 0) suolo.dep[k] += dh; }
  if (ghiaione) {
    const dd = ghiaione.d; for (let k = 0; k < N; k++) dd[k] = h[k] < 0 ? 0 : Math.max(0, dd[k] + h[k] - hPrima[k]);
    const fisso = new Uint8Array(N); for (let k = 0; k < N; k++) if (h[k] < 0) fisso[k] = 1;
    // roccia a blocchi: arretramento parallelo (pareti.js §15) con l'accumulatore nello stato del ghiaione
    let par = null; if (strati && strati.tipo && ghiaione.parallelo !== false) { par = new Uint8Array(N); for (let k = 0; k < N; k++) if (h[k] > 0 && strati.tipo[stratoDi(h, k, nx, dx, strati)] === 'blocchi') par[k] = 1; ghiaione.A ??= new Float64Array(N); }
    if (ghiaione.crolli !== false) {
      crolli(h, dd, nx, ny, dx, dt, { ...ghiaione, fisso, parallelo: par, A: par ? ghiaione.A : null, eMolt: J, snellezza });
      // crolli a cascata (dossier 23): un crollo lascia colonne nuove senza appoggio accanto; nello stesso passo si ripete
      // solo la prova di stabilità (e = 0: niente arretramento in più) finché nulla cade (al più 6 volte)
      if (snellezza > 0) for (let r = 0; r < 6; r++) if (!(crolli(h, dd, nx, ny, dx, dt, { ...ghiaione, e: 0, fisso, parallelo: par, A: par ? ghiaione.A : null, eMolt: J, snellezza }) > 0)) break;
      if (frane && ScC) franeTenere();
    } // false: le pareti le fa blocchi.js
  }
  sonda('pareti', h, nx, ny);
  return h;
}

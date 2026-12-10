// IL PAESAGGIO CHE SI FA DA SÉ: sollevamento U, fiumi che incidono (legge di potenza del flusso, E = K·A^m·S^n con n = 1,
// passo implicito di Braun e Willett 2013) e versanti che scivolano (versanti.js, Roering 1999). Fonti nel dossier 16.
// Il mare è il livello di base: sotto quota 0 non si erode e non si deposita (il delta non c'è ancora); il sollevamento
// vale ovunque. I laghi: la quota riempita (idrologia.riempi, con ε: Barnes 2014) dà i ricevitori D8; una cella in
// una conca non scava sotto il suo ricevitore.
import { scostamento } from './blocchi.js';
import { produci, SUOLI } from './suoli.js';
import { riempi } from './idrologia.js';
import { crolli } from './pareti.js';
import { passoVersanti, passoStabile, passoVersantiImplicito } from './versanti.js';

const VIC = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// ricevitori D8 sulla superficie riempita, ordine dal basso verso l'alto, area drenata (m²). uscite: maschera degli sbocchi
// (default: bordo e mare); apporto: area drenata che entra da fuori (m², per cella: un fiume con il suo bacino a monte, §16)
export function drenaggio(h, nx, ny, dx, uscite = null, apporto = null) {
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
  const A = new Float64Array(N).fill(dx * dx); if (apporto) for (let k = 0; k < N; k++) A[k] += apporto[k];
  for (let t = N - 1; t >= 0; t--) { const k = ordine[t]; if (ric[k] >= 0) A[ric[k]] += A[k]; }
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
export function passoPaesaggio(h, nx, ny, dx, dt, { K, m = 0.5, U = 0, versanti = null, coste = null, Ac = 0, G = 0, strati = null, ghiaione = null, fissi = null, uscite = null, apporto = null, suolo = null }) {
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
  const { ric, dist, ordine, A } = drenaggio(h, nx, ny, dx, uscite, apporto);
  const Fk = new Float64Array(N);
  for (let k = 0; k < N; k++) if (ric[k] >= 0 && A[k] >= Ac) Fk[k] = ((Kc ? Kc[k] : K) * dt * Math.pow(A[k], m)) / dist[k];
  const h0 = Float64Array.from(h), Qin = new Float64Array(N);
  for (let it = 0; it < (G > 0 ? 500 : 1); it++) {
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
  if (coste) costa(h, nx, ny, dx, dt, coste);
  if (versanti) {
    const fisso = new Uint8Array(N); for (let k = 0; k < N; k++) if (h[k] < 0 || (fissi && fissi[k])) fisso[k] = 1;
    let Kv = null;
    if (strati && strati.tipo) { Kv = new Float64Array(N).fill(1); for (let k = 0; k < N; k++) if (strati.tipo[stratoDi(h, k, nx, dx, strati)] === 'blocchi' && !(ghiaione && ghiaione.d[k] > (ghiaione.nudo ?? 0.5))) Kv[k] = suolo ? 1 - Math.exp(-suolo.s[k] / SUOLI.h0) : 0; } // suolo: il creep muove il suolo sulla roccia dura
    if (versanti.implicito) passoVersantiImplicito(h, nx, ny, dx, dt, { ...versanti, ...(ScC ? { Sc: ScC } : {}), fisso, Kv });
    else { let t = 0; while (t < dt) { const d = Math.min(dt - t, passoStabile(h, nx, ny, dx, versanti)); passoVersanti(h, nx, ny, dx, d, { ...versanti, fisso }); t += d; } }
  }
  if (suolo) for (let k = 0; k < N; k++) { const dh = h[k] - hPrimaS[k]; if (h[k] < 0) { suolo.s[k] = 0; continue; } suolo.s[k] = Math.max(0, suolo.s[k] + dh); if (dh > 0) suolo.dep[k] += dh; }
  if (ghiaione) {
    const dd = ghiaione.d; for (let k = 0; k < N; k++) dd[k] = h[k] < 0 ? 0 : Math.max(0, dd[k] + h[k] - hPrima[k]);
    const fisso = new Uint8Array(N); for (let k = 0; k < N; k++) if (h[k] < 0) fisso[k] = 1;
    // roccia a blocchi: arretramento parallelo (pareti.js §15) con l'accumulatore nello stato del ghiaione
    let par = null; if (strati && strati.tipo && ghiaione.parallelo !== false) { par = new Uint8Array(N); for (let k = 0; k < N; k++) if (h[k] > 0 && strati.tipo[stratoDi(h, k, nx, dx, strati)] === 'blocchi') par[k] = 1; ghiaione.A ??= new Float64Array(N); }
    if (ghiaione.crolli !== false) crolli(h, dd, nx, ny, dx, dt, { ...ghiaione, fisso, parallelo: par, A: par ? ghiaione.A : null }); // false: le pareti le fa blocchi.js
  }
  return h;
}

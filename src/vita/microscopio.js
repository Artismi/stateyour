// microscopio.js — LA SEZIONE AL MICROSCOPIO OTTICO (prototipo 22g, primo passo). Dossier: research_notes/Vita/22_cellule_specializzate.md § 9.
//
// Che cosa vede davvero chi guarda un muscolo al microscopio: una FETTA sottile (spessore t, di norma 5 µm) colorata con
// ematossilina ed eosina, attraversata dalla luce in campo chiaro. Si simula la catena fisica, nell'ordine:
//  1. MATERIA: la sezione di istologia.js (fibre, interstizio, capillari, nuclei; da vicino miofibrille e mitocondri);
//  2. COLORAZIONE: ogni struttura lega i due coloranti in quantità propria (densità ottica per µm di cammino, [LIBERO]:
//     tarate perché le densità tipiche stiano fra 0,2 e 1, come nei vetrini; dichiarato). Il cammino nella fetta è
//     integrato: per i prismi lungo z è t, per gli ellissoidi (nuclei, mitocondri, globuli rossi) la corda dentro [0, t];
//  3. ASSORBIMENTO SPETTRALE: Beer–Lambert lunghezza d'onda per lunghezza d'onda, T(λ) = 10^(−Σ_s D_s·ε_s(λ)), con gli
//     spettri dei coloranti legati al tessuto (forme a campana sui massimi noti, [R]: eosina Y legata ≈525 nm con spalla a
//     ≈495; emallume di alluminio sulla cromatina ≈585 nm, largo). Luce dell'illuminatore: corpo nero a 3200 K (alogena),
//     bilanciata sul vetro vuoto. Colore: funzioni colorimetriche CIE 1931 (forma analitica a lobi di Wyman, Sloan e
//     Shirley 2013, JCGT 2(2)) → XYZ → sRGB. (Prima versione: vettori RGB di Ruifrok e Johnston 2001: servono a
//     SEPARARE i coloranti in una foto, non a ricostruirne il colore; davano un magenta falso. Scartati.);
//  4. OTTICA: la PSF dell'obiettivo come gaussiana σ = 0,21·λ/NA (Zhang, Zerubia e Olivo-Marin 2007, Appl. Opt. 46, 1819)
//     [R]; i dettagli sotto la risoluzione si fondono da soli (regola 2: la vista lontana è la media di quella vicina).
//     Sopra 0,6 µm per pixel la fibra si dipinge con la sua composizione media, sopra 0,15 µm i mitocondri (stessa media delle parti, esatta);
//  5. CAMERA: integrazione sul pixel (sottocampionamento), rumore di conteggio (pozzo pieno [LIBERO]), vignettatura
//     [LIBERO], bianco sul vetro vuoto, codifica sRGB.
// Funzione pura di indirizzo, campo e strumento (regola 4); il rumore viene dalla serie dell'indirizzo.
import { sezioneMuscolo, internoFibra, hashU, seme, CATALOGO } from './istologia.js';

// spettri di assorbimento normalizzati al massimo: somme di campane { μ, σ (nm), peso } [R, forme dichiarate]
export const SPETTRI = Object.freeze({ E: [{ mu: 528, s: 21, w: 1 }, { mu: 497, s: 18, w: 0.45 }, { mu: 460, s: 25, w: 0.08 }], H: [{ mu: 565, s: 38, w: 1 }, { mu: 610, s: 22, w: 0.25 }, { mu: 500, s: 30, w: 0.3 }] });
const LAMBDA = Array.from({ length: 31 }, (_, i) => 400 + 10 * i);
const g2 = (l, m, a, b) => { const t = (l - m) / (l < m ? a : b); return Math.exp(-0.5 * t * t); };
const CMF = LAMBDA.map((l) => [1.056 * g2(l, 599.8, 37.9, 31.0) + 0.362 * g2(l, 442.0, 16.0, 26.7) - 0.065 * g2(l, 501.1, 20.4, 26.2),
  0.821 * g2(l, 568.8, 46.9, 40.5) + 0.286 * g2(l, 530.9, 16.3, 31.1), 1.217 * g2(l, 437.0, 11.8, 36.0) + 0.681 * g2(l, 459.0, 26.0, 13.8)]); // Wyman et al. 2013
const planck = (l, T) => 1 / (l ** 5 * (Math.exp(1.4388e7 / (l * T)) - 1)); // nm, K (forma relativa)
const eps = (sp, l) => sp.reduce((t, b) => t + b.w * Math.exp(-0.5 * ((l - b.mu) / b.s) ** 2), 0);
const XYZ_RGB = [[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.204, 1.057]], D65 = [0.95047, 1, 1.08883];
/** Tabella (D_E, D_H) → RGB lineare, con il bianco del vetro vuoto = (1, 1, 1) (adattamento diagonale in XYZ, dichiarato). */
const TAB = 128, DMAX = 3, LUT = (() => {
  const S = LAMBDA.map((l) => planck(l, 3200)), EE = LAMBDA.map((l) => eps(SPETTRI.E, l)), EH = LAMBDA.map((l) => eps(SPETTRI.H, l));
  const xyz = (dE, dH) => { const o = [0, 0, 0]; LAMBDA.forEach((l, i) => { const T = Math.pow(10, -(dE * EE[i] + dH * EH[i])); for (let c = 0; c < 3; c++) o[c] += S[i] * T * CMF[i][c]; }); return o; };
  const w = xyz(0, 0), out = new Float32Array(TAB * TAB * 3);
  for (let i = 0; i < TAB; i++) for (let j = 0; j < TAB; j++) { const v = xyz((i / (TAB - 1)) * DMAX, (j / (TAB - 1)) * DMAX).map((x, c) => (x / w[c]) * D65[c]);
    for (let c = 0; c < 3; c++) out[(i * TAB + j) * 3 + c] = XYZ_RGB[c][0] * v[0] + XYZ_RGB[c][1] * v[1] + XYZ_RGB[c][2] * v[2]; }
  return out; })();
const rgbLineare = (dE, dH, o) => { const x = Math.min(TAB - 1.001, (Math.max(0, dE) / DMAX) * (TAB - 1)), y = Math.min(TAB - 1.001, (Math.max(0, dH) / DMAX) * (TAB - 1)), i = x | 0, j = y | 0, fx = x - i, fy = y - j;
  for (let c = 0; c < 3; c++) { const a = LUT[(i * TAB + j) * 3 + c], b = LUT[((i + 1) * TAB + j) * 3 + c], d = LUT[(i * TAB + j + 1) * 3 + c], e = LUT[((i + 1) * TAB + j + 1) * 3 + c];
    o[c] = (1 - fx) * ((1 - fy) * a + fy * d) + fx * ((1 - fy) * b + fy * e); } return o; };
const srgb = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
// densità ottica per µm di cammino [LIBERO, dichiarato]: { E, H }
export const LEGAME = Object.freeze({
  miofibrilla: { E: 0.17, H: 0.016 }, mitocondrio: { E: 0.2, H: 0.025 }, sarcoplasma: { E: 0.12, H: 0.012 },
  endomisio: { E: 0.05, H: 0.01 }, perimisio: { E: 0.085, H: 0.012 }, nucleo: { E: 0.04, H: 0.3 },
  endotelio: { E: 0.08, H: 0.02 }, globulo: { E: 0.3, H: 0.01 },
});
export const OBIETTIVI = Object.freeze({ '10×': { NA: 0.25 }, '20×': { NA: 0.4 }, '40×': { NA: 0.65 }, '63× olio': { NA: 1.4, n: 1.515 }, '100× olio': { NA: 1.3, n: 1.515 } });
export const COMPONENTI = Object.freeze(['endomisio', 'perimisio', 'miofibrilla', 'mitocondrio', 'sarcoplasma', 'nucleo', 'endotelio', 'globulo']);
export const POZZO = 12000; // elettroni a fondo scala [LIBERO]
export const VIGNETTA = 0.08; // caduta di luce agli angoli [LIBERO]
export const P_NUCLEO_ENDOTELIO = 0.3; // capillari con un nucleo endoteliale nella fetta [R: 25–40%, da rileggere]
export const P_COLLASSO = 0.6; // capillari col lume collassato (fissazione per immersione, come in una biopsia) [LIBERO]
export const P_GLOBULO = 0.45; // capillari con un globulo rosso nella fetta, solo con `pigmento` (sangue con emoglobina) [LIBERO]

/** Rumore di valore liscio a più ottave (0…1), dalla serie con nome: trame organiche (fasci di collagene, cromatina,
 *  contorni). x, y in µm; scala in µm. */
function trama(sv, x, y, scala, ottave = 3) {
  let a = 0.5, v = 0, n = 0; for (let o = 0; o < ottave; o++) {
    const X = x / scala, Y = y / scala, i = Math.floor(X), j = Math.floor(Y), fx = X - i, fy = Y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const h = (di, dj) => hashU(sv, i + di, j + dj, o);
    v += a * ((h(0, 0) * (1 - ux) + h(1, 0) * ux) * (1 - uy) + (h(0, 1) * (1 - ux) + h(1, 1) * ux) * uy); n += a; a *= 0.5; scala /= 2.1; }
  return v / n;
}
/** Disegna un poligono convesso o no in una griglia (scanline, regola pari–dispari): f(indice) per ogni pixel coperto. */
function riempi(P, W, H, f) {
  let y0 = Infinity, y1 = -Infinity; for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let y = Math.max(0, Math.ceil(y0 - 0.5)); y <= Math.min(H - 1, Math.floor(y1 - 0.5)); y++) {
    const yc = y + 0.5, xs = [];
    for (let k = 0, n = P.length; k < n; k++) { const a = P[k], b = P[(k + 1) % n]; if ((a[1] > yc) !== (b[1] > yc)) xs.push(a[0] + ((yc - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); }
    xs.sort((u, v) => u - v);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x <= Math.min(W - 1, Math.floor(xs[k + 1] - 0.5)); x++) f(y * W + x);
  }
}
/** Ellissoide con un asse lungo z: per ogni pixel del suo contorno, la corda dentro la fetta [0, t]. Asse u (2D) del semiasse a. */
function ellissoide(cx, cy, z, a, b, c, u, t, W, H, f, za = 0, bordo = null) { // finestra in z: [za, t]; bordo(x, y): irregolarità del contorno
  const R = Math.max(a, b), [ux, uy] = u;
  for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(H - 1, Math.ceil(cy + R)); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(W - 1, Math.ceil(cx + R)); x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, p = dx * ux + dy * uy, q = -dx * uy + dy * ux, r = 1 - (p * p) / (a * a) - (q * q) / (b * b) + (bordo ? bordo(x, y) : 0); if (r <= 0) continue;
    const hz = c * Math.sqrt(r), L = Math.min(t, z + hz) - Math.max(za, z - hz); if (L > 0) f(y * W + x, L);
  }
}
function sfoca(B, W, H, s) { // gaussiana separabile di scarto s pixel
  if (!(s > 0.05)) return B; const r = Math.ceil(3 * s), k = []; let S = 0; for (let i = -r; i <= r; i++) { const v = Math.exp((-i * i) / (2 * s * s)); k.push(v); S += v; } for (let i = 0; i < k.length; i++) k[i] /= S;
  const T = new Float32Array(B.length), O = new Float32Array(B.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -r; i <= r; i++) v += k[i + r] * B[y * W + Math.min(W - 1, Math.max(0, x + i))]; T[y * W + x] = v; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -r; i <= r; i++) v += k[i + r] * T[Math.min(H - 1, Math.max(0, y + i)) * W + x]; O[y * W + x] = v; }
  return O;
}

/**
 * Un campo del microscopio. centro (m) nel piano della sezione; larghezza×altezza in pixel; pixel (m al campione);
 * obiettivo: { NA }; spessore della fetta (m); pigmento: il sangue ha emoglobina (globuli rossi nei capillari).
 * → { rgba: Uint8ClampedArray, larghezza, altezza, risoluzione (m, 0,61λ/NA), dettaglio (bool) }
 */
export function campo({ indirizzo, progetto, a, b, centro = [0, 0], larghezza = 800, altezza = 600, pixel = 0.25e-6, obiettivo = OBIETTIVI['40×'], spessore = 5e-6, lambda = 550e-9, pigmento = false, fluorescenza = null }) {
  if (fluorescenza) lambda = Math.min(...fluorescenza.canali.map((c) => c.em)) * 1e-9; // la PSF più stretta decide il campionamento
  const sigma = (0.21 * lambda) / obiettivo.NA / (fluorescenza ? Math.SQRT2 : 1), ss = Math.max(1, Math.ceil(pixel / (sigma / 1.2))), q = pixel / ss; // sottocampionamento: almeno 1,2 campioni per σ
  const W = larghezza * ss, H = altezza * ss, X0 = centro[0] - (larghezza * pixel) / 2, Y0 = centro[1] - (altezza * pixel) / 2, mg = 20e-6;
  const S = sezioneMuscolo({ indirizzo, progetto, a, b, finestra: [X0 - mg - progetto.h, Y0 - mg - progetto.h, X0 + larghezza * pixel + mg + progetto.h, Y0 + altezza * pixel + mg + progetto.h] });
  const px = ([x, y]) => [(x - X0) / q, (y - Y0) / q], um = 1e-6 / q; // um: pixel per µm
  // finestra in z: tutta la fetta in campo chiaro; la sezione ottica del confocale al centro della fetta
  const dz = fluorescenza ? sezioneOttica(obiettivo, fluorescenza) : spessore * 1e6, za = (spessore * 1e6 - dz) / 2, t = za + dz;
  const C = COMPONENTI.map(() => new Float32Array(W * H)); // cammino (µm) di ogni componente in ogni pixel
  const iC = Object.fromEntries(COMPONENTI.map((n, i) => [n, i]));
  const dentro = (x, y) => (x * x) / (a * a) + (y * y) / (b * b) <= 1, dettaglio = pixel <= 0.6e-6, mitoVisibili = pixel <= 0.15e-6, sv = seme(indirizzo, 'microscopio/colorazione');
  const dip = (k, v) => { for (let i = 0; i < C.length; i++) C[i][k] = v[i] ?? 0; }, add = (k, n, L) => { C[iC[n]][k] += L; };
  const sola = (n, L) => { const v = []; v[iC[n]] = L; return v; };
  // 1. il tessuto: interstizio (endomisio) dove c'è muscolo, perimisio lungo i confini fra fascicoli
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dentro(X0 + (x + 0.5) * q, Y0 + (y + 0.5) * q)) dip(y * W + x, sola('endomisio', dz));
  for (const f of S.fibre) for (const e of f.perimisio) { const A = f.cella[e], B = f.cella[(e + 1) % f.cella.length], Cs = f.sito; // il triangolo sito–lato copre metà del perimisio di quel lato
    riempi([A, B, Cs].map(px), W, H, (k) => { if (C[iC.endomisio][k] > 0) dip(k, sola('perimisio', dz)); }); }
  // 2. le fibre: composizione media sotto la risoluzione, struttura sopra
  const sn = seme(indirizzo, 'microscopio/cromatina');
  for (const f of S.fibre) {
    const P = f.poligono.map(px), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); if (Math.max(...xs) < 0 || Math.min(...xs) > W || Math.max(...ys) < 0 || Math.min(...ys) > H) continue;
    const g = 1 + 0.12 * (hashU(sv, f.id & 0xfffff, f.id / 1048576 | 0) - 0.5); // variabilità della colorazione fra fibre (tipi di fibra non ancora modellati) [LIBERO]
    const In = internoFibra({ indirizzo, fibra: f, progetto, z0: -8e-6, z1: spessore + 8e-6, soloNuclei: !dettaglio, senzaMitocondri: !mitoVisibili });
    if (!dettaglio) { const fm = In.attese.miofibrille, fv = progetto.VvMito, fs = 1 - fm - fv; const v = []; v[iC.miofibrilla] = g * dz * fm; v[iC.mitocondrio] = g * dz * fv; v[iC.sarcoplasma] = g * dz * fs; riempi(P, W, H, (k) => dip(k, v)); }
    else {
      const fv = mitoVisibili ? 0 : progetto.VvMito / (1 - In.attese.miofibrille), vb = [], vm = sola('miofibrilla', g * dz); // mitocondri sotto la risoluzione: nella media del fondo
      vb[iC.sarcoplasma] = g * dz * (1 - fv); vb[iC.mitocondrio] = g * dz * fv; riempi(P, W, H, (k) => dip(k, vb));
      const r0 = In.raggioMiofibrilla * 1e6 * um; // miofibrille: prismi lungo z, cammino t
      const sj = seme(indirizzo, `microscopio/miofibrille/${f.id}`); // campi di Cohnheim irregolari: posizione ±0,12 µm, raggio con E[r²] invariato [forma, LIBERO]
      for (const [im, m] of In.miofibrille.entries()) { const [cx0, cy0] = px(m), cx = cx0 + (hashU(sj, im, 1) - 0.5) * 0.24 * um, cy = cy0 + (hashU(sj, im, 2) - 0.5) * 0.24 * um, r = r0 * Math.sqrt(1 + 0.6 * (hashU(sj, im, 3) - 0.5)); for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, Math.ceil(cy + r)); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, Math.ceil(cx + r)); x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) dip(y * W + x, vm); }
      for (const m of In.mitocondri) { const [cx, cy] = px(m.p); ellissoide(cx, cy, m.p[2] * 1e6, m.semiassi[0] * 1e6 * um, m.semiassi[1] * 1e6 * um, m.semiassi[2] * 1e6, [1, 0], t, W, H, (k, L) => { add(k, 'mitocondrio', g * L); add(k, 'sarcoplasma', -g * L); }, za); }
    }
    for (const n of In.nuclei) { const [cx, cy] = px(n.p), [sz, sr] = n.semiassi; // nucleo appiattito contro il sarcolemma: lungo z sz, lungo il bordo 1,6·sr, verso il centro sr
      ellissoide(cx, cy, n.p[2] * 1e6, 1.6 * sr * 1e6 * um, sr * 1e6 * um, sz * 1e6, n.tangente, t, W, H, (k, L) => { const x = k % W, y = (k / W) | 0, cr = 0.45 + 1.1 * trama(sn, x / um, y / um, 0.5, 3); add(k, 'nucleo', L * cr); add(k, 'sarcoplasma', -L); }, za, (x, y) => 0.35 * (trama(sn, x / um + 50, y / um, 1.5, 2) - 0.5)); }
  }
  // 3. i capillari: lume vuoto, parete d'endotelio, a volte un nucleo endoteliale; col pigmento a volte un globulo rosso
  const rc = CATALOGO.capillare.raggio * 1e6 * um, pe = 0.35 * um, sc = seme(indirizzo, 'microscopio/capillari');
  for (const c of S.capillari) {
    const [cx, cy] = px(c.p), aperto = hashU(sc, c.chiave.length, Number(c.chiave.split(',')[0]) | 0, 9) >= P_COLLASSO; if (cx < -3 * rc || cx > W + 3 * rc || cy < -3 * rc || cy > H + 3 * rc) continue; const h = c.chiave.split(',').map(Number), u = (j) => hashU(sc ^ (h[0] | 0), h[1] | 0, h[2] | 0, j);
    for (let y = Math.max(0, Math.floor(cy - rc - pe)); y <= Math.min(H - 1, Math.ceil(cy + rc + pe)); y++) for (let x = Math.max(0, Math.floor(cx - rc - pe)); x <= Math.min(W - 1, Math.ceil(cx + rc + pe)); x++) {
      const dx0 = x + 0.5 - cx, dy0 = y + 0.5 - cy, an = Math.atan2(dy0, dx0), el = 1 + 0.35 * u(5) * Math.cos(2 * (an - 6.283 * u(6))), d = Math.hypot(dx0, dy0) / (el * (1 + 0.12 * Math.sin(3 * an + 6.283 * u(7)) + 0.06 * Math.sin(5 * an + 6.283 * u(8)))), rl = aperto ? rc : 0.3 * rc; /* lume ovale e irregolare [forma, LIBERO] */ if (d <= rl) dip(y * W + x, []); else if (d <= rl + pe * (aperto ? 1 : 2.5)) dip(y * W + x, sola('endotelio', dz)); }
    if (u(1) < P_NUCLEO_ENDOTELIO) { const ang = 2 * Math.PI * u(2), ex = Math.cos(ang), ey = Math.sin(ang);
      ellissoide(cx + ex * rc, cy + ey * rc, spessore * 1e6 / 2, 2.2 * um, 0.7 * um, 4, [-ey, ex], t, W, H, (k, L) => add(k, 'nucleo', L), za); }
    if (pigmento && aperto && u(3) < P_GLOBULO) { const z = spessore * 1e6 * u(4); ellissoide(cx, cy, z, 0.92 * rc, 0.92 * rc, 1.2, [1, 0], t, W, H, (k, L) => add(k, 'globulo', L), za); }
  }
  // trame organiche: fasci di collagene nell'interstizio (densità × 0,3…1,7) [forma dichiarata, LIBERO]
  { const st = seme(indirizzo, 'microscopio/collagene'), ie = iC.endomisio, ip = iC.perimisio;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x; if (!C[ie][k] && !C[ip][k]) continue;
      const X = (X0 + (x + 0.5) * q) * 1e6, Y = (Y0 + (y + 0.5) * q) * 1e6, m = 0.3 + 1.4 * trama(st, X + 0.6 * Y, Y - 0.3 * X, 2.5, 4); C[ie][k] *= m; C[ip][k] *= m; } }
  if (fluorescenza) return confocale({ C, W, H, ss, q, larghezza, altezza, obiettivo, fluorescenza, indirizzo, dettaglio, dz });
  // 4. ottica, 5. camera
  const DE = new Float32Array(W * H), DH = new Float32Array(W * H);
  for (const [i, n] of COMPONENTI.entries()) { const l = LEGAME[n]; for (let k = 0; k < W * H; k++) if (C[i][k]) { DE[k] += l.E * C[i][k]; DH[k] += l.H * C[i][k]; } }
  const sE = sfoca(DE, W, H, sigma / q), sH = sfoca(DH, W, H, sigma / q), rgba = new Uint8ClampedArray(larghezza * altezza * 4), lin = [0, 0, 0], sr = seme(indirizzo, 'microscopio/rumore');
  for (let y = 0; y < altezza; y++) for (let x = 0; x < larghezza; x++) {
    let e = 0, hh = 0; for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) { const k = (y * ss + j) * W + x * ss + i; e += sE[k]; hh += sH[k]; } e /= ss * ss; hh /= ss * ss;
    const rx = (x / larghezza - 0.5) * 2, ry = (y / altezza - 0.5) * 2, v = 1 - (VIGNETTA * (rx * rx + ry * ry)) / 2;
    rgbLineare(e, hh, lin);
    for (let c = 0; c < 3; c++) { const n = POZZO * v * Math.max(0, lin[c]), u1 = hashU(sr, x, y, c), u2 = hashU(sr, x, y, c + 3);
      const z = Math.sqrt(-2 * Math.log(1 - u1)) * Math.cos(2 * Math.PI * u2); rgba[(y * larghezza + x) * 4 + c] = 255 * srgb(Math.min(1, Math.max(0, n + z * Math.sqrt(n)) / POZZO)); }
    rgba[(y * larghezza + x) * 4 + 3] = 255;
  }
  return { rgba, larghezza, altezza, risoluzione: (0.61 * lambda) / obiettivo.NA, dettaglio, sottocampioni: ss };
}

// ---------------------------------------------------------------- fluorescenza confocale
// Immunofluorescenza su sezione criostatica: ogni marcatore si lega a una componente; la luce emessa è proporzionale alla
// quantità di fluoroforo nella sezione ottica. Marcature [R per il bersaglio, LIBERO per le quantità relative]:
//  DAPI → DNA dei nuclei (em ≈461 nm); falloidina-Alexa 568 → actina F (miofibrille; un po' sotto il sarcolemma e nell'endotelio,
//  em ≈603 nm); anti-TOM20-Alexa 488 → membrana esterna dei mitocondri (em ≈519 nm). Autofluorescenza debole del collagene
//  (perimisio) e dei globuli rossi nel verde [R: qualitativo].
export const MARCATURE = Object.freeze({
  canali: [
    { nome: 'DAPI (DNA)', em: 461, tinta: [0.25, 0.35, 1], legame: { nucleo: 0.55 } },
    { nome: 'TOM20 (mitocondri)', em: 519, tinta: [0.15, 1, 0.2], legame: { mitocondrio: 1, perimisio: 0.06, endomisio: 0.03, globulo: 0.25, sarcoplasma: 0.02 } },
    { nome: 'falloidina (actina F)', em: 603, tinta: [1, 0.12, 0.08], legame: { miofibrilla: 0.3, sarcoplasma: 0.05, endotelio: 0.8 } },
  ],
  fotoni: 300, // fotoni al massimo per pixel e canale: media di più scansioni, come nelle immagini pubblicate [LIBERO]
  fondo: 0.6, // fotoni di fondo (luce diffusa, corrente di buio) [LIBERO]
  foro: 1, // diametro del foro in unità di Airy
});
/** Spessore della sezione ottica (µm, FWHM assiale) di un confocale col foro di ≈1 unità di Airy:
 *  0,88·λ_em / (n − √(n² − NA²)) (Wilson; manuale di Pawley) [R]. Il canale più rosso decide. */
export function sezioneOttica(obiettivo, fl) {
  const n = obiettivo.n ?? 1, l = Math.max(...fl.canali.map((c) => c.em)) * 1e-3;
  return (0.88 * l) / (n - Math.sqrt(Math.max(1e-6, n * n - obiettivo.NA ** 2)));
}
function confocale({ C, W, H, ss, q, larghezza, altezza, obiettivo, fluorescenza: fl, indirizzo, dettaglio, dz }) {
  const rgba = new Uint8ClampedArray(larghezza * altezza * 4), sr = seme(indirizzo, 'microscopio/fotoni'), lin = new Float32Array(larghezza * altezza * 3);
  // normalizzazione: il massimo atteso di ogni canale è il legame più forte × la sezione ottica
  for (const [ic, ca] of fl.canali.entries()) {
    const F = new Float32Array(W * H); let mx = 0;
    for (const [i, n] of COMPONENTI.entries()) { const w = ca.legame[n] ?? 0; if (!w) continue; for (let k = 0; k < W * H; k++) F[k] += w * C[i][k]; }
    mx = dz; // fondo scala: un legame unitario per tutta la sezione ottica
    const sigma = (0.21 * ca.em * 1e-9) / obiettivo.NA / Math.SQRT2, S = sfoca(F, W, H, sigma / q);
    for (let y = 0; y < altezza; y++) for (let x = 0; x < larghezza; x++) {
      let e = 0; for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) e += S[(y * ss + j) * W + x * ss + i]; e /= ss * ss;
      const n = fl.fondo + fl.fotoni * Math.max(0, e) / mx, u1 = hashU(sr, x, y, ic), u2 = hashU(sr, x, y, ic + 7);
      // conteggio di Poisson (per n piccoli, inversione esatta; sopra 30, approssimazione normale)
      let k = 0; if (n < 30) { let p = Math.exp(-n), c = p; while (u1 > c && k < 200) { k++; p *= n / k; c += p; } } else k = Math.max(0, Math.round(n + Math.sqrt(-2 * Math.log(1 - u1)) * Math.cos(2 * Math.PI * u2) * Math.sqrt(n)));
      const v = Math.max(0, k - fl.fondo) / fl.fotoni; for (let c = 0; c < 3; c++) lin[(y * larghezza + x) * 3 + c] += ca.tinta[c] * v;
    }
  }
  for (let k = 0; k < larghezza * altezza; k++) { for (let c = 0; c < 3; c++) rgba[k * 4 + c] = 255 * srgb(Math.min(1, lin[k * 3 + c])); rgba[k * 4 + 3] = 255; }
  return { rgba, larghezza, altezza, risoluzione: (0.51 * Math.min(...fl.canali.map((c) => c.em)) * 1e-9) / obiettivo.NA, sezioneOttica: dz, dettaglio, sottocampioni: ss };
}

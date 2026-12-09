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
export const OBIETTIVI = Object.freeze({ '10×': { NA: 0.25 }, '20×': { NA: 0.4 }, '40×': { NA: 0.65 }, '100× olio': { NA: 1.3 } });
export const POZZO = 12000; // elettroni a fondo scala [LIBERO]
export const VIGNETTA = 0.08; // caduta di luce agli angoli [LIBERO]
export const P_NUCLEO_ENDOTELIO = 0.3; // capillari con un nucleo endoteliale nella fetta [R: 25–40%, da rileggere]
export const P_COLLASSO = 0.6; // capillari col lume collassato (fissazione per immersione, come in una biopsia) [LIBERO]
export const P_GLOBULO = 0.45; // capillari con un globulo rosso nella fetta, solo con `pigmento` (sangue con emoglobina) [LIBERO]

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
function ellissoide(cx, cy, z, a, b, c, u, t, W, H, f) {
  const R = Math.max(a, b), [ux, uy] = u;
  for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(H - 1, Math.ceil(cy + R)); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(W - 1, Math.ceil(cx + R)); x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, p = dx * ux + dy * uy, q = -dx * uy + dy * ux, r = 1 - (p * p) / (a * a) - (q * q) / (b * b); if (r <= 0) continue;
    const hz = c * Math.sqrt(r), L = Math.min(t, z + hz) - Math.max(0, z - hz); if (L > 0) f(y * W + x, L);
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
export function campo({ indirizzo, progetto, a, b, centro = [0, 0], larghezza = 800, altezza = 600, pixel = 0.25e-6, obiettivo = OBIETTIVI['40×'], spessore = 5e-6, lambda = 550e-9, pigmento = false }) {
  const sigma = (0.21 * lambda) / obiettivo.NA, ss = Math.max(1, Math.ceil(pixel / (sigma / 1.2))), q = pixel / ss; // sottocampionamento: almeno 1,2 campioni per σ
  const W = larghezza * ss, H = altezza * ss, X0 = centro[0] - (larghezza * pixel) / 2, Y0 = centro[1] - (altezza * pixel) / 2, mg = 20e-6;
  const S = sezioneMuscolo({ indirizzo, progetto, a, b, finestra: [X0 - mg - progetto.h, Y0 - mg - progetto.h, X0 + larghezza * pixel + mg + progetto.h, Y0 + altezza * pixel + mg + progetto.h] });
  const px = ([x, y]) => [(x - X0) / q, (y - Y0) / q], DE = new Float32Array(W * H), DH = new Float32Array(W * H), t = spessore * 1e6, um = 1e-6 / q; // um: pixel per µm
  const dentro = (x, y) => (x * x) / (a * a) + (y * y) / (b * b) <= 1, dettaglio = pixel <= 0.6e-6, mitoVisibili = pixel <= 0.15e-6, sv = seme(indirizzo, 'microscopio/colorazione');
  const dip = (k, E, Hh) => { DE[k] = E; DH[k] = Hh; };
  // 1. il tessuto: interstizio (endomisio) dove c'è muscolo, perimisio lungo i confini fra fascicoli
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dentro(X0 + (x + 0.5) * q, Y0 + (y + 0.5) * q)) dip(y * W + x, LEGAME.endomisio.E * t, LEGAME.endomisio.H * t);
  for (const f of S.fibre) for (const e of f.perimisio) { const A = f.cella[e], B = f.cella[(e + 1) % f.cella.length], C = f.sito; // il triangolo sito–lato copre metà del perimisio di quel lato
    riempi([A, B, C].map(px), W, H, (k) => { if (DE[k] > 0) dip(k, LEGAME.perimisio.E * t, LEGAME.perimisio.H * t); }); }
  // 2. le fibre: composizione media sotto la risoluzione, struttura sopra
  const mf = LEGAME.miofibrilla, mt = LEGAME.mitocondrio, sp = LEGAME.sarcoplasma;
  for (const f of S.fibre) {
    const P = f.poligono.map(px), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); if (Math.max(...xs) < 0 || Math.min(...xs) > W || Math.max(...ys) < 0 || Math.min(...ys) > H) continue;
    const g = 1 + 0.12 * (hashU(sv, f.id & 0xfffff, f.id / 1048576 | 0) - 0.5); // variabilità della colorazione fra fibre (tipi di fibra non ancora modellati) [LIBERO]
    const In = internoFibra({ indirizzo, fibra: f, progetto, z0: -8e-6, z1: spessore + 8e-6, soloNuclei: !dettaglio, senzaMitocondri: !mitoVisibili });
    if (!dettaglio) { const fm = In.attese.miofibrille, fv = progetto.VvMito, fs = 1 - fm - fv; riempi(P, W, H, (k) => dip(k, g * t * (fm * mf.E + fv * mt.E + fs * sp.E), g * t * (fm * mf.H + fv * mt.H + fs * sp.H))); }
    else {
      const fv = mitoVisibili ? 0 : progetto.VvMito / (1 - In.attese.miofibrille), bE = (1 - fv) * sp.E + fv * mt.E, bH = (1 - fv) * sp.H + fv * mt.H; // mitocondri sotto la risoluzione: nella media del fondo
      riempi(P, W, H, (k) => dip(k, g * t * bE, g * t * bH));
      const r = In.raggioMiofibrilla * 1e6 * um; // miofibrille: prismi lungo z, cammino t
      for (const m of In.miofibrille) { const [cx, cy] = px(m); for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, Math.ceil(cy + r)); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, Math.ceil(cx + r)); x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) dip(y * W + x, g * t * mf.E, g * t * mf.H); }
      for (const m of In.mitocondri) { const [cx, cy] = px(m.p); ellissoide(cx, cy, m.p[2] * 1e6, m.semiassi[0] * 1e6 * um, m.semiassi[1] * 1e6 * um, m.semiassi[2] * 1e6, [1, 0], t, W, H, (k, L) => { DE[k] += g * L * (mt.E - sp.E); DH[k] += g * L * (mt.H - sp.H); }); }
    }
    for (const n of In.nuclei) { const [cx, cy] = px(n.p), [sz, sr] = n.semiassi; // nucleo appiattito contro il sarcolemma: lungo z sz, lungo il bordo 1,6·sr, verso il centro sr
      ellissoide(cx, cy, n.p[2] * 1e6, 1.6 * sr * 1e6 * um, sr * 1e6 * um, sz * 1e6, n.tangente, t, W, H, (k, L) => { DE[k] += L * (LEGAME.nucleo.E - sp.E); DH[k] += L * LEGAME.nucleo.H; }); }
  }
  // 3. i capillari: lume vuoto, parete d'endotelio, a volte un nucleo endoteliale; col pigmento a volte un globulo rosso
  const rc = CATALOGO.capillare.raggio * 1e6 * um, pe = 0.35 * um, sc = seme(indirizzo, 'microscopio/capillari');
  for (const c of S.capillari) {
    const [cx, cy] = px(c.p), aperto = hashU(sc, c.chiave.length, Number(c.chiave.split(',')[0]) | 0, 9) >= P_COLLASSO; if (cx < -3 * rc || cx > W + 3 * rc || cy < -3 * rc || cy > H + 3 * rc) continue; const h = c.chiave.split(',').map(Number), u = (j) => hashU(sc ^ (h[0] | 0), h[1] | 0, h[2] | 0, j);
    for (let y = Math.max(0, Math.floor(cy - rc - pe)); y <= Math.min(H - 1, Math.ceil(cy + rc + pe)); y++) for (let x = Math.max(0, Math.floor(cx - rc - pe)); x <= Math.min(W - 1, Math.ceil(cx + rc + pe)); x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy), rl = aperto ? rc : 0.3 * rc; if (d <= rl) dip(y * W + x, 0, 0); else if (d <= rl + pe * (aperto ? 1 : 2.5)) dip(y * W + x, LEGAME.endotelio.E * t, LEGAME.endotelio.H * t); }
    if (u(1) < P_NUCLEO_ENDOTELIO) { const ang = 2 * Math.PI * u(2), ex = Math.cos(ang), ey = Math.sin(ang);
      ellissoide(cx + ex * rc, cy + ey * rc, t / 2, 2.2 * um, 0.7 * um, 4, [-ey, ex], t, W, H, (k, L) => { DH[k] += L * LEGAME.nucleo.H; DE[k] += L * LEGAME.nucleo.E; }); }
    if (pigmento && aperto && u(3) < P_GLOBULO) { const z = t * u(4); ellissoide(cx, cy, z, 0.92 * rc, 0.92 * rc, 1.2, [1, 0], t, W, H, (k, L) => { DE[k] += L * LEGAME.globulo.E; DH[k] += L * LEGAME.globulo.H; }); }
  }
  // 4. ottica, 5. camera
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

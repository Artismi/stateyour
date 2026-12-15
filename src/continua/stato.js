// stato.js — LA CAMERA UNICA: uno stato solo, dal pianeta intero agli atomi, e ogni vista funzione pura di quello.
//
// LO STATO (tutti numeri in doppia precisione; niente oggetti delle viste dentro):
//   { lon, lat }  il punto del pianeta da cui si misura (radianti: il «tratto» del gesto; si ripiega fuori dai gesti)
//   base, fine    [e, n] metri: dove sta l'origine locale nel tratto, in due pezzi (base grande, fine piccolo: vedi L'ORIGINE MOBILE)
//   punto         [e, n, 0] metri: il PUNTO GUARDATO rispetto all'origine locale (la sua quota è quella del suolo lì: la danno
//                 le tessere, non lo stato)
//   az, el        la direzione in cui si guarda (az da nord verso est, el sopra l'orizzonte: el < 0 guarda giù)
//   s             la SCALA LOGARITMICA della rotella (navigazione.js): la distanza occhio–punto guardato è d = e^s metri
//   t, ramo       l'istante (secondi del mondo, src/tempo/quando.js inSecondi) e il ramo (il cosmo scritto, cosmo.js)
// L'occhio è punto − d·dir. Nient'altro decide che cosa si vede: ogni strato (pianeta, paesaggio, granelli, scena micro,
// bagno, quanti) è funzione pura di questo stato e dei dati del luogo (deterministici per indirizzo).
//
// LA ROTELLA (le regole di navigazione.js, qui per tutta la discesa): un gesto ha uno stato d'inizio e un'àncora A (il punto
// sotto il cursore, metri nello stesso riferimento); dopo n scatti s = s0 + n·PASSO e punto = A + (punto0 − A)·e^(n·PASSO)
// (zoomVerso). La funzione è pura di (stato0, A, n): N scatti avanti e N indietro ridanno lo stato esatto (n = 0: punto0 bit
// per bit), e ripassare per lo stesso n ridà lo stesso stato qualunque sia la strada.
//
// L'ORIGINE MOBILE (17 decadi: 10⁷ m → 10⁻¹⁰ m). Un double sbaglia di 10⁻¹⁶ della sua grandezza: un punto a 1000 km dal
// tratto è noto al decimo di nanometro, non al picometro. Perciò all'INIZIO DI OGNI GESTO l'origine locale si sposta
// sull'àncora (inizioGesto): il punto guardato diventa p0 − A, che durante il gesto cala come e^s (sempre piccolo quanto la
// distanza, quindi preciso quanto lei), e lo spostamento A si somma a `fine` (piccolo: si versa in `base` solo quando supera
// un chilometro E la distanza è tale che l'errore di `base` resta sotto 10⁻⁴ di essa). Chi tiene dati in coordinate locali (le
// origini degli strati) le sposta dello stesso A. Poi, alla scheda grafica non arriva mai una coordinata grande. Ogni strato ha la sua
// ORIGINE (in metri, doppia precisione, nel riferimento del tratto: il punto dove i suoi dati sono stati fatti) e la sua UNITÀ;
// la CPU calcola in doppia l'occhio meno l'origine e lo divide per l'unità, e solo quel numero diventa a 32 bit (aGPU). Così
// un atomo a 1 Å dall'occhio, in un tratto lungo 1000 km, ha l'errore di un float sul suo Å, non sui 1000 km (prova:
// test/test_camera_continua.mjs).
//
// IL PUNTO GUARDATO SOTTO IL NANOMETRO (come vista_pieno.js): sotto 1 nm la camera va verso l'atomo più vicino al punto
// guardato, e lo scarto si riduce col quadrato della distanza (d/1 nm)²: la scala quantistica si apre centrata proprio
// su quell'atomo. È funzione pura di d e dell'atomo (che dipende solo dall'indirizzo del luogo): bersaglioVisto.
import { PASSO, zoomVerso } from '../camera/navigazione.js';

export { PASSO };
export const NM = 1e-9;

// ---------- algebra piccola (le stesse convenzioni di nucleo.js V: matrici 3×3 per righe)
const giro = (asse, ang) => { const [x, y, z] = asse, c = Math.cos(ang), s = Math.sin(ang), k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; };
const mm = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[3 * i + j] = a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]; return o; };
const mtv = (m, a) => [m[0] * a[0] + m[3] * a[1] + m[6] * a[2], m[1] * a[0] + m[4] * a[1] + m[7] * a[2], m[2] * a[0] + m[5] * a[1] + m[8] * a[2]];
const norma = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };

/** La direzione in cui si guarda (est, nord, su) da az, el. */
export function direzione(az, el) { const c = Math.cos(el); return [c * Math.sin(az), c * Math.cos(az), Math.sin(el)]; }
/** La distanza occhio–punto guardato, metri. */
export const distanza = (st) => Math.exp(st.s);
/** L'occhio, metri nel riferimento del tratto (doppia precisione). */
export function occhio(st) { const d = distanza(st), v = direzione(st.az, st.el); return [st.punto[0] - d * v[0], st.punto[1] - d * v[1], st.punto[2] - d * v[2]]; }
/** I tre assi della camera (avanti, destra, su), nel riferimento del tratto. */
export function assi(st) {
  const a = direzione(st.az, st.el), dx = norma([Math.cos(st.az), -Math.sin(st.az), 0]); // (destra: orizzontale, a 90° da az)
  const su = [dx[1] * a[2] - dx[2] * a[1], dx[2] * a[0] - dx[0] * a[2], dx[0] * a[1] - dx[1] * a[0]];
  return { avanti: a, destra: dx, su };
}
/** Metri per pixel nel punto guardato: lo schermo alto H pixel con mezzo angolo verticale fov/2. */
export const mpp = (st, H, fov) => (2 * distanza(st) * Math.tan(fov / 2)) / H;
/** Lo stato iniziale. */
export function statoIniziale({ lon, lat, az = 0, el = -Math.PI / 4, d = 2e7, t = 0, ramo = null }) {
  return { lon, lat, base: [0, 0], fine: [0, 0], punto: [0, 0, 0], az, el, s: Math.log(d), t, ramo };
}
/** Il punto guardato nel tratto (metri da (lon, lat)): base + fine + punto (per la carta: il nanometro basta). */
export const nelTratto = (st) => [st.base[0] + st.fine[0] + st.punto[0], st.base[1] + st.fine[1] + st.punto[1]];
/** L'inizio di un gesto con l'àncora A (coordinate locali): l'origine locale va sull'àncora. → { stato0, B } (B: lo spostamento,
 *  da togliere alle origini locali degli strati). */
export function inizioGesto(st, A) {
  const B = [A[0], A[1]], fine = [st.fine[0] + B[0], st.fine[1] + B[1]]; let base = st.base, f = fine;
  const ulpBase = Math.max(Math.abs(base[0]), Math.abs(base[1]), 1) * 2.3e-16;
  if (Math.hypot(fine[0], fine[1]) > 1e3 && ulpBase < 1e-4 * distanza(st)) { base = [base[0] + fine[0], base[1] + fine[1]]; f = [0, 0]; } // (1 km: A MANO, dichiarato)
  return { stato0: { ...st, base, fine: f, punto: [st.punto[0] - B[0], st.punto[1] - B[1], 0] }, B };
}

// ---------- la rotella: il gesto
/** Lo stato dopo n scatti (interi; < 0 avvicina) dal suo inizio stato0 verso l'àncora A. Funzione pura. */
// (dopo inizioGesto l'àncora è l'origine locale: A = 0, e il punto guardato cala come e^k)
const ZERO = [0, 0, 0];
export const dopoScatti = (stato0, n) => aScala(stato0, n * PASSO);
/** Lo stato a k (ln) dall'inizio del gesto (anche fra due scatti, durante l'inerzia): a k = 0 è stato0 bit per bit. */
export function aScala(stato0, k) { return k === 0 ? { ...stato0, punto: stato0.punto.slice() } : { ...stato0, s: stato0.s + k, punto: zoomVerso(stato0.punto, ZERO, k) }; }

// ---------- l'origine mobile
/** L'occhio meno l'origine di uno strato, in unità dello strato, come float a 32 bit (quello che va alla scheda). */
export function aGPU(st, origine, unita, punto = null) {
  const o = punto || occhio(st); return new Float32Array([(o[0] - origine[0]) / unita, (o[1] - origine[1]) / unita, (o[2] - origine[2]) / unita]);
}

// ---------- il punto guardato sotto il nanometro
/** Il punto guardato davvero: verso l'atomo vicino (metri nel tratto) con lo scarto che cala come (d/1 nm)² sotto 1 nm. */
export function bersaglioVisto(st, atomo) {
  if (!atomo) return st.punto; const d = distanza(st); if (d >= NM) return st.punto; const f = (d / NM) ** 2;
  return [atomo[0] + (st.punto[0] - atomo[0]) * f, atomo[1] + (st.punto[1] - atomo[1]) * f, atomo[2] + (st.punto[2] - atomo[2]) * f];
}

// ---------- la stella vista dal punto (lo stesso moto di pianeta.js: assetto = inclina·giro(y, a), declinazione ε·sin(2πf))
/** La direzione della stella nel riferimento (est, nord, su) del punto (lon, lat), all'istante t (s). */
export function versoStellaLocale(P, lon, lat, t) {
  const anno = P.anno || 3.15e7, f0 = (P.fase || 0) / (2 * Math.PI), eps = ((P.obliquita || 0) * Math.PI) / 180, verso = P.retrogrado ? -1 : 1, giorno = P.giorno || 86400;
  const f = t / anno + f0, fa = f - Math.floor(f), a0 = 2 * Math.PI * fa, sole = [Math.sin(a0), 0, Math.cos(a0)];
  const a = P.bloccato ? 2 * Math.PI * fa - Math.PI / 2 : verso * 2 * Math.PI * ((t / giorno) % 1), A = mm(giro([0, 0, 1], -eps), giro([0, 1, 0], a));
  const b = mtv(A, sole), cl = Math.cos(lat), sl = Math.sin(lat), co = Math.cos(lon), so = Math.sin(lon);
  const su = [cl * co, sl, -cl * so], est = [-so, 0, -co], nord = [-sl * co, cl, sl * so]; // (gli assi del corpo di pianeta.js: y è il polo)
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  return norma([dot(b, est), dot(b, nord), dot(b, su)]);
}

// ---------- dal tratto alla carta: lo scarto in longitudine e latitudine di un punto (e, n, u) del tratto, senza perdere cifre
// (la forma stabile, la stessa del frammento in resa.js: Δλ = atan2(e, w), Δφ = atan2(n − s₀e²/(b+w), R₀ + u + c₀e²/(b+w)),
// w = (R₀ + u)·c₀ − n·s₀, b = √(w² + e²); R₀ il raggio dell'origine del tratto). Con questa la carta si legge al millimetro
// anche a 10 m dal suolo.
export function scartoLonLat(p, R0, lat0) {
  const c0 = Math.cos(lat0), s0 = Math.sin(lat0), w = (R0 + p[2]) * c0 - p[1] * s0, b = Math.hypot(w, p[0]), e2 = (p[0] * p[0]) / (b + w);
  return [Math.atan2(p[0], w), Math.atan2(p[1] - s0 * e2, R0 + p[2] + c0 * e2)];
}
/** La quota sulla sfera di raggio R₀ di un punto del tratto (stabile: (|p|² + 2R₀u)/(|p − C| + R₀), C il centro). */
export function quotaSfera(p, R0) { const q = Math.hypot(p[0], p[1], p[2] + R0); return (p[0] * p[0] + p[1] * p[1] + p[2] * p[2] + 2 * R0 * p[2]) / (q + R0); }

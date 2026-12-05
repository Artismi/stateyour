// mate.js — LE FUNZIONI TRASCENDENTI DELLA DINAMICA, scritte nel progetto: esp, ln, sen, cosen, rad3, pot. Gli stessi bit su
// ogni motore JavaScript (e in WebAssembly), perché usano solo + − × ÷ e √ di IEEE 754, che sono arrotondate correttamente
// per norma, e letture/scritture esatte dei bit. Math.exp, Math.log, Math.sin, Math.cos, Math.cbrt e ** non sono vincolati
// dalla norma ECMAScript all'ultimo bit e cambiano fra un V8 e l'altro (misurato: il V8 di Electron 45 e quello di node 22
// danno impronte diverse della stessa dinamica; test/test_stessi_bit.mjs).
// GLI ALGORITMI sono quelli di fdlibm 5.3 (Sun Microsystems 1993, freely distributable; la versione di FreeBSD msun per il
// nucleo del coseno), con i loro coefficienti minimax e la riduzione d'argomento di Cody e Waite (1980, Software Manual for
// the Elementary Functions):
//   · esp (e_exp.c): x = k·ln2 + r, |r| ≤ ln2/2; e^r = 1 + 2r/(R(r) − r) con R il razionale di Remez di grado 5; errore < 1 ulp;
//   · ln (e_log.c): x = 2^k·(1+f), √2/2 < 1+f < √2; ln(1+f) = f − s(f − R(z)), s = f/(2+f), R di grado 14 in s; errore < 1 ulp;
//   · sen, cosen (s_sin.c, s_cos.c, k_sin.c, k_cos.c, e_rem_pio2.c): riduzione x = n·π/2 + y con π/2 in tre parti (33 + 33 +
//     53 bit), poi i polinomi di grado 13 e 14 su [−π/4, π/4]; errore < 1 ulp per |x| < 2²⁰·π/2 ≈ 1,6·10⁶. Oltre (la
//     riduzione di Payne e Hanek non è scritta) il risultato resta DETERMINISTICO ma perde precisione: DICHIARATO; nella
//     dinamica gli argomenti sono ω·τ e restano sotto 10⁶ per ore di bagno.
// I coefficienti sono trascritti da fdlibm [a memoria]: la prova test/test_mate.mjs li verifica contro Math.* entro 1 ulp su
// milioni di argomenti (la soglia è quella dichiarata da fdlibm, scelta prima della prova).
const buf = new DataView(new ArrayBuffer(8));
const alto = (x) => { buf.setFloat64(0, x); return buf.getInt32(0); };
const basso = (x) => { buf.setFloat64(0, x); return buf.getUint32(4); };
const componi = (hi, lo) => { buf.setInt32(0, hi); buf.setUint32(4, lo >>> 0); return buf.getFloat64(0); };
const conAlto = (x, hi) => { buf.setFloat64(0, x); buf.setInt32(0, hi); return buf.getFloat64(0); };
const due = (k) => componi((k + 1023) << 20, 0); // 2^k esatto, −1022 ≤ k ≤ 1023

// ---------- esp
const ln2HI = [6.93147180369123816490e-01, -6.93147180369123816490e-01], ln2LO = [1.90821492927058770002e-10, -1.90821492927058770002e-10];
const invln2 = 1.44269504088896338700e+00, metà = [0.5, -0.5];
const P1 = 1.66666666666666019037e-01, P2 = -2.77777777770155933842e-03, P3 = 6.61375632143793436117e-05, P4 = -1.65339022054652515390e-06, P5 = 4.13813679705723846039e-08;
const SOPRA = 7.09782712893383973096e+02, SOTTO = -7.45133219101941108420e+02;
export function esp(x) {
  if (x !== x) return x;
  if (x > SOPRA) return Infinity;
  if (x < SOTTO) return 0;
  const hx = alto(x), xsb = (hx >>> 31) & 1, ax = hx & 0x7fffffff;
  let hi = 0, lo = 0, k = 0;
  if (ax > 0x3fd62e42) { // |x| > 0,5·ln2
    if (ax < 0x3ff0a2b2) { hi = x - ln2HI[xsb]; lo = ln2LO[xsb]; k = 1 - xsb - xsb; } // |x| < 1,5·ln2
    else { k = Math.trunc(invln2 * x + metà[xsb]); hi = x - k * ln2HI[0]; lo = k * ln2LO[0]; }
    x = hi - lo;
  } else if (ax < 0x3e300000) return 1 + x; // |x| < 2⁻²⁸
  const t = x * x, c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  if (k === 0) return 1 - ((x * c) / (c - 2.0) - x);
  const y = 1 - ((lo - (x * c) / (2.0 - c)) - hi);
  if (k >= -1021) return k === 1024 ? y * 2 * due(1023) : y * due(k);
  return y * due(k + 1000) * due(-1000);
}

// ---------- ln
const ln2_hi = 6.93147180369123816490e-01, ln2_lo = 1.90821492927058770002e-10, two54 = 1.80143985094819840000e+16;
const Lg1 = 6.666666666666735130e-01, Lg2 = 3.999999999940941908e-01, Lg3 = 2.857142874366239149e-01, Lg4 = 2.222219843214978396e-01,
  Lg5 = 1.818357216161805012e-01, Lg6 = 1.531383769920937332e-01, Lg7 = 1.479819860511658591e-01;
export function ln(x) {
  let hx = alto(x), k = 0;
  if (hx < 0x00100000) { // x < 2⁻¹⁰²²
    if (((hx & 0x7fffffff) | basso(x)) === 0) return -Infinity;
    if (hx < 0) return NaN;
    k -= 54; x *= two54; hx = alto(x);
  }
  if (hx >= 0x7ff00000) return x + x;
  k += (hx >> 20) - 1023; hx &= 0x000fffff;
  const i0 = (hx + 0x95f64) & 0x100000;
  x = conAlto(x, hx | (i0 ^ 0x3ff00000)); k += i0 >> 20;
  const f = x - 1.0;
  if ((0x000fffff & (2 + hx)) < 3) { // |f| < 2⁻²⁰
    if (f === 0) { if (k === 0) return 0; return k * ln2_hi + k * ln2_lo; }
    const R = f * f * (0.5 - 0.33333333333333333 * f);
    if (k === 0) return f - R;
    return k * ln2_hi - ((R - k * ln2_lo) - f);
  }
  const s = f / (2.0 + f), dk = k, z = s * s, w = z * z;
  let i = hx - 0x6147a; const j = 0x6b851 - hx;
  const t1 = w * (Lg2 + w * (Lg4 + w * Lg6)), t2 = z * (Lg1 + w * (Lg3 + w * (Lg5 + w * Lg7))), R = t2 + t1;
  i |= j;
  if (i > 0) { const hfsq = 0.5 * f * f; if (k === 0) return f - (hfsq - s * (hfsq + R)); return dk * ln2_hi - ((hfsq - (s * (hfsq + R) + dk * ln2_lo)) - f); }
  if (k === 0) return f - s * (f - R);
  return dk * ln2_hi - ((s * (f - R) - dk * ln2_lo) - f);
}

// ---------- sen, cosen
const S1 = -1.66666666666666324348e-01, S2 = 8.33333333332248946124e-03, S3 = -1.98412698298579493134e-04, S4 = 2.75573137070700676789e-06, S5 = -2.50507602534068634195e-08, S6 = 1.58969099521155010221e-10;
const C1 = 4.16666666666666019037e-02, C2 = -1.38888888888741095749e-03, C3 = 2.48015872894767294178e-05, C4 = -2.75573143513906633035e-07, C5 = 2.08757232129817482790e-09, C6 = -1.13596475577881948265e-11;
function kSen(x, y, iy) { const z = x * x, w = z * z, r = S2 + z * (S3 + z * S4) + z * w * (S5 + z * S6), v = z * x; return iy === 0 ? x + v * (S1 + z * r) : x - ((z * (0.5 * y - v * r) - y) - v * S1); }
function kCos(x, y) { const z = x * x, w = z * z, r = z * (C1 + z * (C2 + z * C3)) + w * w * (C4 + z * (C5 + z * C6)), hz = 0.5 * z, u = 1.0 - hz; return u + (((1.0 - u) - hz) + (z * r - x * y)); }
const invpio2 = 6.36619772367581382433e-01, pio2_1 = 1.57079632673412561417e+00, pio2_1t = 6.07710050650619224932e-11,
  pio2_2 = 6.07710050630396597660e-11, pio2_2t = 2.02226624879595063154e-21, pio2_3 = 2.02226624871116645580e-21, pio2_3t = 8.47842766036889956997e-32;
const TONDO = 6.755399441055744e15; // 1,5·2⁵²: (v + TONDO) − TONDO arrotonda v all'intero più vicino (pari nei casi a metà)
const rid = [0, 0];
function riduci(x) { // x = n·π/2 + rid[0] + rid[1]; restituisce n
  const fn = (x * invpio2 + TONDO) - TONDO, n = fn | 0, j = (alto(x) >> 20) & 0x7ff;
  let r = x - fn * pio2_1, w = fn * pio2_1t, y0 = r - w, i = j - ((alto(y0) >> 20) & 0x7ff);
  if (i > 16) { let t = r; w = fn * pio2_2; r = t - w; w = fn * pio2_2t - ((t - r) - w); y0 = r - w; i = j - ((alto(y0) >> 20) & 0x7ff);
    if (i > 49) { t = r; w = fn * pio2_3; r = t - w; w = fn * pio2_3t - ((t - r) - w); y0 = r - w; } }
  rid[0] = y0; rid[1] = (r - y0) - w; return n;
}
export function sen(x) {
  const ix = alto(x) & 0x7fffffff;
  if (ix <= 0x3fe921fb) return ix < 0x3e500000 ? x : kSen(x, 0, 0); // |x| ≤ π/4
  if (ix >= 0x7ff00000) return NaN;
  const n = riduci(x) & 3, a = rid[0], b = rid[1];
  return n === 0 ? kSen(a, b, 1) : n === 1 ? kCos(a, b) : n === 2 ? -kSen(a, b, 1) : -kCos(a, b);
}
export function cosen(x) {
  const ix = alto(x) & 0x7fffffff;
  if (ix <= 0x3fe921fb) return ix < 0x3e46a09e ? 1 : kCos(x, 0);
  if (ix >= 0x7ff00000) return NaN;
  const n = riduci(x) & 3, a = rid[0], b = rid[1];
  return n === 0 ? kCos(a, b) : n === 1 ? -kSen(a, b, 1) : n === 2 ? -kCos(a, b) : kSen(a, b, 1);
}

// ---------- potenze, dalle due sopra (per i parametri: deterministiche, non arrotondate correttamente)
/** x^y per x > 0. */
export const pot = (x, y) => esp(y * ln(x));
/** ∛x: e^(ln|x|/3) e un passo di Newton (deterministico). */
export function rad3(x) { if (x === 0 || x !== x || !isFinite(x)) return x; const a = Math.abs(x); let y = esp(ln(a) / 3); y = y - (y * y * y - a) / (3 * y * y); return x < 0 ? -y : y; }

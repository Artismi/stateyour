// forze_mw.c — IL NUCLEO DELLE FORZE mW IN WEBASSEMBLY (compito 3; dossier research_notes/Ricerca e sviluppo/3_forze_wasm.md).
// È la traduzione riga per riga dei due cicli di forze() in mw_reversibile.js (coppie e triplette di Stillinger e Weber; la
// Yukawa fra ioni resta in JS, dopo): le STESSE operazioni IEEE 754 nello STESSO ordine, quindi gli stessi bit. Regole:
//   · compilare con -ffp-contract=off (niente fusione a·b + c in una fma, che arrotonda una volta sola) e senza -ffast-math;
//   · esp è la e_exp.c di fdlibm 5.3 com'è in mate.js (stesse costanti, stessa riduzione);
//   · Math.round(x) di JS (al più vicino, a metà verso +∞) è round_js qui sotto, non round() di C (a metà via dallo zero);
//   · Math.trunc è __builtin_trunc; √ è f64.sqrt (corretta per norma).
// Niente libc: la memoria la gestisce JS (forze_wasm.js) con prendi().
typedef unsigned char u8;
typedef unsigned int u32;
typedef unsigned long long u64;

static double sqrt_(double x) { return __builtin_sqrt(x); }
static double round_js(double x) { double f = __builtin_floor(x); return (x - f >= 0.5) ? f + 1.0 : f; }
typedef union { double d; u64 b; } bits;
static int alto(double x) { bits u; u.d = x; return (int)(u.b >> 32); }
static double due(int k) { bits u; u.b = ((u64)(u32)((k + 1023) << 20)) << 32; return u.d; }

static const double ln2HI[2] = {6.93147180369123816490e-01, -6.93147180369123816490e-01}, ln2LO[2] = {1.90821492927058770002e-10, -1.90821492927058770002e-10};
static const double invln2 = 1.44269504088896338700e+00, meta[2] = {0.5, -0.5};
static const double P1 = 1.66666666666666019037e-01, P2 = -2.77777777770155933842e-03, P3 = 6.61375632143793436117e-05, P4 = -1.65339022054652515390e-06, P5 = 4.13813679705723846039e-08;
static const double SOPRA = 7.09782712893383973096e+02, SOTTO = -7.45133219101941108420e+02;
static double esp(double x) {
  if (x != x) return x;
  if (x > SOPRA) return __builtin_inf();
  if (x < SOTTO) return 0;
  int hx = alto(x), xsb = ((u32)hx >> 31) & 1, ax = hx & 0x7fffffff, k = 0;
  double hi = 0, lo = 0;
  if (ax > 0x3fd62e42) {
    if (ax < 0x3ff0a2b2) { hi = x - ln2HI[xsb]; lo = ln2LO[xsb]; k = 1 - xsb - xsb; }
    else { k = (int)__builtin_trunc(invln2 * x + meta[xsb]); hi = x - k * ln2HI[0]; lo = k * ln2LO[0]; }
    x = hi - lo;
  } else if (ax < 0x3e300000) return 1 + x;
  double t = x * x, c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  if (k == 0) return 1 - ((x * c) / (c - 2.0) - x);
  double y = 1 - ((lo - (x * c) / (2.0 - c)) - hi);
  if (k >= -1021) return k == 1024 ? y * 2 * due(1023) : y * due(k);
  return y * due(k + 1000) * due(-1000);
}

// la memoria: un'area che cresce (JS chiede, poi scrive e legge con viste sulla memoria)
extern u8 __heap_base;
static u32 cima = 0;
__attribute__((export_name("prendi"))) u32 prendi(u32 byte) {
  if (!cima) cima = ((u32)&__heap_base + 15) & ~15u;
  u32 p = cima; cima = (cima + byte + 15) & ~15u;
  u32 serve = (cima + 65535) / 65536, ora = __builtin_wasm_memory_size(0);
  if (serve > ora) __builtin_wasm_memory_grow(0, serve - ora);
  return p;
}
__attribute__((export_name("libera_tutto"))) void libera_tutto(void) { cima = 0; }

// par: [A, B, a, gamma, (eps, sigma) per coppia di tipi 3×3, (c'è, eps, lambda, cos0) per tripletta 3×3×3]
__attribute__((export_name("forze_sw")))
double forze_sw(int N, double L, int nAtt, const int *att, const int *off, const int *gj, const u8 *fissa, double *gv, u8 *ok,
                const double *pos, double *F, const u8 *mob, const u8 *tipo, const double *par) {
  const double A = par[0], B = par[1], aSW = par[2], gamma = par[3];
  const double *CP = par + 4, *TR = par + 4 + 18;
  for (int q = 0; q < 3 * N; q++) F[q] = 0;
  double E = 0;
  for (int ii = 0; ii < nAtt; ii++) {
    int i = att[ii], ti = tipo[i];
    for (int k = off[ii]; k < off[ii + 1]; k++) {
      if (fissa[k]) continue;
      int j = gj[k]; double eps = CP[2 * (3 * ti + tipo[j])], sigma = CP[2 * (3 * ti + tipo[j]) + 1];
      double x = pos[3 * j] - pos[3 * i], y = pos[3 * j + 1] - pos[3 * i + 1], z = pos[3 * j + 2] - pos[3 * i + 2];
      if (L > 0) { x -= L * round_js(x / L); y -= L * round_js(y / L); z -= L * round_js(z / L); }
      double r = sqrt_(x * x + y * y + z * z), rcij = aSW * sigma;
      if (r >= rcij) { ok[k] = 0; continue; }
      double d = r - rcij, ex = esp(sigma / d), e3 = esp((gamma * sigma) / d);
      ok[k] = 1; gv[6 * k] = x; gv[6 * k + 1] = y; gv[6 * k + 2] = z; gv[6 * k + 3] = r; gv[6 * k + 4] = e3; gv[6 * k + 5] = (e3 * -gamma * sigma) / (d * d);
      if (j > i) {
        double s2 = (sigma / r) * (sigma / r), s4 = s2 * s2, phi = A * eps * (B * s4 - 1) * ex;
        double dphi = A * eps * ((-4 * B * s4) / r) * ex + phi * (-sigma / (d * d));
        E += phi;
        double f = -dphi / r;
        F[3 * j] += f * x; F[3 * j + 1] += f * y; F[3 * j + 2] += f * z;
        F[3 * i] -= f * x; F[3 * i + 1] -= f * y; F[3 * i + 2] -= f * z;
      }
    }
  }
  for (int ii = 0; ii < nAtt; ii++) {
    int i = att[ii], k0 = off[ii], k1 = off[ii + 1], mi = mob[i]; const double *Ti = TR + 36 * tipo[i];
    for (int ka = k0; ka < k1; ka++) { if (!ok[ka]) continue; for (int kb = ka + 1; kb < k1; kb++) {
      if (!ok[kb]) continue;
      int aj = gj[ka], bj = gj[kb];
      if (!mi && !mob[aj] && !mob[bj]) continue;
      const double *P3 = Ti + 4 * (3 * tipo[aj] + tipo[bj]);
      if (P3[0] == 0) continue;
      double ax0 = gv[6 * ka], ay0 = gv[6 * ka + 1], az0 = gv[6 * ka + 2], ar = gv[6 * ka + 3], ae3 = gv[6 * ka + 4], ade3 = gv[6 * ka + 5];
      double bx0 = gv[6 * kb], by0 = gv[6 * kb + 1], bz0 = gv[6 * kb + 2], br = gv[6 * kb + 3], be3 = gv[6 * kb + 4], bde3 = gv[6 * kb + 5];
      double le = P3[2] * P3[1], ab = ar * br, c = (ax0 * bx0 + ay0 * by0 + az0 * bz0) / ab, dc = c - P3[3];
      double h = le * dc * dc * ae3 * be3;
      E += h;
      double g = 2 * le * dc * ae3 * be3;
      double ga = (le * dc * dc * ade3 * be3) / ar, gb = (le * dc * dc * ae3 * bde3) / br;
      double ax = g * (bx0 / ab - (c * ax0) / (ar * ar)) + ga * ax0, ay = g * (by0 / ab - (c * ay0) / (ar * ar)) + ga * ay0, az = g * (bz0 / ab - (c * az0) / (ar * ar)) + ga * az0;
      double bx = g * (ax0 / ab - (c * bx0) / (br * br)) + gb * bx0, by = g * (ay0 / ab - (c * by0) / (br * br)) + gb * by0, bz = g * (az0 / ab - (c * bz0) / (br * br)) + gb * bz0;
      F[3 * aj] -= ax; F[3 * aj + 1] -= ay; F[3 * aj + 2] -= az;
      F[3 * bj] -= bx; F[3 * bj + 1] -= by; F[3 * bj + 2] -= bz;
      F[3 * i] += ax + bx; F[3 * i + 1] += ay + by; F[3 * i + 2] += az + bz;
    } }
  }
  return E;
}

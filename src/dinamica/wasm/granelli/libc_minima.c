// libc_minima.c — il minimo di libreria C che Box2D v3.1.1 chiede, scritto qui perché il WebAssembly sia autonomo
// (niente emscripten, niente wasi) e deterministico: allocatore a classi di potenze di due con liste libere LIFO
// (stessa sequenza di chiamate → stessi indirizzi), copie byte per byte, nessun orologio, nessun file.
#include <stddef.h>
#include <stdint.h>

extern unsigned char __heap_base;
static uintptr_t cima = 0;              // primo byte libero dopo l'ultima pagina presa
static void *liberi[40];                // testa della lista libera per classe (2^c byte)

static int classe(size_t n) { int c = 5; while (((size_t)1 << c) < n) c++; return c; }

static void *prendi_grezzo(size_t n) {
  if (!cima) cima = ((uintptr_t)&__heap_base + 63) & ~(uintptr_t)63;
  uintptr_t p = cima, fine = p + n;
  size_t pagine = __builtin_wasm_memory_size(0);
  if (fine > pagine * 65536) {
    size_t servono = (fine - pagine * 65536 + 65535) / 65536;
    if (__builtin_wasm_memory_grow(0, servono) == (size_t)-1) return 0;
  }
  cima = fine;
  return (void *)p;
}

// Ogni blocco ha davanti 32 byte di intestazione (la classe): l'allineamento a 32 che Box2D chiede è conservato.
void *aligned_alloc(size_t allin, size_t n) {
  (void)allin;
  int c = classe(n + 32);
  unsigned char *b;
  if (liberi[c]) { b = liberi[c]; liberi[c] = *(void **)b; }
  else { b = prendi_grezzo((size_t)1 << c); if (!b) return 0; }
  *(int *)b = c;
  return b + 32;
}
void *malloc(size_t n) { return aligned_alloc(32, n); }
void free(void *p) {
  if (!p) return;
  unsigned char *b = (unsigned char *)p - 32;
  int c = *(int *)b;
  *(void **)b = liberi[c]; liberi[c] = b;
}
void *memcpy(void *d, const void *s, size_t n) { unsigned char *a = d; const unsigned char *b = s; while (n--) *a++ = *b++; return d; }
void *memmove(void *d, const void *s, size_t n) {
  unsigned char *a = d; const unsigned char *b = s;
  if (a < b) while (n--) *a++ = *b++; else { a += n; b += n; while (n--) *--a = *--b; }
  return d;
}
void *memset(void *d, int c, size_t n) { unsigned char *a = d; while (n--) *a++ = (unsigned char)c; return d; }
int memcmp(const void *x, const void *y, size_t n) { const unsigned char *a = x, *b = y; for (; n; n--, a++, b++) if (*a != *b) return *a - *b; return 0; }
size_t strlen(const char *s) { size_t n = 0; while (s[n]) n++; return n; }
// Usato solo dai sensori (che qui non servono): inserzione, stabile e deterministica.
void qsort(void *base, size_t n, size_t w, int (*cmp)(const void *, const void *)) {
  unsigned char *a = base, t[64];
  if (w > sizeof t) return;
  for (size_t i = 1; i < n; i++)
    for (size_t j = i; j > 0 && cmp(a + (j - 1) * w, a + j * w) > 0; j--) {
      memcpy(t, a + j * w, w); memcpy(a + j * w, a + (j - 1) * w, w); memcpy(a + (j - 1) * w, t, w);
    }
}
// Resto IEEE 754: x − n·y con n intero più vicino a x/y (pari nei casi a metà). In doppia precisione n·y è esatto
// (24+24 bit di mantissa) e la differenza, rappresentabile in singola, esce esatta. Box2D lo usa per riportare
// gli angoli in (−π, π].
float remainderf(float x, float y) {
  double n = __builtin_rint((double)x / (double)y);
  return (float)((double)x - n * (double)y);
}
// Stampa e file: Box2D li usa solo per diagnosi; qui non fanno nulla.
typedef struct FILE FILE;
int printf(const char *f, ...) { (void)f; return 0; }
int snprintf(char *s, size_t n, const char *f, ...) { (void)f; if (n) s[0] = 0; return 0; }
FILE *fopen(const char *p, const char *m) { (void)p; (void)m; return 0; }
int fprintf(FILE *f, const char *fmt, ...) { (void)f; (void)fmt; return 0; }
int fclose(FILE *f) { (void)f; return 0; }
void abort(void) { __builtin_trap(); }

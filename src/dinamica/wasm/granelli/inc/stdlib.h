#pragma once
#include <stddef.h>
void *malloc(size_t n); void free(void *p); void *realloc(void *p, size_t n); void *calloc(size_t a, size_t b); void abort(void); void *aligned_alloc(size_t a, size_t n);
void qsort(void *base, size_t n, size_t w, int (*cmp)(const void *, const void *));

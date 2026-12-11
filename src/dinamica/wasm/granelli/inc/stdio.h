#pragma once
#include <stddef.h>
typedef struct FILE FILE; int printf(const char *f, ...); int snprintf(char *s, size_t n, const char *f, ...); int vsnprintf(char *s, size_t n, const char *f, __builtin_va_list a);
FILE *fopen(const char *p, const char *m); int fprintf(FILE *f, const char *fmt, ...); int fclose(FILE *f);

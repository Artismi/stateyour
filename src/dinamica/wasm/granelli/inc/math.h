#pragma once
#define sqrtf(x) __builtin_sqrtf(x)
#define sqrt(x) __builtin_sqrt(x)
#define fabsf(x) __builtin_fabsf(x)
#define floorf(x) __builtin_floorf(x)
#define ceilf(x) __builtin_ceilf(x)
#define truncf(x) __builtin_truncf(x)
#define isnan(x) __builtin_isnan(x)
#define isinf(x) __builtin_isinf(x)
#define isfinite(x) __builtin_isfinite(x)
#define INFINITY __builtin_inff()
#define NAN __builtin_nanf("")
float atan2f(float y, float x); float cosf(float x); float sinf(float x); float expf(float x); float logf(float x); float powf(float a, float b); float fmodf(float a, float b); float roundf(float x); float remainderf(float a, float b); float tanf(float x); float acosf(float x); float asinf(float x); float atanf(float x);

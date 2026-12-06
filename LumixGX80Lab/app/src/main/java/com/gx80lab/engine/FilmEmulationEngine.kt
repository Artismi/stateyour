package com.gx80lab.engine

import android.graphics.*
import kotlin.math.pow
import kotlin.random.Random

enum class FilmProfile {
    NONE,
    KODACHROME_64,
    PORTRA_400,
    TRIX_RECIPROCITY,
    CYANOTYPE,
    INVERT_NEGATIVE,
    DATA_GLITCH
}

object FilmEmulationEngine {
    fun colorFilterFor(profile: FilmProfile, evGain: Float = 0f): ColorFilter? {
        if (profile == FilmProfile.NONE && evGain == 0f) return null
        val matrix = when (profile) {
            FilmProfile.KODACHROME_64 -> ColorMatrix(floatArrayOf(
                1.18f, -0.05f, 0f, 0f, -12f,
                0f, 1.05f, 0.02f, 0f, -6f,
                0f, 0.04f, 0.94f, 0f, 4f,
                0f, 0f, 0f, 1f, 0f
            ))
            FilmProfile.PORTRA_400 -> ColorMatrix(floatArrayOf(
                1.04f, 0.04f, 0f, 0f, 8f,
                0.02f, 1.02f, 0.02f, 0f, 6f,
                0f, 0.05f, 0.92f, 0f, 10f,
                0f, 0f, 0f, 1f, 0f
            ))
            FilmProfile.TRIX_RECIPROCITY -> ColorMatrix().apply {
                setSaturation(0f)
                postConcat(ColorMatrix(floatArrayOf(
                    1.28f, 0f, 0f, 0f, -24f,
                    0f, 1.28f, 0f, 0f, -24f,
                    0f, 0f, 1.28f, 0f, -24f,
                    0f, 0f, 0f, 1f, 0f
                )))
            }
            FilmProfile.CYANOTYPE -> ColorMatrix().apply {
                setSaturation(0f)
                postConcat(ColorMatrix(floatArrayOf(
                    0.45f, 0f, 0f, 0f, 0f,
                    0f, 0.85f, 0f, 0f, 10f,
                    0f, 0f, 1.42f, 0f, 38f,
                    0f, 0f, 0f, 1f, 0f
                )))
            }
            FilmProfile.INVERT_NEGATIVE -> ColorMatrix(floatArrayOf(
                -1f, 0f, 0f, 0f, 255f,
                0f, -1f, 0f, 0f, 255f,
                0f, 0f, -1f, 0f, 255f,
                0f, 0f, 0f, 1f, 0f
            ))
            else -> ColorMatrix()
        }
        if (evGain != 0f) {
            val scale = 2.0f.pow(evGain * 0.55f)
            matrix.postConcat(ColorMatrix(floatArrayOf(
                scale, 0f, 0f, 0f, 0f,
                0f, scale, 0f, 0f, 0f,
                0f, 0f, scale, 0f, 0f,
                0f, 0f, 0f, 1f, 0f
            )))
        }
        return ColorMatrixColorFilter(matrix)
    }

    fun applyProfile(source: Bitmap, profile: FilmProfile): Bitmap {
        if (profile == FilmProfile.NONE) return source
        val out = source.copy(Bitmap.Config.ARGB_8888, true)
        val canvas = Canvas(out)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        paint.colorFilter = colorFilterFor(profile, 0f)
        canvas.drawBitmap(out, 0f, 0f, paint)

        if (profile == FilmProfile.DATA_GLITCH) {
            applyControlledRowShift(out)
        }
        return out
    }

    private fun applyControlledRowShift(bitmap: Bitmap) {
        val w = bitmap.width
        val h = bitmap.height
        val rowBuffer = IntArray(w)
        val rng = Random(System.currentTimeMillis())
        repeat(14) {
            val y = rng.nextInt(h)
            val bandHeight = rng.nextInt(4, 24).coerceAtMost(h - y)
            val shift = rng.nextInt(-90, 90)
            for (dy in 0 until bandHeight) {
                bitmap.getPixels(rowBuffer, 0, w, 0, y + dy, w, 1)
                val shifted = IntArray(w) { x ->
                    rowBuffer[((x - shift) % w + w) % w]
                }
                bitmap.setPixels(shifted, 0, w, 0, y + dy, w, 1)
            }
        }
    }
}
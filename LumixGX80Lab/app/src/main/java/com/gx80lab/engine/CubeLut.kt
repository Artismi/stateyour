package com.gx80lab.engine

import android.graphics.Bitmap
import java.io.BufferedReader

/**
 * LUT colore in formato Adobe .cube (3D). Si applica alla foto vera, non al live.
 * Interpolazione trilineare. I .cube inclusi sono nostri (vedi assets/luts/NOTICES.txt);
 * l'utente può aggiungere i propri in Pictures/LumixGX80Lab/LUTS.
 */
class CubeLut private constructor(
    val title: String,
    private val n: Int,
    private val data: FloatArray // n*n*n*3, ordine: r più veloce
) {
    private fun sample(r: Float, g: Float, b: Float, out: FloatArray) {
        val m = n - 1
        val rf = r.coerceIn(0f, 1f) * m
        val gf = g.coerceIn(0f, 1f) * m
        val bf = b.coerceIn(0f, 1f) * m
        val r0 = rf.toInt().coerceIn(0, m); val r1 = (r0 + 1).coerceAtMost(m); val dr = rf - r0
        val g0 = gf.toInt().coerceIn(0, m); val g1 = (g0 + 1).coerceAtMost(m); val dg = gf - g0
        val b0 = bf.toInt().coerceIn(0, m); val b1 = (b0 + 1).coerceAtMost(m); val db = bf - b0
        var or = 0f; var og = 0f; var ob = 0f
        var c = 0
        while (c < 8) {
            val rx = if (c and 1 == 0) r0 else r1
            val gx = if (c and 2 == 0) g0 else g1
            val bx = if (c and 4 == 0) b0 else b1
            val wr = if (c and 1 == 0) 1 - dr else dr
            val wg = if (c and 2 == 0) 1 - dg else dg
            val wb = if (c and 4 == 0) 1 - db else db
            val w = wr * wg * wb
            if (w > 0f) {
                val idx = ((bx * n + gx) * n + rx) * 3
                or += w * data[idx]; og += w * data[idx + 1]; ob += w * data[idx + 2]
            }
            c++
        }
        out[0] = or; out[1] = og; out[2] = ob
    }

    /** Applica la LUT a una copia del bitmap. */
    fun apply(source: Bitmap): Bitmap {
        val w = source.width; val h = source.height
        val out = source.copy(Bitmap.Config.ARGB_8888, true)
        val row = IntArray(w)
        val rgb = FloatArray(3)
        var y = 0
        while (y < h) {
            out.getPixels(row, 0, w, 0, y, w, 1)
            var x = 0
            while (x < w) {
                val p = row[x]
                val a = p ushr 24 and 0xFF
                sample((p ushr 16 and 0xFF) / 255f, (p ushr 8 and 0xFF) / 255f, (p and 0xFF) / 255f, rgb)
                val rr = (rgb[0] * 255f + 0.5f).toInt().coerceIn(0, 255)
                val gg = (rgb[1] * 255f + 0.5f).toInt().coerceIn(0, 255)
                val bb = (rgb[2] * 255f + 0.5f).toInt().coerceIn(0, 255)
                row[x] = (a shl 24) or (rr shl 16) or (gg shl 8) or bb
                x++
            }
            out.setPixels(row, 0, w, 0, y, w, 1)
            y++
        }
        return out
    }

    companion object {
        fun parse(reader: BufferedReader, fallbackTitle: String): CubeLut? {
            var n = 0
            var title = fallbackTitle
            val values = ArrayList<Float>(0)
            reader.forEachLine { raw ->
                val line = raw.trim()
                if (line.isEmpty() || line.startsWith("#")) return@forEachLine
                when {
                    line.startsWith("TITLE", true) ->
                        Regex("\"(.*)\"").find(line)?.groupValues?.get(1)?.let { if (it.isNotBlank()) title = it }
                    line.startsWith("LUT_3D_SIZE", true) ->
                        n = line.split(Regex("\\s+")).getOrNull(1)?.toIntOrNull() ?: 0
                    line.startsWith("LUT_1D_SIZE", true) -> return@forEachLine // non supportato
                    line.startsWith("DOMAIN_", true) || line.startsWith("LUT_", true) -> {}
                    else -> {
                        val parts = line.split(Regex("\\s+"))
                        if (parts.size >= 3) {
                            val r = parts[0].toFloatOrNull(); val g = parts[1].toFloatOrNull(); val b = parts[2].toFloatOrNull()
                            if (r != null && g != null && b != null) { values.add(r); values.add(g); values.add(b) }
                        }
                    }
                }
            }
            if (n < 2 || values.size != n * n * n * 3) return null
            return CubeLut(title, n, values.toFloatArray())
        }
    }
}

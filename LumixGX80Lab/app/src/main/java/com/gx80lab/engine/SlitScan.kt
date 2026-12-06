package com.gx80lab.engine

import android.graphics.*

/** Slit-scan: ad ogni fotogramma del live aggiunge la colonna centrale (o quella scelta) alla destra della precedente. */
class SlitScanRecorder(private val outWidth: Int = 1600) {
    var bitmap: Bitmap? = null
        private set
    private var canvas: Canvas? = null
    private var x = 0f
    val full get() = bitmap != null && x >= outWidth

    fun reset() { bitmap = null; canvas = null; x = 0f }

    /** Ritorna true finché c'è spazio. */
    fun add(frame: Bitmap, slitRatio: Float, columnPx: Int): Boolean {
        val h = (outWidth.toFloat() * frame.height / frame.width).toInt().coerceAtLeast(1)
        val b = bitmap ?: Bitmap.createBitmap(outWidth, h, Bitmap.Config.ARGB_8888).also {
            bitmap = it; canvas = Canvas(it); canvas!!.drawColor(Color.BLACK)
        }
        if (x >= outWidth) return false
        val srcX = (frame.width * slitRatio).toInt().coerceIn(0, frame.width - columnPx)
        val dstW = columnPx * outWidth.toFloat() / frame.width
        canvas!!.drawBitmap(frame, Rect(srcX, 0, srcX + columnPx, frame.height), RectF(x, 0f, x + dstW, b.height.toFloat()), Paint(Paint.FILTER_BITMAP_FLAG))
        x += dstW
        return x < outWidth
    }
}

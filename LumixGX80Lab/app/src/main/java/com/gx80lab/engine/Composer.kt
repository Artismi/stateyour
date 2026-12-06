package com.gx80lab.engine

import android.graphics.*
import com.gx80lab.camera.LiveCameraSettings
import java.io.File
import kotlin.math.max
import kotlin.math.roundToInt

/** Uno scatto vero, conservato a piena qualità su disco, con anteprima e miniatura in memoria. */
class Exposure(
    val id: Int,
    val label: String,
    val settings: LiveCameraSettings?,
    val file: File,
    val fullWidth: Int,
    val fullHeight: Int,
    val preview: Bitmap,
    val thumb: Bitmap
)

/** Un'operazione dell'immagine: l'esposizione [exposureId] entra nell'[area] con la [blend]. */
data class Op(val exposureId: Int, val area: List<MaskElement>, val blend: Blend)

/**
 * Immagine non distruttiva: lista di esposizioni + lista di operazioni.
 * Lo schermo usa un'anteprima (lato lungo [previewLong]); il salvataggio ricalcola tutto
 * alla piena risoluzione partendo dai JPEG originali.
 * Tutti i metodi vanno chiamati da un solo thread (il thread di calcolo).
 */
class Composer(private val dir: File, private val previewLong: Int = 1600) {
    val exposures = mutableListOf<Exposure>()
    val ops = mutableListOf<Op>()
    private var nextId = 1

    /** Proporzioni dell'immagine (larghezza/altezza): fissate dalla prima esposizione. */
    var aspect: Float? = null
        private set

    var preview: Bitmap = Bitmap.createBitmap(4, 3, Bitmap.Config.ARGB_8888)
        private set
    private var previewCanvas = Canvas(preview)

    init { dir.mkdirs() }

    fun isEmpty() = ops.isEmpty()

    // ---------------- Esposizioni ----------------

    /** Registra un JPEG della fotocamera. */
    fun addExposure(jpeg: ByteArray, label: String, settings: LiveCameraSettings?): Exposure {
        val file = File(dir, "exp_${System.nanoTime()}.jpg").apply { writeBytes(jpeg) }
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.path, bounds)
        require(bounds.outWidth > 0) { "JPEG non leggibile" }
        return register(file, bounds.outWidth, bounds.outHeight, label, settings, decodeScaled(file, previewLong))
    }

    /** Registra un'immagine calcolata (slit-scan, demo). */
    fun addExposure(bitmap: Bitmap, label: String, settings: LiveCameraSettings?): Exposure {
        val file = File(dir, "exp_${System.nanoTime()}.jpg")
        file.outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, 96, it) }
        return register(file, bitmap.width, bitmap.height, label, settings, scaleToLong(bitmap, previewLong))
    }

    private fun register(file: File, w: Int, h: Int, label: String, settings: LiveCameraSettings?, prev: Bitmap): Exposure {
        if (aspect == null) {
            aspect = w.toFloat() / h
            val (pw, ph) = fitLong(w, h, previewLong)
            preview = Bitmap.createBitmap(pw, ph, Bitmap.Config.ARGB_8888)
            previewCanvas = Canvas(preview)
        }
        val e = Exposure(nextId++, label, settings, file, w, h, prev, scaleToLong(prev, 200))
        exposures += e
        return e
    }

    fun exposure(id: Int) = exposures.firstOrNull { it.id == id }

    // ---------------- Operazioni ----------------

    fun apply(op: Op) {
        val src = exposure(op.exposureId) ?: return
        ops += op
        drawOp(previewCanvas, preview.width, preview.height, src.preview, op)
    }

    fun undo(): Boolean {
        if (ops.isEmpty()) return false
        ops.removeAt(ops.lastIndex)
        rerender()
        return true
    }

    fun clear() {
        ops.clear()
        exposures.forEach { it.file.delete() }
        exposures.clear()
        aspect = null
        preview = Bitmap.createBitmap(4, 3, Bitmap.Config.ARGB_8888)
        previewCanvas = Canvas(preview)
    }

    private fun rerender() {
        previewCanvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)
        for (op in ops) {
            val src = exposure(op.exposureId) ?: continue
            drawOp(previewCanvas, preview.width, preview.height, src.preview, op)
        }
    }

    /** Copia stabile dell'anteprima, da passare allo schermo. */
    fun snapshot(): Bitmap = preview.copy(Bitmap.Config.ARGB_8888, false)

    // ---------------- Salvataggio a piena risoluzione ----------------

    /** Ricalcola l'immagine alla risoluzione della prima esposizione (al massimo [maxLong] px), su nero. */
    fun renderFull(maxLong: Int = 6000): Bitmap {
        val first = exposures.firstOrNull() ?: return preview.copy(Bitmap.Config.ARGB_8888, true)
        val (w, h) = fitLong(first.fullWidth, first.fullHeight, maxLong)
        val out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(out)
        // le operazioni in sequenza, ognuna con la sua esposizione decodificata a piena risoluzione
        val layer = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val lc = Canvas(layer)
        for (op in ops) {
            val e = exposure(op.exposureId) ?: continue
            val src = decodeScaled(e.file, max(w, h))
            drawOp(lc, w, h, src, op)
            src.recycle()
        }
        c.drawColor(Color.BLACK)
        c.drawBitmap(layer, 0f, 0f, null)
        layer.recycle()
        return out
    }

    // ---------------- Disegno ----------------

    private fun drawOp(target: Canvas, w: Int, h: Int, src: Bitmap, op: Op) {
        val mask = MaskCanvas(w, h)
        mask.drawAll(op.area)
        val srcShader = BitmapShader(src, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP).apply {
            setLocalMatrix(coverMatrix(src.width, src.height, w, h))
        }
        val maskShader = BitmapShader(mask.bitmap, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply {
            shader = ComposeShader(srcShader, maskShader, PorterDuff.Mode.DST_IN)
            xfermode = op.blend.xfermode()
        }
        target.drawRect(0f, 0f, w.toFloat(), h.toFloat(), paint)
        mask.bitmap.recycle()
    }

    companion object {
        fun fitLong(w: Int, h: Int, long: Int): Pair<Int, Int> {
            val s = minOf(1f, long.toFloat() / max(w, h))
            return max(1, (w * s).roundToInt()) to max(1, (h * s).roundToInt())
        }

        /** Riempie w×h mantenendo le proporzioni (taglio centrato se diverse). */
        fun coverMatrix(sw: Int, sh: Int, w: Int, h: Int): Matrix {
            val s = max(w.toFloat() / sw, h.toFloat() / sh)
            return Matrix().apply {
                setScale(s, s)
                postTranslate((w - sw * s) / 2f, (h - sh * s) / 2f)
            }
        }

        fun scaleToLong(b: Bitmap, long: Int): Bitmap {
            val (w, h) = fitLong(b.width, b.height, long)
            return if (w == b.width && h == b.height) b.copy(Bitmap.Config.ARGB_8888, false)
            else Bitmap.createScaledBitmap(b, w, h, true)
        }

        fun decodeScaled(file: File, long: Int): Bitmap {
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeFile(file.path, bounds)
            var sample = 1
            while (max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= long) sample *= 2
            val b = BitmapFactory.decodeFile(file.path, BitmapFactory.Options().apply {
                inSampleSize = sample
                inPreferredConfig = Bitmap.Config.ARGB_8888
            }) ?: error("JPEG non leggibile")
            if (max(b.width, b.height) <= long) return b
            val (w, h) = fitLong(b.width, b.height, long)
            return Bitmap.createScaledBitmap(b, w, h, true).also { if (it !== b) b.recycle() }
        }
    }
}

package com.gx80lab.engine

import android.graphics.*
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.roundToInt

enum class ZoneBlendMode { SOFT_ALPHA, LIGHTEN, DARKEN, ADDITIVE }

/** Uno scatto vero della fotocamera, già ridimensionato alla tavola. */
class Layer(val id: Int, val bitmap: Bitmap, val label: String)

/** Pennello: dimensione in frazione della larghezza, durezza 0..1, intensità per passata 0..1. */
data class BrushSpec(
    val size: Float,
    val hardness: Float,
    val intensity: Float,
    val blend: ZoneBlendMode
)

/**
 * Tavola composita ad alta risoluzione.
 * Il primo scatto è la base; dagli scatti successivi si dipinge (pennello o zone) con bordi sfumati.
 */
class VirtualSensorEngine(private val maxLongSide: Int = 3072) {
    var compositePlate: Bitmap = Bitmap.createBitmap(1280, 960, Bitmap.Config.ARGB_8888)
        private set
    val width get() = compositePlate.width
    val height get() = compositePlate.height
    private var plateCanvas = Canvas(compositePlate)

    val layers = mutableListOf<Layer>()
    private var nextId = 1
    private var undoSnapshot: Bitmap? = null

    private var slitCursorX = 0f

    init { resetPlate() }

    // ---------------- Strati ----------------

    /** Aggiunge uno scatto. Il primo diventa la base e fissa la risoluzione della tavola. */
    /** Numero di gesti di esposizione già fusi nella tavola. */
    var exposures = 0
        private set

    /** Vero mentre un'esposizione viene fusa in background (blocca il cambio di proporzioni). */
    @Volatile var exposing = false
        private set

    fun hasContent() = exposing || exposures > 0 || layers.isNotEmpty()

    private fun resizePlate(w: Int, h: Int) {
        compositePlate = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        plateCanvas = Canvas(compositePlate)
        undoSnapshot = null
        resetPlate()
    }

    /** Finché la tavola è vuota, ne adatta le proporzioni a quelle del live. */
    fun matchAspect(w: Int, h: Int) {
        if (hasContent() || w <= 0 || h <= 0) return
        val newH = (1280f * h / w).roundToInt()
        if (width != 1280 || height != newH) resizePlate(1280, newH)
    }

    /**
     * Aggiunge uno scatto come strato. Se la tavola è vuota ne fissa la risoluzione;
     * [asBase] lo stende su tutta la tavola.
     */
    fun addLayer(source: Bitmap, label: String, asBase: Boolean = true, maxLayers: Int = 4): Layer {
        if (!hasContent()) {
            val (w, h) = fit(source.width, source.height)
            resizePlate(w, h)
        }
        val scaled = if (source.width == width && source.height == height) source
        else Bitmap.createScaledBitmap(source, width, height, true)
        val layer = Layer(nextId++, scaled, label)
        if (layers.size >= maxLayers) layers.removeAt(0)
        layers += layer
        if (asBase && layers.size == 1 && exposures == 0) useAsBase(layer)
        return layer
    }

    /**
     * Gesto di esposizione: dalla foto vera entra nella tavola solo la parte dipinta,
     * con bordo morbido. [strokes] sono tratti in coordinate normalizzate; [full] espone tutto il fotogramma.
     */
    fun exposeGesture(source: Bitmap, strokes: List<List<PointF>>, spec: BrushSpec, profile: FilmProfile, full: Boolean = false) {
        val first = !hasContent()
        exposing = true
        try { exposeGestureInner(source, strokes, spec, profile, full, first) } finally { exposing = false }
    }

    private fun exposeGestureInner(source: Bitmap, strokes: List<List<PointF>>, spec: BrushSpec, profile: FilmProfile, full: Boolean, first: Boolean) {
        if (first) {
            val (w, h) = fit(source.width, source.height)
            resizePlate(w, h)
        }
        snapshot()
        val shader = sourceShader(source, profile)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply { xfermode = xfer(spec.blend) }
        if (full || strokes.isEmpty()) {
            paint.shader = shader
            plateCanvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), paint)
        } else {
            val mask = Bitmap.createBitmap(width, height, Bitmap.Config.ALPHA_8)
            val mc = Canvas(mask)
            val radius = max(2f, spec.size * width)
            val spacing = max(1f, radius * SPACING)
            val hard = spec.hardness.coerceIn(0f, 0.98f)
            val perDab = 1f - (1f - spec.intensity.coerceIn(0.01f, 1f)).pow(SPACING)
            val alpha = (perDab * 255).roundToInt().coerceIn(1, 255)
            val dabPaint = Paint(Paint.ANTI_ALIAS_FLAG)
            fun dab(x: Float, y: Float) {
                dabPaint.shader = RadialGradient(
                    x, y, radius,
                    intArrayOf(Color.BLACK, Color.BLACK, Color.argb(90, 0, 0, 0), Color.TRANSPARENT),
                    floatArrayOf(0f, hard, hard + (1 - hard) * 0.5f, 1f),
                    Shader.TileMode.CLAMP
                )
                dabPaint.alpha = alpha
                mc.drawCircle(x, y, radius, dabPaint)
            }
            for (stroke in strokes) {
                if (stroke.isEmpty()) continue
                var lx = stroke[0].x * width
                var ly = stroke[0].y * height
                dab(lx, ly)
                var carry = 0f
                for (k in 1 until stroke.size) {
                    val x = stroke[k].x * width
                    val y = stroke[k].y * height
                    val dist = hypot(x - lx, y - ly)
                    var d = spacing - carry
                    while (d <= dist) {
                        val t = d / dist
                        dab(lx + (x - lx) * t, ly + (y - ly) * t)
                        d += spacing
                    }
                    carry = dist - (d - spacing)
                    lx = x; ly = y
                }
            }
            paint.shader = ComposeShader(shader, BitmapShader(mask, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP), PorterDuff.Mode.DST_IN)
            plateCanvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), paint)
            mask.recycle()
        }
        exposures++
    }

    /** Ricomincia da zero: tavola vuota, nessuna esposizione, nessuno strato. */
    fun newImage() {
        layers.clear()
        exposures = 0
        undoSnapshot = null
        resetPlate()
    }

    fun removeLayer(layer: Layer) {
        layers.remove(layer)
        if (layers.isEmpty()) resetPlate()
    }

    /** Ricopre tutta la tavola con lo strato (ripartenza pulita). */
    fun useAsBase(layer: Layer) {
        snapshot()
        plateCanvas.drawColor(Color.BLACK, PorterDuff.Mode.SRC)
        plateCanvas.drawBitmap(layer.bitmap, 0f, 0f, null)
    }

    private fun fit(w: Int, h: Int): Pair<Int, Int> {
        val scale = minOf(1f, maxLongSide.toFloat() / max(w, h))
        return (w * scale).roundToInt() to (h * scale).roundToInt()
    }

    fun resetPlate() {
        plateCanvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)
        slitCursorX = 0f
    }

    /** Svuota il lavoro: torna alla base se c'è, altrimenti tavola trasparente. */
    fun clearWork() {
        snapshot()
        val base = layers.firstOrNull()
        if (base != null) {
            plateCanvas.drawColor(Color.BLACK, PorterDuff.Mode.SRC)
            plateCanvas.drawBitmap(base.bitmap, 0f, 0f, null)
        } else resetPlate()
        slitCursorX = 0f
    }

    // ---------------- Annulla ----------------

    private fun snapshot() {
        val snap = undoSnapshot
        if (snap != null && snap.width == width && snap.height == height) {
            Canvas(snap).drawBitmap(compositePlate, 0f, 0f, Paint().apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC) })
        } else {
            snap?.recycle()
            undoSnapshot = compositePlate.copy(Bitmap.Config.ARGB_8888, true)
        }
    }

    fun undo(): Boolean {
        val snap = undoSnapshot ?: return false
        if (snap.width != width || snap.height != height) return false
        val tmp = compositePlate.copy(Bitmap.Config.ARGB_8888, true)
        plateCanvas.drawBitmap(snap, 0f, 0f, Paint().apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC) })
        snap.recycle()
        undoSnapshot = tmp
        return true
    }

    // ---------------- Fusione ----------------

    private fun xfer(blend: ZoneBlendMode): Xfermode? = when (blend) {
        ZoneBlendMode.SOFT_ALPHA -> null
        ZoneBlendMode.ADDITIVE -> PorterDuffXfermode(PorterDuff.Mode.ADD)
        ZoneBlendMode.LIGHTEN -> PorterDuffXfermode(PorterDuff.Mode.LIGHTEN)
        ZoneBlendMode.DARKEN -> PorterDuffXfermode(PorterDuff.Mode.DARKEN)
    }

    private fun sourceShader(source: Bitmap, profile: FilmProfile): Shader {
        val src = if (profile == FilmProfile.NONE) source else FilmEmulationEngine.applyProfile(source, profile)
        return BitmapShader(src, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP).apply {
            setLocalMatrix(Matrix().apply {
                setScale(width.toFloat() / src.width, height.toFloat() / src.height)
            })
        }
    }

    // ---------------- Pennello sfumato ----------------

    private var strokeShader: Shader? = null
    private var strokeSpec: BrushSpec? = null
    private var lastX = 0f
    private var lastY = 0f
    private var carry = 0f
    private val dabPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

    fun brushStart(source: Bitmap, nx: Float, ny: Float, spec: BrushSpec, profile: FilmProfile) {
        snapshot()
        strokeShader = sourceShader(source, profile)
        strokeSpec = spec
        lastX = nx * width
        lastY = ny * height
        carry = 0f
        dab(lastX, lastY)
    }

    fun brushMove(nx: Float, ny: Float) {
        val spec = strokeSpec ?: return
        val x = nx * width
        val y = ny * height
        val radius = spec.size * width
        val spacing = max(1f, radius * SPACING)
        val dist = hypot(x - lastX, y - lastY)
        var d = spacing - carry
        while (d <= dist) {
            val t = d / dist
            dab(lastX + (x - lastX) * t, lastY + (y - lastY) * t)
            d += spacing
        }
        carry = dist - (d - spacing)
        lastX = x
        lastY = y
    }

    fun brushEnd() {
        strokeShader = null
        strokeSpec = null
    }

    private fun dab(x: Float, y: Float) {
        val spec = strokeSpec ?: return
        val shader = strokeShader ?: return
        val radius = max(2f, spec.size * width)
        val hard = spec.hardness.coerceIn(0f, 0.98f)
        // Maschera radiale: piena fino alla durezza, poi sfuma a zero sul bordo (curva morbida)
        val stops = floatArrayOf(0f, hard, hard + (1 - hard) * 0.5f, 1f)
        val colors = intArrayOf(Color.BLACK, Color.BLACK, Color.argb(90, 0, 0, 0), Color.TRANSPARENT)
        val mask = RadialGradient(x, y, radius, colors, stops, Shader.TileMode.CLAMP)
        dabPaint.shader = ComposeShader(shader, mask, PorterDuff.Mode.DST_IN)
        dabPaint.xfermode = xfer(spec.blend)
        // Intensità per passata: ogni punto riceve ~1/SPACING tocchi
        val perDab = 1f - (1f - spec.intensity.coerceIn(0.01f, 1f)).pow(SPACING)
        dabPaint.alpha = (perDab * 255).roundToInt().coerceIn(1, 255)
        plateCanvas.drawCircle(x, y, radius, dabPaint)
    }

    // ---------------- Zone sfumate ----------------

    /** Fonde lo strato nella zona [rect normalizzato], con bordo sfumato (feather 0..0.5 della larghezza). */
    fun applyZone(source: Bitmap, rect: RectF, feather: Float, blend: ZoneBlendMode, profile: FilmProfile) {
        snapshot()
        val maskW = 320
        val maskH = (maskW * height.toFloat() / width).roundToInt().coerceAtLeast(1)
        val mask = Bitmap.createBitmap(maskW, maskH, Bitmap.Config.ARGB_8888)
        val px = IntArray(maskW * maskH)
        val f = feather.coerceAtLeast(0.0001f)
        val aspect = height.toFloat() / width
        for (j in 0 until maskH) {
            val v = (j + 0.5f) / maskH
            for (i in 0 until maskW) {
                val u = (i + 0.5f) / maskW
                // distanza (in unità di larghezza) dentro il rettangolo; i bordi sull'immagine non sfumano
                val dl = if (rect.left <= 0f) 1f else (u - rect.left)
                val dr = if (rect.right >= 1f) 1f else (rect.right - u)
                val dt = if (rect.top <= 0f) 1f else (v - rect.top) * aspect
                val db = if (rect.bottom >= 1f) 1f else (rect.bottom - v) * aspect
                val inside = minOf(dl, dr, dt, db)
                // sfuma a cavallo del bordo: metà fuori, metà dentro
                val t = ((inside + f / 2) / f).coerceIn(0f, 1f)
                val a = t * t * (3 - 2 * t)
                px[j * maskW + i] = Color.argb((a * 255).roundToInt(), 0, 0, 0)
            }
        }
        mask.setPixels(px, 0, maskW, 0, 0, maskW, maskH)
        val maskShader = BitmapShader(mask, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP).apply {
            setLocalMatrix(Matrix().apply { setScale(width.toFloat() / maskW, height.toFloat() / maskH) })
        }
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG).apply {
            shader = ComposeShader(sourceShader(source, profile), maskShader, PorterDuff.Mode.DST_IN)
            xfermode = xfer(blend)
        }
        plateCanvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), paint)
        mask.recycle()
    }

    // ---------------- Slit-scan (dal live) ----------------

    fun appendSlitScanColumn(liveFrame: Bitmap, slitRatioX: Float, sliceWidthPx: Int, profile: FilmProfile) {
        val srcX = (liveFrame.width * slitRatioX).toInt().coerceIn(0, liveFrame.width - sliceWidthPx)
        val srcRect = Rect(srcX, 0, srcX + sliceWidthPx, liveFrame.height)
        val scale = width.toFloat() / liveFrame.width
        val dstW = sliceWidthPx * scale
        if (slitCursorX >= width) slitCursorX = 0f
        val dst = RectF(slitCursorX, 0f, slitCursorX + dstW, height.toFloat())
        val paint = Paint(Paint.FILTER_BITMAP_FLAG).apply { colorFilter = FilmEmulationEngine.colorFilterFor(profile, 0f) }
        plateCanvas.drawBitmap(liveFrame, srcRect, dst, paint)
        slitCursorX += dstW
    }

    /** Tavola appiattita su fondo nero, per il salvataggio. */
    fun flattened(): Bitmap {
        val out = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        Canvas(out).apply {
            drawColor(Color.BLACK)
            drawBitmap(compositePlate, 0f, 0f, null)
        }
        return out
    }

    companion object {
        private const val SPACING = 0.15f
    }
}

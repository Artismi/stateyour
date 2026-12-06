package com.gx80lab.engine

import android.graphics.*

enum class ZoneBlendMode { ADDITIVE, LIGHTEN, DARKEN, SOFT_ALPHA }

class VirtualSensorEngine(val width: Int = 1280, val height: Int = 854) {
    val compositePlate: Bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    private val plateCanvas = Canvas(compositePlate)
    private var slitCursorX = 0

    init {
        resetPlate()
    }

    fun resetPlate() {
        // Trasparente: il live resta visibile sotto finché non ci si dipinge sopra
        plateCanvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)
        slitCursorX = 0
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

    fun applyMaskedZone(source: Bitmap, maskRect: RectF, blend: ZoneBlendMode) {
        val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        paint.xfermode = when (blend) {
            ZoneBlendMode.ADDITIVE -> PorterDuffXfermode(PorterDuff.Mode.ADD)
            ZoneBlendMode.LIGHTEN -> PorterDuffXfermode(PorterDuff.Mode.LIGHTEN)
            ZoneBlendMode.DARKEN -> PorterDuffXfermode(PorterDuff.Mode.DARKEN)
            ZoneBlendMode.SOFT_ALPHA -> null
        }
        if (blend == ZoneBlendMode.SOFT_ALPHA) paint.alpha = 210

        plateCanvas.save()
        plateCanvas.clipRect(maskRect)
        plateCanvas.drawBitmap(source, null, Rect(0, 0, width, height), paint)
        plateCanvas.restore()
    }

    fun applyMatrixSector(source: Bitmap, index: Int, cols: Int = 3, rows: Int = 3) {
        val col = index % cols
        val row = index / cols
        val sw = width.toFloat() / cols
        val sh = height.toFloat() / rows
        val sector = RectF(col * sw, row * sh, (col + 1) * sw, (row + 1) * sh)
        applyMaskedZone(source, sector, ZoneBlendMode.SOFT_ALPHA)
    }

    private var lastBrushX = 0f
    private var lastBrushY = 0f
    private var lastMidX = 0f
    private var lastMidY = 0f
    private val shaderMatrix = Matrix()
    private val slitPaint = Paint(Paint.ANTI_ALIAS_FLAG)

    fun paintLightBrushStart(
        liveFrame: Bitmap,
        x: Float,
        y: Float,
        radius: Float,
        profile: FilmProfile = FilmProfile.NONE,
        evGain: Float = 0f
    ) {
        val paint = createAlignedBitmapPaint(liveFrame, radius, stroke = false, profile = profile, evGain = evGain)
        plateCanvas.drawCircle(x, y, radius, paint)
        lastBrushX = x
        lastBrushY = y
        lastMidX = x
        lastMidY = y
    }

    fun paintLightBrushMove(
        liveFrame: Bitmap,
        x: Float,
        y: Float,
        radius: Float,
        profile: FilmProfile = FilmProfile.NONE,
        evGain: Float = 0f
    ) {
        val midX = (lastBrushX + x) * 0.5f
        val midY = (lastBrushY + y) * 0.5f
        val paint = createAlignedBitmapPaint(liveFrame, radius, stroke = true, profile = profile, evGain = evGain)
        val path = Path().apply {
            moveTo(lastMidX, lastMidY)
            quadTo(lastBrushX, lastBrushY, midX, midY)
        }
        plateCanvas.drawPath(path, paint)
        lastBrushX = x
        lastBrushY = y
        lastMidX = midX
        lastMidY = midY
    }

    fun paintLightBrushEnd() {
        lastMidX = lastBrushX
        lastMidY = lastBrushY
    }

    private fun createAlignedBitmapPaint(
        liveFrame: Bitmap,
        radius: Float,
        stroke: Boolean,
        profile: FilmProfile,
        evGain: Float
    ): Paint {
        val shader = BitmapShader(liveFrame, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
        shaderMatrix.reset()
        shaderMatrix.setScale(
            width.toFloat() / liveFrame.width.coerceAtLeast(1),
            height.toFloat() / liveFrame.height.coerceAtLeast(1)
        )
        shader.setLocalMatrix(shaderMatrix)

        return Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.shader = shader
            this.colorFilter = FilmEmulationEngine.colorFilterFor(profile, evGain)
            if (stroke) {
                style = Paint.Style.STROKE
                strokeWidth = radius * 2f
                strokeCap = Paint.Cap.ROUND
                strokeJoin = Paint.Join.ROUND
            } else {
                style = Paint.Style.FILL
            }
        }
    }

    fun appendSlitScanColumn(
        liveFrame: Bitmap,
        slitRatioX: Float = 0.5f,
        sliceWidthPx: Int = 2,
        profile: FilmProfile = FilmProfile.NONE,
        evGain: Float = 0f
    ) {
        val srcX = (liveFrame.width * slitRatioX).toInt().coerceIn(0, liveFrame.width - sliceWidthPx)
        val srcRect = Rect(srcX, 0, srcX + sliceWidthPx, liveFrame.height)
        val dstX = slitCursorX % width
        val dstRect = Rect(dstX, 0, dstX + sliceWidthPx, height)
        slitPaint.colorFilter = FilmEmulationEngine.colorFilterFor(profile, evGain)
        plateCanvas.drawBitmap(liveFrame, srcRect, dstRect, slitPaint)
        slitCursorX += sliceWidthPx
    }
}
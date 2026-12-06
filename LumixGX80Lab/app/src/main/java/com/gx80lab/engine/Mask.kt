package com.gx80lab.engine

import android.graphics.*
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.roundToInt

/** Come un'esposizione si combina con la luce già presente. */
enum class Blend(val label: String) {
    NORMAL("Normale"),
    LIGHTEN("Schiarisci"),
    DARKEN("Scurisci"),
    ADD("Somma luce");

    fun xfermode(): Xfermode? = when (this) {
        NORMAL -> null
        LIGHTEN -> PorterDuffXfermode(PorterDuff.Mode.LIGHTEN)
        DARKEN -> PorterDuffXfermode(PorterDuff.Mode.DARKEN)
        ADD -> PorterDuffXfermode(PorterDuff.Mode.ADD)
    }
}

/** Parte di un'area, in coordinate normalizzate (0..1) dell'immagine: identica a ogni risoluzione. */
sealed interface MaskElement {
    /** Tratto di pennello: size = raggio in frazione della larghezza; hardness 0 = bordo morbidissimo. */
    data class Stroke(val points: List<PointF>, val size: Float, val hardness: Float, val intensity: Float) : MaskElement

    /** Sfumatura lineare: piena in [from], vuota in [to] (filtro graduato). */
    data class Linear(val from: PointF, val to: PointF) : MaskElement

    /** L'intero fotogramma. */
    data object Full : MaskElement
}

/**
 * Disegna aree in una maschera ALPHA_8. Usata sia per l'anteprima (velatura ambra)
 * sia per il risultato: ciò che vedi in attesa è ciò che entrerà.
 */
class MaskCanvas(val width: Int, val height: Int) {
    val bitmap: Bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ALPHA_8)
    private val canvas = Canvas(bitmap)
    private val dabPaint = Paint(Paint.ANTI_ALIAS_FLAG)

    fun clear() = canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)

    fun drawAll(elements: List<MaskElement>) = elements.forEach { draw(it) }

    fun draw(e: MaskElement) {
        when (e) {
            is MaskElement.Full -> canvas.drawColor(Color.BLACK)
            is MaskElement.Linear -> drawLinear(e)
            is MaskElement.Stroke -> {
                if (e.points.isEmpty()) return
                val s = StrokeState(e)
                dab(s, e.points[0].x * width, e.points[0].y * height)
                for (k in 1 until e.points.size) strokeTo(s, e.points[k])
            }
        }
    }

    // ---- tratto incrementale (per l'anteprima mentre il dito si muove) ----

    inner class StrokeState(val spec: MaskElement.Stroke) {
        val radius = max(1.5f, spec.size * width)
        val spacing = max(1f, radius * SPACING)
        val alpha = run {
            // intensità per passata: ogni punto riceve circa 2/SPACING tocchi
            val per = 1f - (1f - spec.intensity.coerceIn(0.02f, 1f)).pow(SPACING / 2f)
            (per * 255).roundToInt().coerceIn(1, 255)
        }
        val stops: FloatArray
        val colors: IntArray

        init {
            // profilo morbido: pieno fino alla durezza, poi smoothstep fino al bordo
            val h = spec.hardness.coerceIn(0f, 0.97f)
            val n = 6
            stops = FloatArray(n + 1) { i -> if (i == 0) 0f else h + (1 - h) * (i - 1) / (n - 1).toFloat() }
            colors = IntArray(n + 1) { i ->
                if (i == 0) Color.BLACK else {
                    val t = (i - 1) / (n - 1).toFloat()
                    val a = 1f - t * t * (3 - 2 * t)
                    Color.argb((a * 255).roundToInt(), 0, 0, 0)
                }
            }
        }

        var lastX = Float.NaN
        var lastY = Float.NaN
        var carry = 0f
    }

    fun beginStroke(spec: MaskElement.Stroke, start: PointF): StrokeState {
        val s = StrokeState(spec)
        dab(s, start.x * width, start.y * height)
        return s
    }

    fun strokeTo(s: StrokeState, p: PointF) {
        val x = p.x * width
        val y = p.y * height
        val dist = hypot(x - s.lastX, y - s.lastY)
        if (dist <= 0f) return
        var d = s.spacing - s.carry
        val lx = s.lastX
        val ly = s.lastY
        while (d <= dist) {
            val t = d / dist
            dabAt(s, lx + (x - lx) * t, ly + (y - ly) * t)
            d += s.spacing
        }
        s.carry = dist - (d - s.spacing)
        s.lastX = x
        s.lastY = y
    }

    private fun dab(s: StrokeState, x: Float, y: Float) {
        dabAt(s, x, y)
        s.lastX = x
        s.lastY = y
        s.carry = 0f
    }

    private fun dabAt(s: StrokeState, x: Float, y: Float) {
        dabPaint.shader = RadialGradient(x, y, s.radius, s.colors, s.stops, Shader.TileMode.CLAMP)
        dabPaint.alpha = s.alpha
        canvas.drawCircle(x, y, s.radius, dabPaint)
    }

    private fun drawLinear(e: MaskElement.Linear) {
        val x0 = e.from.x * width
        val y0 = e.from.y * height
        var x1 = e.to.x * width
        var y1 = e.to.y * height
        if (hypot(x1 - x0, y1 - y0) < 1f) { x1 = x0; y1 = y0 + 1f }
        val n = 6
        val colors = IntArray(n) { i ->
            val t = i / (n - 1).toFloat()
            val a = 1f - t * t * (3 - 2 * t)
            Color.argb((a * 255).roundToInt(), 0, 0, 0)
        }
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            shader = LinearGradient(x0, y0, x1, y1, colors, null, Shader.TileMode.CLAMP)
        }
        canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), paint)
    }

    companion object {
        const val SPACING = 0.12f
    }
}

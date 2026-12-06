package com.gx80lab.ui

import android.graphics.Bitmap
import android.graphics.RectF
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gx80lab.camera.ExposureScale
import com.gx80lab.camera.LiveCameraSettings
import com.gx80lab.engine.FilmProfile
import com.gx80lab.engine.ZoneBlendMode
import kotlin.math.roundToInt

/** Modalità creative: una sola attiva alla volta; tutte condividono esposizione, pellicola e strati. */
enum class LabMode(val label: String) {
    GESTURE("Gesto di luce"),
    BRUSH("Ritocco"),
    ZONE("Zone"),
    SLIT("Slit-scan"),
    FOCUS("Fuoco mosso"),
    TRIGGER("Scatto a suono")
}

enum class CameraType(val label: String) { GX80("Panasonic GX80"), SONY("Sony a6000") }

enum class PreviewView(val label: String) { RESULT("Risultato"), LAYER("Strato attivo"), LIVE("Live") }

object LabOptions {
    val films = listOf(
        FilmProfile.NONE to "STD",
        FilmProfile.KODACHROME_64 to "Kodachrome",
        FilmProfile.PORTRA_400 to "Portra",
        FilmProfile.TRIX_RECIPROCITY to "Tri-X",
        FilmProfile.CYANOTYPE to "Ciano",
        FilmProfile.INVERT_NEGATIVE to "Negativo",
        FilmProfile.DATA_GLITCH to "Glitch"
    )
    val zones = listOf(
        "Sinistra" to RectF(0f, 0f, 0.5f, 1f),
        "Destra" to RectF(0.5f, 0f, 1f, 1f),
        "Alto" to RectF(0f, 0f, 1f, 0.5f),
        "Basso" to RectF(0f, 0.5f, 1f, 1f),
        "Centro" to RectF(0.25f, 0.2f, 0.75f, 0.8f),
        "Tutto" to RectF(0f, 0f, 1f, 1f)
    )
    val blends = listOf(
        ZoneBlendMode.SOFT_ALPHA to "Normale",
        ZoneBlendMode.LIGHTEN to "Schiarisci",
        ZoneBlendMode.DARKEN to "Scurisci",
        ZoneBlendMode.ADDITIVE to "Somma luce"
    )
}

data class LayerInfo(val id: Int, val label: String)

/** Stato unico di tutte le regolazioni. */
data class LabState(
    val cameraType: CameraType = CameraType.GX80,
    val camera: LiveCameraSettings = LiveCameraSettings(),
    val film: FilmProfile = FilmProfile.NONE,
    val mode: LabMode = LabMode.GESTURE,
    val shootOnRelease: Boolean = true,
    val showLiveUnder: Boolean = true,
    val brushSize: Float = 0.06f,
    val brushHardness: Float = 0.2f,
    val brushIntensity: Float = 0.7f,
    val brushBlend: ZoneBlendMode = ZoneBlendMode.SOFT_ALPHA,
    val slitPosition: Float = 0.5f,
    val slitWidth: Int = 2,
    val slitRunning: Boolean = false,
    val zoneIndex: Int = 0,
    val zoneFeather: Float = 0.15f,
    val zoneBlend: ZoneBlendMode = ZoneBlendMode.SOFT_ALPHA,
    val focusSteps: Int = 8,
    val audioThreshold: Int = 18000,
    val audioActive: Boolean = false,
    val view: PreviewView = PreviewView.RESULT,
    val plateOpacity: Float = 0.8f,
    val activeLayerId: Int? = null
)

/** Tutto ciò che la UI mostra (dati) e tutte le azioni (callback). */
class LabUi(
    val liveFrame: Bitmap?,
    val plate: Bitmap,
    val activeLayer: Bitmap?,
    val layers: List<LayerInfo>,
    val renderNonce: Int,
    val pendingStrokes: List<List<Offset>>,
    val queued: Int,
    val exposures: Int,
    val status: String,
    val connected: Boolean,
    val busy: Boolean,
    val cameraReadback: String,
    val log: List<String>,
    val state: LabState
)

class LabActions(
    val onStateChange: (LabState) -> Unit,
    val onConnect: () -> Unit,
    val onShootLayer: () -> Unit,
    val onShutterOnly: () -> Unit,
    val onCaptureZone: () -> Unit,
    val onGestureStart: (Float, Float) -> Unit,
    val onGestureMove: (Float, Float) -> Unit,
    val onGestureEnd: () -> Unit,
    val onExposeNow: () -> Unit,
    val onExposeFull: () -> Unit,
    val onDiscardStrokes: () -> Unit,
    val onNewImage: () -> Unit,
    val onBrushStart: (Float, Float) -> Unit,
    val onBrushMove: (Float, Float) -> Unit,
    val onBrushEnd: () -> Unit,
    val onUndo: () -> Unit,
    val onToggleSlitScan: (Boolean) -> Unit,
    val onFocusPullShot: () -> Unit,
    val onToggleAudioTrigger: (Boolean) -> Unit,
    val onUseAsBase: () -> Unit,
    val onDeleteLayer: () -> Unit,
    val onReadSettings: () -> Unit,
    val onSave: () -> Unit,
    val onClearWork: () -> Unit
)

// ---------- Stile: terminale leggibile ----------
private val Bg = Color(0xFF0A0A0A)
private val Panel = Color(0xFF121212)
private val Line = Color(0xFF2A2A2A)
private val Fg = Color(0xFFECE8E1)
private val Dim = Color(0xFF8C877F)
private val Amber = Color(0xFFFFB454)
private val Green = Color(0xFF7BD88F)
private val Mono = FontFamily.Monospace

@Composable
private fun T(text: String, color: Color = Fg, size: Int = 13, bold: Boolean = false, modifier: Modifier = Modifier) = Text(
    text,
    color = color,
    style = TextStyle(fontFamily = Mono, fontSize = size.sp, fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal),
    maxLines = 1,
    modifier = modifier
)

@Composable
fun Gx80LabScreen(ui: LabUi, act: LabActions) {
    val state = ui.state
    var menuOpen by remember { mutableStateOf(false) }
    var painting by remember { mutableStateOf(false) }
    var brushPointerPx by remember { mutableStateOf<Offset?>(null) }

    BackHandler(enabled = menuOpen || painting) {
        if (painting) { painting = false; menuOpen = true } else menuOpen = false
    }

    val modeAction: Pair<String, () -> Unit> = when (state.mode) {
        LabMode.GESTURE -> (if (state.shootOnRelease) "ESPONI TUTTO" else "◉ ESPONI") to
            (if (state.shootOnRelease) act.onExposeFull else act.onExposeNow)
        LabMode.BRUSH -> "RITOCCA" to { menuOpen = false; painting = true }
        LabMode.ZONE -> "FONDI ZONA" to act.onCaptureZone
        LabMode.SLIT -> (if (state.slitRunning) "FERMA" else "AVVIA") to { act.onToggleSlitScan(!state.slitRunning) }
        LabMode.FOCUS -> "AVVIA POSA" to act.onFocusPullShot
        LabMode.TRIGGER -> (if (state.audioActive) "SPEGNI" else "ASCOLTA") to { act.onToggleAudioTrigger(!state.audioActive) }
    }
    val gesture = state.mode == LabMode.GESTURE
    val view = if (painting) PreviewView.RESULT else state.view
    val plateAspect = ui.plate.width.toFloat() / ui.plate.height

    Column(
        Modifier
            .fillMaxSize()
            .background(Bg)
            .systemBarsPadding()
    ) {
        // Riga di stato
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            T(if (ui.connected) "●" else "○", color = if (ui.connected) Green else Dim)
            Spacer(Modifier.width(8.dp))
            T(ui.status, size = 12, modifier = Modifier.weight(1f))
            if (ui.busy) T(" …", color = Amber, size = 12, bold = true)
            T(" ${state.mode.label.uppercase()}", color = Amber, size = 12, bold = true)
        }

        // ---------- PREVIEW ----------
        Box(Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
            Box(
                Modifier
                    .aspectRatio(plateAspect)
                    .background(Color.Black)
                    .border(1.dp, if (painting) Amber else Line)
                    .pointerInput(painting, gesture) {
                        val start: (Float, Float) -> Unit = if (gesture) act.onGestureStart else act.onBrushStart
                        val move: (Float, Float) -> Unit = if (gesture) act.onGestureMove else act.onBrushMove
                        val end: () -> Unit = if (gesture) act.onGestureEnd else act.onBrushEnd
                        if (painting || gesture) {
                            detectDragGestures(
                                onDragStart = { p ->
                                    brushPointerPx = p
                                    start((p.x / size.width).coerceIn(0f, 1f), (p.y / size.height).coerceIn(0f, 1f))
                                },
                                onDrag = { change, _ ->
                                    change.consume()
                                    brushPointerPx = change.position
                                    move(
                                        (change.position.x / size.width).coerceIn(0f, 1f),
                                        (change.position.y / size.height).coerceIn(0f, 1f)
                                    )
                                },
                                onDragEnd = { brushPointerPx = null; end() },
                                onDragCancel = { brushPointerPx = null; end() }
                            )
                        }
                    }
            ) {
                Canvas(Modifier.fillMaxSize()) {
                    @Suppress("UNUSED_VARIABLE") val trigger = ui.renderNonce
                    val dst = IntSize(size.width.roundToInt(), size.height.roundToInt())
                    val noLayers = ui.layers.isEmpty()
                    when {
                        gesture && view == PreviewView.RESULT -> {
                            // Live sotto, tavola (solo le parti esposte) sopra, tratti in attesa in ambra
                            if (state.showLiveUnder) ui.liveFrame?.let {
                                drawImage(it.asImageBitmap(), dstOffset = IntOffset.Zero, dstSize = dst, alpha = 0.85f)
                            }
                            drawImage(ui.plate.asImageBitmap(), dstOffset = IntOffset.Zero, dstSize = dst)
                        }
                        view == PreviewView.LAYER && ui.activeLayer != null ->
                            drawImage(ui.activeLayer.asImageBitmap(), dstOffset = IntOffset.Zero, dstSize = dst)
                        view == PreviewView.LIVE || (noLayers && ui.liveFrame != null) -> {
                            ui.liveFrame?.let { drawImage(it.asImageBitmap(), dstOffset = IntOffset.Zero, dstSize = dst) }
                            drawImage(ui.plate.asImageBitmap(), dstOffset = IntOffset.Zero, dstSize = dst, alpha = state.plateOpacity)
                        }
                        else -> drawImage(ui.plate.asImageBitmap(), dstOffset = IntOffset.Zero, dstSize = dst)
                    }
                    if (state.mode == LabMode.SLIT) {
                        val x = size.width * state.slitPosition
                        drawLine(Amber.copy(alpha = 0.7f), Offset(x, 0f), Offset(x, size.height), 2f)
                    }
                    if (state.mode == LabMode.ZONE && !painting) {
                        val r = LabOptions.zones[state.zoneIndex].second
                        drawRect(
                            Amber,
                            topLeft = Offset(r.left * size.width, r.top * size.height),
                            size = Size(r.width() * size.width, r.height() * size.height),
                            style = Stroke(2f)
                        )
                    }
                    if (gesture) {
                        val w = state.brushSize * size.width * 2
                        ui.pendingStrokes.forEach { stroke ->
                            if (stroke.isEmpty()) return@forEach
                            val path = androidx.compose.ui.graphics.Path().apply {
                                moveTo(stroke[0].x * size.width, stroke[0].y * size.height)
                                stroke.drop(1).forEach { lineTo(it.x * size.width, it.y * size.height) }
                            }
                            drawPath(
                                path, Amber.copy(alpha = 0.35f),
                                style = Stroke(width = w, cap = androidx.compose.ui.graphics.StrokeCap.Round, join = androidx.compose.ui.graphics.StrokeJoin.Round)
                            )
                            if (stroke.size == 1) drawCircle(Amber.copy(alpha = 0.35f), w / 2, Offset(stroke[0].x * size.width, stroke[0].y * size.height))
                        }
                    }
                    if (painting || gesture) {
                        brushPointerPx?.let { pt ->
                            val radius = state.brushSize * size.width
                            drawCircle(Amber, radius = radius, center = pt, style = Stroke(2f))
                            drawCircle(Amber.copy(alpha = 0.5f), radius = radius * state.brushHardness.coerceAtLeast(0.05f), center = pt, style = Stroke(1f))
                        }
                    }
                }
            }
        }

        // Lettura esposizione
        Row(
            Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 14.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            val c = state.camera
            Readout("ISO", c.iso)
            Readout("T", c.shutterLabel)
            Readout("f", c.apertureLabel)
            Readout("WB", "${c.kelvin}K")
            Readout("EV", evLabel(c.exposureThirds))
            if (gesture) Readout("ESPOSIZIONI", "${ui.exposures}${if (ui.queued > 0) " +${ui.queued}" else ""}")
            else Readout("STRATI", "${ui.layers.size}")
            Readout("FILM", filmLabel(state.film))
        }

        if (!menuOpen) {
            Row(
                Modifier.fillMaxWidth().border(1.dp, Line).padding(12.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (gesture) {
                    TermButton("▴ MENU", Modifier.weight(1f)) { menuOpen = true }
                    TermButton("↶ ANNULLA", Modifier.weight(1.1f)) {
                        if (ui.pendingStrokes.isNotEmpty() && !state.shootOnRelease) act.onDiscardStrokes() else act.onUndo()
                    }
                    TermButton(modeAction.first, Modifier.weight(1.5f), primary = true, tall = true, enabled = !ui.busy || state.shootOnRelease) { modeAction.second() }
                    TermButton("SALVA", Modifier.weight(1f)) { act.onSave() }
                } else if (painting) {
                    TermButton("▴ MENU", Modifier.weight(1f)) { painting = false; menuOpen = true }
                    TermButton("↶ ANNULLA", Modifier.weight(1.2f)) { act.onUndo() }
                    TermButton("FINE ✓", Modifier.weight(1f), primary = true) { painting = false }
                } else {
                    TermButton("▴ MENU", Modifier.weight(1f)) { menuOpen = true }
                    TermButton(modeAction.first, Modifier.weight(1.3f)) { modeAction.second() }
                    TermButton("◉ SCATTA", Modifier.weight(1.3f), primary = true, tall = true, enabled = !ui.busy) { act.onShootLayer() }
                    TermButton("SALVA", Modifier.weight(1f)) { act.onSave() }
                }
            }
        }

        AnimatedVisibility(
            visible = menuOpen,
            enter = expandVertically(tween(220)) + fadeIn(),
            exit = shrinkVertically(tween(180)) + fadeOut()
        ) {
            ControlPanel(ui, act, modeAction, onClose = { menuOpen = false })
        }
    }
}

private fun evLabel(t: Int): String {
    val sign = if (t > 0) "+" else if (t < 0) "-" else "±"
    val a = kotlin.math.abs(t)
    return when {
        a % 3 == 0 -> "$sign${a / 3}"
        a < 3 -> "$sign${a % 3}/3"
        else -> "$sign${a / 3} ${a % 3}/3"
    }
}

private fun filmLabel(f: FilmProfile) = LabOptions.films.firstOrNull { it.first == f }?.second ?: "STD"

@Composable
private fun Readout(key: String, value: String) {
    Row(verticalAlignment = Alignment.Bottom) {
        T(key, color = Dim, size = 11)
        Spacer(Modifier.width(4.dp))
        T(value, size = 14, bold = true)
    }
}

@Composable
private fun ControlPanel(ui: LabUi, act: LabActions, modeAction: Pair<String, () -> Unit>, onClose: () -> Unit) {
    val state = ui.state
    val cam = state.camera
    val set = act.onStateChange
    Column(
        Modifier.fillMaxWidth().fillMaxHeight(0.62f).background(Panel).border(1.dp, Line)
    ) {
        Row(
            Modifier.fillMaxWidth().clickable { onClose() }.padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            T("REGOLAZIONI", color = Amber, size = 12, bold = true, modifier = Modifier.weight(1f))
            T("chiudi ▾", color = Dim, size = 12)
        }
        HorizontalDivider(color = Line)

        Column(
            Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 14.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(20.dp)
        ) {
            // 2 · MODALITÀ
            Section("MODALITÀ") {
                ChipRow(null, LabMode.entries.map { it to it.label }, state.mode) { set(state.copy(mode = it)) }
                when (state.mode) {
                    LabMode.GESTURE -> {
                        Hint("Dipingi sul live dove vuoi la luce: la fotocamera scatta con l'esposizione impostata e nella foto finale entra solo la parte dipinta, in alta qualità. Cambia esposizione e dipingi un'altra zona. Le parti mai dipinte restano nere.")
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            T("Scatta quando alzi il dito", modifier = Modifier.weight(1f))
                            Switch(
                                checked = state.shootOnRelease,
                                onCheckedChange = { set(state.copy(shootOnRelease = it)) },
                                colors = SwitchDefaults.colors(checkedTrackColor = Amber, checkedThumbColor = Color.Black)
                            )
                        }
                        if (!state.shootOnRelease) Hint("Fai più tratti, poi premi ◉ ESPONI per scattarli insieme.")
                        LabeledSlider("Dimensione pennello", "${(state.brushSize * 100).roundToInt()} %", state.brushSize, 0.01f..0.3f) {
                            set(state.copy(brushSize = it))
                        }
                        LabeledSlider("Durezza bordo", "${(state.brushHardness * 100).roundToInt()} %", state.brushHardness, 0f..1f) {
                            set(state.copy(brushHardness = it))
                        }
                        LabeledSlider("Intensità", "${(state.brushIntensity * 100).roundToInt()} %", state.brushIntensity, 0.05f..1f) {
                            set(state.copy(brushIntensity = it))
                        }
                        ChipRow("Dove si sovrappone a luce già esposta", LabOptions.blends, state.brushBlend) { set(state.copy(brushBlend = it)) }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            T("Live sotto le parti non esposte", modifier = Modifier.weight(1f))
                            Switch(
                                checked = state.showLiveUnder,
                                onCheckedChange = { set(state.copy(showLiveUnder = it)) },
                                colors = SwitchDefaults.colors(checkedTrackColor = Amber, checkedThumbColor = Color.Black)
                            )
                        }
                        TermButton("NUOVA IMMAGINE (svuota tutto)", Modifier.fillMaxWidth()) { act.onNewImage() }
                    }
                    LabMode.BRUSH -> {
                        Hint("Ritocco: dipingi dallo strato attivo (uno scatto già fatto) sulla tavola, a tutto schermo.")
                        LabeledSlider("Dimensione", "${(state.brushSize * 100).roundToInt()} %", state.brushSize, 0.01f..0.3f) {
                            set(state.copy(brushSize = it))
                        }
                        LabeledSlider("Durezza bordo", "${(state.brushHardness * 100).roundToInt()} %", state.brushHardness, 0f..1f) {
                            set(state.copy(brushHardness = it))
                        }
                        LabeledSlider("Intensità per passata", "${(state.brushIntensity * 100).roundToInt()} %", state.brushIntensity, 0.05f..1f) {
                            set(state.copy(brushIntensity = it))
                        }
                        ChipRow("Fusione", LabOptions.blends, state.brushBlend) { set(state.copy(brushBlend = it)) }
                    }
                    LabMode.ZONE -> {
                        Hint("Fonde lo strato attivo nella zona scelta, con passaggio sfumato (come un filtro graduato).")
                        ChipRow("Zona", LabOptions.zones.mapIndexed { i, z -> i to z.first }, state.zoneIndex) { set(state.copy(zoneIndex = it)) }
                        LabeledSlider("Sfumatura bordo", "${(state.zoneFeather * 100).roundToInt()} %", state.zoneFeather, 0f..0.5f) {
                            set(state.copy(zoneFeather = it))
                        }
                        ChipRow("Fusione", LabOptions.blends, state.zoneBlend) { set(state.copy(zoneBlend = it)) }
                    }
                    LabMode.SLIT -> {
                        Hint("Accumula una colonna del live per ogni fotogramma (qualità del live).")
                        LabeledSlider("Posizione fessura", "${(state.slitPosition * 100).roundToInt()} %", state.slitPosition, 0f..1f) {
                            set(state.copy(slitPosition = it))
                        }
                        LabeledSlider("Larghezza colonna", "${state.slitWidth} px", state.slitWidth.toFloat(), 1f..12f, steps = 10) {
                            set(state.copy(slitWidth = it.roundToInt()))
                        }
                    }
                    LabMode.FOCUS -> {
                        Hint(
                            if (state.cameraType == CameraType.SONY) "Non disponibile con la Sony (l'API non muove il fuoco)."
                            else "Scatta e fa scorrere il fuoco durante la posa. Usa un tempo di 1\" o più."
                        )
                        LabeledSlider("Passi di fuoco", "${state.focusSteps}", state.focusSteps.toFloat(), 2f..24f, steps = 21) {
                            set(state.copy(focusSteps = it.roundToInt()))
                        }
                    }
                    LabMode.TRIGGER -> {
                        Hint("Scatta da solo quando sente un suono forte.")
                        LabeledSlider(
                            "Sensibilità", "${100 - (state.audioThreshold - 2000) * 100 / 30000} %",
                            (34000 - state.audioThreshold).toFloat(), 2000f..32000f
                        ) { set(state.copy(audioThreshold = 34000 - it.roundToInt())) }
                    }
                }
                TermButton(modeAction.first, Modifier.fillMaxWidth(), primary = true, tall = true) { modeAction.second() }
            }

            // 1 · STRATI: ogni scatto vero è uno strato
            if (state.mode == LabMode.BRUSH || state.mode == LabMode.ZONE) Section("STRATI (scatti interi)") {
                Hint("Ogni SCATTA è una foto vera a piena qualità, con l'esposizione impostata sotto. Il primo scatto è la base; pennello e zone prendono la luce dallo strato attivo. Usa il treppiede.")
                TermButton(if (ui.busy) "SCATTO IN CORSO…" else "◉ SCATTA NUOVO STRATO", Modifier.fillMaxWidth(), primary = true, tall = true, enabled = !ui.busy) { act.onShootLayer() }
                if (ui.layers.isNotEmpty()) {
                    ChipRow("Strato attivo", ui.layers.mapIndexed { i, l -> l.id to "${i + 1}·${l.label}" }, state.activeLayerId) {
                        set(state.copy(activeLayerId = it))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        TermButton("USA COME BASE", Modifier.weight(1.3f)) { act.onUseAsBase() }
                        TermButton("↶ ANNULLA", Modifier.weight(1f)) { act.onUndo() }
                        TermButton("ELIMINA", Modifier.weight(1f)) { act.onDeleteLayer() }
                    }
                }
            }

            // 3 · ESPOSIZIONE
            Section("ESPOSIZIONE") {
                Hint("Inviata alla fotocamera. Tempo e apertura richiedono la ghiera su M; la compensazione EV vale in P/A/S.")
                ChipRow("Sensibilità ISO", ExposureScale.iso.map { it to it }, cam.iso) { set(state.copy(camera = cam.copy(iso = it))) }
                ChipRow("Tempo di posa", ExposureScale.shutter.map { it to it }, cam.shutterLabel) { set(state.copy(camera = cam.copy(shutterLabel = it))) }
                ChipRow("Apertura", ExposureScale.aperture.map { it to "f/$it" }, cam.apertureLabel) { set(state.copy(camera = cam.copy(apertureLabel = it))) }
                ChipRow("Bilanciamento bianco", ExposureScale.kelvin.map { it to "${it}K" }, cam.kelvin) { set(state.copy(camera = cam.copy(kelvin = it))) }
                LabeledSlider("Compensazione EV", evLabel(cam.exposureThirds), cam.exposureThirds.toFloat(), -9f..9f, steps = 17) {
                    set(state.copy(camera = cam.copy(exposureThirds = it.roundToInt())))
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        T("Letti dalla fotocamera", color = Dim, size = 11)
                        T(ui.cameraReadback.ifBlank { "—" }, size = 12, bold = true)
                    }
                    TermButton("↻ LEGGI", Modifier.width(96.dp)) { act.onReadSettings() }
                }
            }

            // 4 · PELLICOLA
            Section("PELLICOLA") {
                Hint("Applicata a pennello, zone, slit e al salvataggio.")
                ChipRow(null, LabOptions.films, state.film) { set(state.copy(film = it)) }
            }

            // 5 · TAVOLA
            Section("TAVOLA") {
                ChipRow("Vista", PreviewView.entries.map { it to it.label }, state.view) { set(state.copy(view = it)) }
                if (state.view == PreviewView.LIVE || ui.layers.isEmpty()) {
                    LabeledSlider("Opacità tavola sul live", "${(state.plateOpacity * 100).roundToInt()} %", state.plateOpacity, 0f..1f) {
                        set(state.copy(plateOpacity = it))
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    TermButton("SALVA IN GALLERIA", Modifier.weight(1.4f), primary = true) { act.onSave() }
                    if (state.mode == LabMode.GESTURE) TermButton("NUOVA IMMAGINE", Modifier.weight(1.4f)) { act.onNewImage() }
                    else TermButton("RIPARTI DALLA BASE", Modifier.weight(1.4f)) { act.onClearWork() }
                }
            }

            // 6 · FOTOCAMERA
            Section("FOTOCAMERA") {
                ChipRow(null, CameraType.entries.map { it to it.label }, state.cameraType) { set(state.copy(cameraType = it)) }
                Hint(
                    when {
                        ui.connected -> "Collegata. Se una regolazione non cambia, guarda il registro qui sotto."
                        state.cameraType == CameraType.GX80 ->
                            "1. GX80: ghiera su M. MENU/SET → Setup (chiave inglese) → Wi-Fi → Funzione Wi-Fi → Nuova connessione → Scatto e visione remoti.\n" +
                                "2. Telefono: Wi-Fi → rete GX80-… (resta connesso anche senza internet). Chiudi LUMIX Sync.\n" +
                                "3. Qui: COLLEGA, poi conferma sullo schermo della fotocamera."
                        else ->
                            "1. a6000: ghiera su M. MENU → Applicazione → Smart Remote Embedded (o Smart Remote Control).\n" +
                                "2. Telefono: Wi-Fi → rete DIRECT-…:ILCE-6000 con la password mostrata (resta connesso senza internet). Chiudi Imaging Edge.\n" +
                                "3. Qui: COLLEGA."
                    }
                )
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    TermButton(if (ui.connected) "RICOLLEGA" else "COLLEGA", Modifier.weight(1f), primary = !ui.connected) { act.onConnect() }
                    TermButton("SCATTO SU SCHEDA", Modifier.weight(1f)) { act.onShutterOnly() }
                }
                if (ui.log.isNotEmpty()) {
                    T("Registro comandi", color = Dim, size = 11)
                    Column(
                        Modifier.fillMaxWidth().border(1.dp, Line).padding(8.dp),
                        verticalArrangement = Arrangement.spacedBy(2.dp)
                    ) {
                        ui.log.takeLast(10).forEach { line ->
                            val bad = !line.endsWith("ok")
                            T("› $line", color = if (bad) Amber else Dim, size = 10)
                        }
                    }
                }
            }
            Spacer(Modifier.height(8.dp))
        }
    }
}

@Composable
private fun Section(title: String, content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        T(title, color = Amber, size = 12, bold = true)
        content()
    }
}

@Composable
private fun Hint(text: String) = Text(text, color = Dim, style = TextStyle(fontFamily = Mono, fontSize = 11.sp, lineHeight = 15.sp))

@Composable
private fun <V> ChipRow(label: String?, options: List<Pair<V, String>>, selected: V, onSelect: (V) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        if (label != null) T(label, color = Dim, size = 11)
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            options.forEach { (value, text) ->
                val sel = value == selected
                T(
                    text,
                    color = if (sel) Color.Black else Fg,
                    size = 13,
                    bold = sel,
                    modifier = Modifier
                        .clip(RoundedCornerShape(3.dp))
                        .background(if (sel) Amber else Color.Transparent)
                        .border(1.dp, if (sel) Amber else Line, RoundedCornerShape(3.dp))
                        .clickable { onSelect(value) }
                        .padding(horizontal = 12.dp, vertical = 9.dp)
                )
            }
        }
    }
}

@Composable
private fun LabeledSlider(
    label: String,
    valueText: String,
    value: Float,
    range: ClosedFloatingPointRange<Float>,
    steps: Int = 0,
    onChange: (Float) -> Unit
) {
    Column {
        Row {
            T(label, color = Dim, size = 11, modifier = Modifier.weight(1f))
            T(valueText, size = 12, bold = true)
        }
        Slider(
            value = value,
            onValueChange = onChange,
            valueRange = range,
            steps = steps,
            colors = SliderDefaults.colors(
                thumbColor = Amber,
                activeTrackColor = Amber,
                inactiveTrackColor = Line,
                activeTickColor = Color.Transparent,
                inactiveTickColor = Color.Transparent
            )
        )
    }
}

@Composable
private fun TermButton(
    text: String,
    modifier: Modifier = Modifier,
    primary: Boolean = false,
    tall: Boolean = false,
    enabled: Boolean = true,
    onClick: () -> Unit
) {
    val bg = if (primary && enabled) Amber else Color.Transparent
    Box(
        modifier
            .heightIn(min = if (tall) 52.dp else 44.dp)
            .clip(RoundedCornerShape(3.dp))
            .background(bg)
            .border(1.dp, if (primary && enabled) Amber else Line, RoundedCornerShape(3.dp))
            .clickable(enabled = enabled) { onClick() }
            .padding(horizontal = 8.dp),
        contentAlignment = Alignment.Center
    ) {
        T(text, color = if (primary && enabled) Color.Black else if (enabled) Fg else Dim, size = 13, bold = true)
    }
}

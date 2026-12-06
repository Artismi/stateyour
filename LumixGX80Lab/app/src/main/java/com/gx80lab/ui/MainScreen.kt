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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gx80lab.camera.LiveCameraSettings
import com.gx80lab.engine.FilmProfile
import com.gx80lab.engine.ZoneBlendMode
import kotlin.math.roundToInt

/** Modalità creative: una sola attiva alla volta, tutte condividono esposizione e pellicola. */
enum class LabMode(val label: String) {
    BRUSH("Pennello luce"),
    SLIT("Slit-scan"),
    ZONE("Zone"),
    FOCUS("Fuoco mosso"),
    TRIGGER("Scatto a suono")
}

/** Opzioni di scelta, condivise fra UI e motore. */
object LabOptions {
    val iso = listOf("auto", "200", "400", "800", "1600", "3200", "6400", "12800", "25600")
    // APEX x256 (fonte: LumixCameraAscomDriver / lumix-link-desktop)
    val shutter = listOf(
        "3072/256" to "1/4000", "2816/256" to "1/2000", "2560/256" to "1/1000",
        "2304/256" to "1/500", "2048/256" to "1/250", "1792/256" to "1/125",
        "1536/256" to "1/60", "1280/256" to "1/30", "1024/256" to "1/15",
        "768/256" to "1/8", "512/256" to "1/4", "256/256" to "1/2",
        "0/256" to "1\"", "-256/256" to "2\"", "-512/256" to "4\"",
        "-768/256" to "8\"", "-1024/256" to "15\"", "-1280/256" to "30\"", "-1536/256" to "60\""
    )
    val aperture = listOf(
        "392/256" to "1.7", "512/256" to "2", "598/256" to "2.2", "683/256" to "2.5",
        "768/256" to "2.8", "854/256" to "3.2", "938/256" to "3.5", "1024/256" to "4",
        "1110/256" to "4.5", "1195/256" to "5", "1280/256" to "5.6", "1366/256" to "6.3",
        "1451/256" to "7.1", "1536/256" to "8", "1622/256" to "9", "1707/256" to "10",
        "1792/256" to "11", "1878/256" to "13", "1963/256" to "14", "2048/256" to "16"
    )
    val kelvin = (2500..10000 step 500).toList()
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
        ZoneBlendMode.SOFT_ALPHA to "Morbido",
        ZoneBlendMode.ADDITIVE to "Somma",
        ZoneBlendMode.LIGHTEN to "Schiarisci",
        ZoneBlendMode.DARKEN to "Scurisci"
    )
}

/** Stato unico di tutte le regolazioni. */
data class LabState(
    val camera: LiveCameraSettings = LiveCameraSettings(),
    val film: FilmProfile = FilmProfile.NONE,
    val mode: LabMode = LabMode.BRUSH,
    val brushRadius: Float = 46f,
    val slitPosition: Float = 0.5f,
    val slitWidth: Int = 2,
    val slitRunning: Boolean = false,
    val zoneIndex: Int = 0,
    val blend: ZoneBlendMode = ZoneBlendMode.SOFT_ALPHA,
    val focusSteps: Int = 8,
    val audioThreshold: Int = 18000,
    val audioActive: Boolean = false,
    val plateOpacity: Float = 0.78f,
    val showLive: Boolean = true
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
private fun T(
    text: String,
    color: Color = Fg,
    size: Int = 13,
    bold: Boolean = false,
    modifier: Modifier = Modifier
) = Text(
    text,
    color = color,
    style = TextStyle(fontFamily = Mono, fontSize = size.sp, fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal),
    maxLines = 1,
    modifier = modifier
)

private const val PLATE_ASPECT = 4f / 3f

@Composable
fun Gx80LabScreen(
    liveFrame: Bitmap?,
    compositePlate: Bitmap,
    renderNonce: Int,
    connectionStatus: String,
    connected: Boolean,
    state: LabState,
    onStateChange: (LabState) -> Unit,
    onConnect: () -> Unit,
    onShutter: () -> Unit,
    onCaptureZone: () -> Unit,
    onBrushStart: (Float, Float) -> Unit,
    onBrushMove: (Float, Float) -> Unit,
    onBrushEnd: () -> Unit,
    onToggleSlitScan: (Boolean) -> Unit,
    onFocusPullShot: () -> Unit,
    onToggleAudioTrigger: (Boolean) -> Unit,
    onSave: () -> Unit,
    onResetPlate: () -> Unit
) {
    var menuOpen by remember { mutableStateOf(false) }
    var painting by remember { mutableStateOf(false) }
    var brushPointerPx by remember { mutableStateOf<Offset?>(null) }

    BackHandler(enabled = menuOpen || painting) {
        if (painting) { painting = false; menuOpen = true } else menuOpen = false
    }

    // Azione principale della modalità attiva: una sola, sempre nello stesso posto.
    val modeAction: Pair<String, () -> Unit> = when (state.mode) {
        LabMode.BRUSH -> "DIPINGI" to { menuOpen = false; painting = true }
        LabMode.SLIT -> (if (state.slitRunning) "FERMA" else "AVVIA") to { onToggleSlitScan(!state.slitRunning) }
        LabMode.ZONE -> "FONDI ZONA" to onCaptureZone
        LabMode.FOCUS -> "AVVIA POSA" to onFocusPullShot
        LabMode.TRIGGER -> (if (state.audioActive) "SPEGNI" else "ASCOLTA") to { onToggleAudioTrigger(!state.audioActive) }
    }

    Column(
        Modifier
            .fillMaxSize()
            .background(Bg)
            .systemBarsPadding()
    ) {
        // Riga di stato (fuori dalla preview, nessuna sovrapposizione)
        Row(
            Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            T(if (connected) "●" else "○", color = if (connected) Green else Dim, size = 13)
            Spacer(Modifier.width(8.dp))
            T(connectionStatus, color = Fg, size = 12, modifier = Modifier.weight(1f))
            T(state.mode.label.uppercase(), color = Amber, size = 12, bold = true)
        }

        // ---------- PREVIEW ----------
        Box(
            Modifier
                .fillMaxWidth()
                .weight(1f),
            contentAlignment = Alignment.Center
        ) {
            Box(
                Modifier
                    .aspectRatio(PLATE_ASPECT)
                    .background(Color.Black)
                    .border(1.dp, if (painting) Amber else Line)
                    .pointerInput(painting, state.brushRadius) {
                        if (!painting) {
                            detectTapGestures(onTap = { menuOpen = !menuOpen })
                        } else {
                            detectDragGestures(
                                onDragStart = { p ->
                                    brushPointerPx = p
                                    onBrushStart((p.x / size.width).coerceIn(0f, 1f), (p.y / size.height).coerceIn(0f, 1f))
                                },
                                onDrag = { change, _ ->
                                    change.consume()
                                    brushPointerPx = change.position
                                    onBrushMove(
                                        (change.position.x / size.width).coerceIn(0f, 1f),
                                        (change.position.y / size.height).coerceIn(0f, 1f)
                                    )
                                },
                                onDragEnd = { brushPointerPx = null; onBrushEnd() },
                                onDragCancel = { brushPointerPx = null; onBrushEnd() }
                            )
                        }
                    }
            ) {
                Canvas(Modifier.fillMaxSize()) {
                    @Suppress("UNUSED_VARIABLE") val trigger = renderNonce
                    val dst = IntSize(size.width.roundToInt(), size.height.roundToInt())
                    val showLive = state.showLive && liveFrame != null
                    if (showLive) drawImage(liveFrame!!.asImageBitmap(), dstOffset = IntOffset.Zero, dstSize = dst)
                    drawImage(
                        compositePlate.asImageBitmap(),
                        dstOffset = IntOffset.Zero,
                        dstSize = dst,
                        alpha = if (showLive) state.plateOpacity else 1f
                    )
                    if (state.mode == LabMode.SLIT) {
                        val x = size.width * state.slitPosition
                        drawLine(Amber.copy(alpha = 0.7f), Offset(x, 0f), Offset(x, size.height), 2f)
                    }
                    if (state.mode == LabMode.ZONE) {
                        val r = LabOptions.zones[state.zoneIndex].second
                        drawRect(
                            Amber,
                            topLeft = Offset(r.left * size.width, r.top * size.height),
                            size = androidx.compose.ui.geometry.Size(r.width() * size.width, r.height() * size.height),
                            style = Stroke(2f)
                        )
                    }
                    if (painting) {
                        brushPointerPx?.let { pt ->
                            drawCircle(Amber, radius = state.brushRadius * size.width / 1280f, center = pt, style = Stroke(2f))
                        }
                    }
                }
            }
        }

        // Lettura esposizione: sempre visibile, sotto la preview
        Row(
            Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState())
                .padding(horizontal = 14.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            val c = state.camera
            Readout("ISO", c.iso)
            Readout("T", c.shutterLabel)
            Readout("f", c.apertureLabel)
            Readout("WB", "${c.kelvin}K")
            Readout("EV", evLabel(c.exposureThirds))
            Readout("FILM", filmLabel(state.film))
        }

        if (!menuOpen) {
            // Barra comandi: menu · azione · salva
            Row(
                Modifier
                    .fillMaxWidth()
                    .border(1.dp, Line)
                    .padding(12.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (painting) {
                    TermButton("▴ MENU", Modifier.weight(1f)) { painting = false; menuOpen = true }
                    T("trascina sulla preview", color = Amber, size = 12, modifier = Modifier.weight(1.6f))
                    TermButton("FINE ✓", Modifier.weight(1f), primary = true) { painting = false }
                } else {
                    TermButton("▴ MENU", Modifier.weight(1f)) { menuOpen = true }
                    TermButton(modeAction.first, Modifier.weight(1.6f), primary = true, tall = true) { modeAction.second() }
                    TermButton("SALVA", Modifier.weight(1f)) { onSave() }
                }
            }
        }

        // ---------- MENU UNICO A SCOMPARSA ----------
        AnimatedVisibility(
            visible = menuOpen,
            enter = expandVertically(tween(220)) + fadeIn(),
            exit = shrinkVertically(tween(180)) + fadeOut()
        ) {
            ControlPanel(
                state = state,
                connected = connected,
                modeAction = modeAction,
                onStateChange = onStateChange,
                onClose = { menuOpen = false },
                onConnect = onConnect,
                onShutter = onShutter,
                onSave = onSave,
                onResetPlate = onResetPlate
            )
        }
    }
}

private fun evLabel(t: Int): String {
    val sign = if (t > 0) "+" else if (t < 0) "-" else "±"
    val a = kotlin.math.abs(t)
    val whole = a / 3
    val rest = a % 3
    return when {
        rest == 0 -> "$sign$whole"
        whole == 0 -> "$sign$rest/3"
        else -> "$sign$whole $rest/3"
    }
}

private fun filmLabel(f: FilmProfile) = LabOptions.films.firstOrNull { it.first == f }?.second ?: "STD"

@Composable
private fun Readout(key: String, value: String) {
    Row(verticalAlignment = Alignment.Bottom) {
        T(key, color = Dim, size = 11)
        Spacer(Modifier.width(4.dp))
        T(value, color = Fg, size = 14, bold = true)
    }
}

@Composable
private fun ControlPanel(
    state: LabState,
    connected: Boolean,
    modeAction: Pair<String, () -> Unit>,
    onStateChange: (LabState) -> Unit,
    onClose: () -> Unit,
    onConnect: () -> Unit,
    onShutter: () -> Unit,
    onSave: () -> Unit,
    onResetPlate: () -> Unit
) {
    val cam = state.camera
    Column(
        Modifier
            .fillMaxWidth()
            .fillMaxHeight(0.6f)
            .background(Panel)
            .border(1.dp, Line)
    ) {
        // Intestazione fissa: chiudi
        Row(
            Modifier
                .fillMaxWidth()
                .clickable { onClose() }
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            T("REGOLAZIONI", color = Amber, size = 12, bold = true, modifier = Modifier.weight(1f))
            T("chiudi ▾", color = Dim, size = 12)
        }
        HorizontalDivider(color = Line)

        Column(
            Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp)
        ) {
            // 1 · Cosa sto facendo
            Section("1  MODALITÀ") {
                ChipRow(null, LabMode.entries.map { it to it.label }, state.mode) {
                    onStateChange(state.copy(mode = it))
                }
                when (state.mode) {
                    LabMode.BRUSH -> {
                        Hint("Dipingi la luce del live sulla tavola. La preview torna a tutto schermo.")
                        LabeledSlider("Dimensione pennello", "${state.brushRadius.roundToInt()} px", state.brushRadius, 8f..160f) {
                            onStateChange(state.copy(brushRadius = it))
                        }
                    }
                    LabMode.SLIT -> {
                        Hint("Accumula una colonna del live per ogni fotogramma.")
                        LabeledSlider("Posizione fessura", "${(state.slitPosition * 100).roundToInt()} %", state.slitPosition, 0f..1f) {
                            onStateChange(state.copy(slitPosition = it))
                        }
                        LabeledSlider("Larghezza colonna", "${state.slitWidth} px", state.slitWidth.toFloat(), 1f..12f, steps = 10) {
                            onStateChange(state.copy(slitWidth = it.roundToInt()))
                        }
                    }
                    LabMode.ZONE -> {
                        Hint("Scatta e fonde l'immagine solo nella zona scelta.")
                        ChipRow("Zona", LabOptions.zones.mapIndexed { i, z -> i to z.first }, state.zoneIndex) {
                            onStateChange(state.copy(zoneIndex = it))
                        }
                        ChipRow("Fusione", LabOptions.blends, state.blend) { onStateChange(state.copy(blend = it)) }
                    }
                    LabMode.FOCUS -> {
                        Hint("Scatta e fa scorrere il fuoco durante la posa. Usa un tempo di 1\" o più.")
                        LabeledSlider("Passi di fuoco", "${state.focusSteps}", state.focusSteps.toFloat(), 2f..24f, steps = 21) {
                            onStateChange(state.copy(focusSteps = it.roundToInt()))
                        }
                    }
                    LabMode.TRIGGER -> {
                        Hint("Scatta da solo quando sente un suono forte.")
                        LabeledSlider("Sensibilità", "${100 - (state.audioThreshold - 2000) * 100 / 30000} %",
                            (34000 - state.audioThreshold).toFloat(), 2000f..32000f) {
                            onStateChange(state.copy(audioThreshold = 34000 - it.roundToInt()))
                        }
                    }
                }
                TermButton(modeAction.first, Modifier.fillMaxWidth(), primary = true, tall = true) { modeAction.second() }
            }

            // 2 · Come espongo (vale per tutte le modalità)
            Section("2  ESPOSIZIONE") {
                ChipRow("Sensibilità ISO", LabOptions.iso.map { it to it }, cam.iso) {
                    onStateChange(state.copy(camera = cam.copy(iso = it)))
                }
                ChipRow("Tempo di posa", LabOptions.shutter, cam.shutterFraction) { f ->
                    val lbl = LabOptions.shutter.first { it.first == f }.second
                    onStateChange(state.copy(camera = cam.copy(shutterFraction = f, shutterLabel = lbl)))
                }
                ChipRow("Apertura", LabOptions.aperture.map { it.first to "f/${it.second}" }, cam.apertureFraction) { f ->
                    val lbl = LabOptions.aperture.first { it.first == f }.second
                    onStateChange(state.copy(camera = cam.copy(apertureFraction = f, apertureLabel = lbl)))
                }
                ChipRow("Bilanciamento bianco", LabOptions.kelvin.map { it to "${it}K" }, cam.kelvin) {
                    onStateChange(state.copy(camera = cam.copy(kelvin = it)))
                }
                LabeledSlider("Compensazione EV (modi P/A/S)", evLabel(cam.exposureThirds),
                    cam.exposureThirds.toFloat(), -9f..9f, steps = 17) {
                    onStateChange(state.copy(camera = cam.copy(exposureThirds = it.roundToInt())))
                }
            }

            // 3 · Che resa ha
            Section("3  PELLICOLA") {
                Hint("Applicata a pennello, slit, zone e al salvataggio.")
                ChipRow(null, LabOptions.films, state.film) { onStateChange(state.copy(film = it)) }
            }

            // 4 · Il risultato
            Section("4  TAVOLA") {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    T("Live sotto la tavola", modifier = Modifier.weight(1f))
                    Switch(
                        checked = state.showLive,
                        onCheckedChange = { onStateChange(state.copy(showLive = it)) },
                        colors = SwitchDefaults.colors(checkedTrackColor = Amber, checkedThumbColor = Color.Black)
                    )
                }
                if (state.showLive) {
                    LabeledSlider("Opacità tavola", "${(state.plateOpacity * 100).roundToInt()} %", state.plateOpacity, 0f..1f) {
                        onStateChange(state.copy(plateOpacity = it))
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    TermButton("SALVA IN GALLERIA", Modifier.weight(1.4f), primary = true) { onSave() }
                    TermButton("SVUOTA", Modifier.weight(1f)) { onResetPlate() }
                }
            }

            // 5 · La fotocamera
            Section("5  FOTOCAMERA") {
                Hint(
                    if (connected) "Collegata via Wi-Fi a 192.168.54.1. Tempo e apertura funzionano con la ghiera su M."
                    else "1. GX80: ghiera su M. MENU/SET → Setup (chiave inglese) → Wi-Fi → Funzione Wi-Fi → Nuova connessione → Scatto e visione remoti (Remote Shooting & View).\n" +
                        "2. Telefono: Impostazioni Wi-Fi → rete GX80-… (mantieni connessione anche senza internet).\n" +
                        "3. Qui: COLLEGA, poi conferma sullo schermo della fotocamera."
                )
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    TermButton(if (connected) "RICOLLEGA" else "COLLEGA", Modifier.weight(1f), primary = !connected) { onConnect() }
                    TermButton("SCATTO SINGOLO", Modifier.weight(1f)) { onShutter() }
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
private fun Hint(text: String) = Text(
    text,
    color = Dim,
    style = TextStyle(fontFamily = Mono, fontSize = 11.sp, lineHeight = 15.sp)
)

@Composable
private fun <T> ChipRow(label: String?, options: List<Pair<T, String>>, selected: T, onSelect: (T) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        if (label != null) T(label, color = Dim, size = 11)
        Row(
            Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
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
            T(valueText, color = Fg, size = 12, bold = true)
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
    onClick: () -> Unit
) {
    Box(
        modifier
            .heightIn(min = if (tall) 52.dp else 44.dp)
            .clip(RoundedCornerShape(3.dp))
            .background(if (primary) Amber else Color.Transparent)
            .border(1.dp, if (primary) Amber else Line, RoundedCornerShape(3.dp))
            .clickable { onClick() }
            .padding(horizontal = 10.dp),
        contentAlignment = Alignment.Center
    ) {
        T(text, color = if (primary) Color.Black else Fg, size = 13, bold = true)
    }
}

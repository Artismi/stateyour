package com.gx80lab.ui

import android.graphics.ColorMatrix
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.gx80lab.*
import com.gx80lab.camera.ExposureScale
import com.gx80lab.camera.LiveCameraSettings
import com.gx80lab.engine.Blend
import com.gx80lab.engine.FilmEmulationEngine
import com.gx80lab.engine.FilmProfile
import kotlin.math.roundToInt

// ======================= Stile =======================

private val Bg = Color(0xFF0B0B0B)
private val Surface1 = Color(0xFF141414)
private val Surface2 = Color(0xFF1C1C1C)
private val Line = Color(0xFF2C2C2C)
private val Fg = Color(0xFFEDEAE4)
private val Dim = Color(0xFF8E8A83)
private val Faint = Color(0xFF5A5752)
private val Amber = Color(0xFFFFB454)
private val Green = Color(0xFF7BD88F)
private val Red = Color(0xFFFF6B5E)
private val Mono = FontFamily.Monospace

@Composable
private fun T(
    text: String,
    color: Color = Fg,
    size: Int = 13,
    bold: Boolean = false,
    modifier: Modifier = Modifier,
    lines: Int = 1
) = Text(
    text, color = color, maxLines = lines, overflow = TextOverflow.Ellipsis, modifier = modifier,
    style = TextStyle(fontFamily = Mono, fontSize = size.sp, lineHeight = (size + 4).sp, fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal)
)

private enum class Picker(val title: String) {
    ISO("SENSIBILITÀ ISO"), SHUTTER("TEMPO DI POSA"), APERTURE("DIAFRAMMA"), WB("BILANCIAMENTO DEL BIANCO"), EV("COMPENSAZIONE EV"),
    SIZE("DIMENSIONE PENNELLO"), EDGE("BORDO DEL PENNELLO"), INTENSITY("INTENSITÀ"), BLEND("FUSIONE")
}

private enum class Sheet { MENU, SAVE }

val FILMS = listOf(
    FilmProfile.NONE to "Originale",
    FilmProfile.KODACHROME_64 to "Kodachrome",
    FilmProfile.PORTRA_400 to "Portra",
    FilmProfile.TRIX_RECIPROCITY to "Tri-X",
    FilmProfile.CYANOTYPE to "Cianotipia",
    FilmProfile.INVERT_NEGATIVE to "Negativo",
    FilmProfile.DATA_GLITCH to "Glitch"
)

private val BLEND_HELP = mapOf(
    Blend.NORMAL to "Sostituisce la luce già presente, sfumando sul bordo.",
    Blend.LIGHTEN to "Tiene il più chiaro tra vecchio e nuovo: aggiunge solo luci.",
    Blend.DARKEN to "Tiene il più scuro: recupera alte luci bruciate.",
    Blend.ADD to "Somma le luci, come una vera esposizione multipla."
)

// ======================= Schermo =======================

@Composable
fun LabScreen(ui: LabUiState, dispatch: (LabAction) -> Unit, initialPanel: String? = null) {
    var picker by remember { mutableStateOf(Picker.entries.firstOrNull { it.name == initialPanel }) }
    var sheet by remember { mutableStateOf(Sheet.entries.firstOrNull { it.name == initialPanel }) }
    var saveFilm by remember { mutableStateOf(FilmProfile.NONE) }

    BackHandler(enabled = picker != null || sheet != null) { picker = null; sheet = null }

    Box(Modifier.fillMaxSize().background(Bg).systemBarsPadding()) {
        Column(Modifier.fillMaxSize()) {
            StatusBar(ui) { sheet = Sheet.MENU; picker = null }
            Viewer(ui, picker, if (sheet == Sheet.SAVE) saveFilm else null, dispatch)
            ViewRow(ui, dispatch)
            HorizontalDivider(color = Line)
            SourceStrip(ui, dispatch)
            HorizontalDivider(color = Line)
            ExposureRow(ui, picker) { picker = if (picker == it) null else it; sheet = null }
            HorizontalDivider(color = Line)
            AreaRow(ui, picker, dispatch) { picker = if (picker == it) null else it; sheet = null }
            IntentLine(ui)
            Spacer(Modifier.weight(1f))
            ActionBar(ui, dispatch, onMenu = { sheet = Sheet.MENU; picker = null }, onSave = { sheet = Sheet.SAVE; picker = null })
        }
        picker?.let { p ->
            BottomPanel(p.title, onClose = { picker = null }, Modifier.align(Alignment.BottomCenter)) {
                PickerContent(p, ui, dispatch)
            }
        }
        when (sheet) {
            Sheet.MENU -> BottomPanel("ALTRO", onClose = { sheet = null }, Modifier.align(Alignment.BottomCenter).fillMaxHeight(0.62f)) {
                MenuContent(ui, dispatch)
            }
            Sheet.SAVE -> BottomPanel("SALVA L'IMMAGINE", onClose = { sheet = null }, Modifier.align(Alignment.BottomCenter)) {
                SaveContent(ui, saveFilm, { saveFilm = it }) { dispatch(LabAction.Save(saveFilm)); sheet = null }
            }
            null -> Unit
        }
    }
}

// ----------------------- Stato -----------------------

@Composable
private fun StatusBar(ui: LabUiState, onOpen: () -> Unit) {
    val color = when (ui.level) {
        StatusLevel.ERROR -> Red
        StatusLevel.OK -> Green
        StatusLevel.WORK -> Amber
        StatusLevel.INFO -> Fg
    }
    Row(
        Modifier.fillMaxWidth().clickable { onOpen() }.padding(horizontal = 14.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        T(if (ui.connected) "●" else "○", color = if (ui.connected) Green else Faint, size = 12)
        Spacer(Modifier.width(6.dp))
        T(if (ui.connected) ui.cameraType.label.substringAfter(' ') else "offline", color = Dim, size = 11)
        Spacer(Modifier.width(10.dp))
        T(ui.message, color = color, size = 12, modifier = Modifier.weight(1f))
        if (ui.soundTrigger) T(" MIC", color = Amber, size = 11, bold = true)
    }
}

// ----------------------- Mirino -----------------------

private fun grayDim(): ColorFilter = ColorFilter.colorMatrix(androidx.compose.ui.graphics.ColorMatrix(ColorMatrix().apply {
    setSaturation(0f)
    postConcat(ColorMatrix(floatArrayOf(0.42f, 0f, 0f, 0f, 0f, 0f, 0.42f, 0f, 0f, 0f, 0f, 0f, 0.42f, 0f, 0f, 0f, 0f, 0f, 1f, 0f)))
}.array))

private fun filmFilter(f: FilmProfile): ColorFilter? =
    (FilmEmulationEngine.colorFilterFor(f, 0f) as? android.graphics.ColorMatrixColorFilter)?.let {
        ColorFilter.colorMatrix(androidx.compose.ui.graphics.ColorMatrix(ColorMatrix().also { m -> it.getColorMatrix(m) }.array))
    }

/** Disegna una bitmap "contenuta" nel rettangolo, centrata. */
private fun DrawScope.drawFit(b: ImageBitmap, alpha: Float = 1f, filter: ColorFilter? = null) {
    val s = minOf(size.width / b.width, size.height / b.height)
    val w = (b.width * s).roundToInt()
    val h = (b.height * s).roundToInt()
    drawImage(
        b, dstOffset = IntOffset(((size.width - w) / 2).roundToInt(), ((size.height - h) / 2).roundToInt()),
        dstSize = IntSize(w, h), alpha = alpha, colorFilter = filter
    )
}

@Composable
private fun Viewer(ui: LabUiState, picker: Picker?, filmPreview: FilmProfile?, dispatch: (LabAction) -> Unit) {
    var pointer by remember { mutableStateOf<Offset?>(null) }
    var dragStart by remember { mutableStateOf<Offset?>(null) }
    val gray = remember { grayDim() }
    val film = remember(filmPreview) { filmPreview?.let { filmFilter(it) } }
    Box(Modifier.fillMaxWidth().background(Color.Black), contentAlignment = Alignment.Center) {
        Box(
            Modifier
                .fillMaxWidth()
                .aspectRatio(ui.aspect)
                .pointerInput(ui.tool, ui.aspect) {
                    fun n(o: Offset) = (o.x / size.width).coerceIn(0f, 1f) to (o.y / size.height).coerceIn(0f, 1f)
                    detectDragGestures(
                        onDragStart = { o -> pointer = o; dragStart = o; val (x, y) = n(o); dispatch(LabAction.DrawStart(x, y)) },
                        onDrag = { ch, _ -> ch.consume(); pointer = ch.position; val (x, y) = n(ch.position); dispatch(LabAction.DrawMove(x, y)) },
                        onDragEnd = { pointer = null; dragStart = null; dispatch(LabAction.DrawEnd) },
                        onDragCancel = { pointer = null; dragStart = null; dispatch(LabAction.DrawEnd) }
                    )
                }
        ) {
            Canvas(Modifier.fillMaxSize()) {
                @Suppress("UNUSED_VARIABLE") val n = ui.liveNonce + ui.overlayNonce
                val live = ui.live?.asImageBitmap()
                when {
                    ui.slitRecording && ui.slitPreview != null -> drawFit(ui.slitPreview.asImageBitmap())
                    ui.view == ViewMode.FINDER -> live?.let { drawFit(it) }
                    else -> {
                        // non esposto = live in grigio scuro; esposto = immagine vera
                        live?.let { drawFit(it, filter = gray) }
                        ui.image?.let { drawImage(it.asImageBitmap(), dstSize = IntSize(size.width.roundToInt(), size.height.roundToInt()), colorFilter = film) }
                        ui.overlay?.let {
                            drawImage(
                                it.asImageBitmap(), dstSize = IntSize(size.width.roundToInt(), size.height.roundToInt()),
                                alpha = 0.55f, colorFilter = ColorFilter.tint(Amber, BlendMode.SrcIn)
                            )
                        }
                    }
                }
                if (ui.slitRecording) {
                    val x = size.width * ui.slitPosition
                    drawLine(Amber, Offset(x, 0f), Offset(x, size.height), 2f)
                }
                // cursore e anteprima del pennello
                val radius = ui.brushSize * size.width
                if (ui.tool == Tool.BRUSH && pointer != null) {
                    drawCircle(Fg.copy(alpha = 0.8f), radius, pointer!!, style = Stroke(1.5f))
                }
                if (ui.tool == Tool.BRUSH && picker in listOf(Picker.SIZE, Picker.EDGE, Picker.INTENSITY)) {
                    drawBrushSample(center, radius, ui.brushHardness, ui.brushIntensity)
                }
                if (ui.tool == Tool.LINEAR && dragStart != null && pointer != null) {
                    drawLine(Fg, dragStart!!, pointer!!, 2f)
                    drawCircle(Fg, 7f, dragStart!!)
                    drawCircle(Fg, 7f, pointer!!, style = Stroke(2f))
                }
            }
            if (ui.image == null && !ui.hasPending && ui.queue == 0 && !ui.slitRecording && ui.view == ViewMode.IMAGE) {
                T(
                    when (ui.tool) {
                        Tool.BRUSH -> "dipingi qui dove vuoi la luce"
                        Tool.LINEAR -> "trascina: dal pieno al vuoto"
                        Tool.FULL -> "premi ◉ ESPONI"
                    },
                    color = Fg.copy(alpha = 0.75f), size = 12,
                    modifier = Modifier.align(Alignment.BottomCenter).padding(10.dp)
                        .background(Color(0x99000000), RoundedCornerShape(4.dp)).padding(horizontal = 8.dp, vertical = 4.dp)
                )
            }
        }
    }
}

private fun DrawScope.drawBrushSample(c: Offset, r: Float, hardness: Float, intensity: Float) {
    val h = hardness.coerceIn(0f, 0.97f)
    val stops = (0..6).map { i ->
        val pos = if (i == 0) 0f else h + (1 - h) * (i - 1) / 5f
        val t = if (i == 0) 0f else (i - 1) / 5f
        val a = (1f - t * t * (3 - 2 * t)) * intensity
        pos to Amber.copy(alpha = a * 0.85f)
    }.toTypedArray()
    drawCircle(Brush.radialGradient(*stops, center = c, radius = r), r, c)
    drawCircle(Fg.copy(alpha = 0.6f), r, c, style = Stroke(1f))
}

@Composable
private fun ViewRow(ui: LabUiState, dispatch: (LabAction) -> Unit) {
    Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Segmented(ViewMode.entries.map { it to it.label.uppercase() }, ui.view, small = true) { dispatch(LabAction.SetView(it)) }
        Spacer(Modifier.weight(1f))
        val parts = buildList {
            add("${ui.opCount} esp.")
            if (ui.queue > 0) add("${ui.queue} in corso")
            if (ui.hasPending) add("area pronta")
        }
        T(parts.joinToString(" · "), color = if (ui.queue > 0 || ui.hasPending) Amber else Dim, size = 11)
    }
}

// ----------------------- Sorgente -----------------------

@Composable
private fun SourceStrip(ui: LabUiState, dispatch: (LabAction) -> Unit) {
    Row(
        Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 14.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        T("LUCE DA", color = Dim, size = 10)
        val newSel = ui.source == null
        Box(
            Modifier.height(48.dp).clip(RoundedCornerShape(4.dp))
                .background(if (newSel) Amber else Color.Transparent)
                .border(1.dp, if (newSel) Amber else Line, RoundedCornerShape(4.dp))
                .clickable { dispatch(LabAction.SetSource(null)) }
                .padding(horizontal = 12.dp),
            contentAlignment = Alignment.Center
        ) {
            T(if (ui.focusPull) "◉ NUOVO SCATTO\n   fuoco mosso" else "◉ NUOVO SCATTO", color = if (newSel) Color.Black else Fg, size = 12, bold = true, lines = 2)
        }
        ui.exposures.forEach { e ->
            val sel = ui.source == e.id
            Box(
                Modifier.height(48.dp).aspectRatio(ui.aspect).clip(RoundedCornerShape(4.dp))
                    .border(if (sel) 2.dp else 1.dp, if (sel) Amber else Line, RoundedCornerShape(4.dp))
                    .clickable { dispatch(LabAction.SetSource(if (sel) null else e.id)) }
            ) {
                Image(e.thumb.asImageBitmap(), null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
                T(e.label, color = Color.White, size = 10, bold = true,
                    modifier = Modifier.align(Alignment.BottomStart).background(Color(0xAA000000)).padding(horizontal = 3.dp))
            }
        }
    }
}

// ----------------------- Esposizione -----------------------

@Composable
private fun ExposureRow(ui: LabUiState, open: Picker?, onPick: (Picker) -> Unit) {
    val src = ui.sourceCard
    val s: LiveCameraSettings = src?.settings ?: ui.camera
    val locked = src != null
    Column(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 6.dp)) {
        Row(Modifier.padding(horizontal = 6.dp)) {
            T("ESPOSIZIONE", color = Dim, size = 10, modifier = Modifier.weight(1f))
            if (locked) T("valori di ${src!!.label}, già scattata", color = Dim, size = 10)
            else if (!ui.connected) T("simulata: fotocamera non collegata", color = Faint, size = 10)
        }
        Row(Modifier.fillMaxWidth()) {
            val rb = ui.readback
            ValueCell("ISO", s.iso, Picker.ISO, open, locked, ui.connected && !locked && rb.matches("iso", s.iso) == false, rb.iso, Modifier.weight(1f), onPick)
            ValueCell("TEMPO", s.shutterLabel, Picker.SHUTTER, open, locked, ui.connected && !locked && rb.matches("shutter", s.shutterLabel) == false, rb.shutter, Modifier.weight(1.1f), onPick)
            ValueCell("DIAFR.", "f/${s.apertureLabel}", Picker.APERTURE, open, locked, ui.connected && !locked && rb.matches("aperture", s.apertureLabel) == false, rb.aperture?.let { "f/$it" }, Modifier.weight(1f), onPick)
            ValueCell("BIANCO", "${s.kelvin}K", Picker.WB, open, locked, false, null, Modifier.weight(1.1f), onPick)
            ValueCell("EV", evLabel(s.exposureThirds), Picker.EV, open, locked, false, null, Modifier.weight(0.9f), onPick)
        }
    }
}

@Composable
private fun ValueCell(
    label: String, value: String, picker: Picker, open: Picker?, locked: Boolean,
    mismatch: Boolean, actual: String?, modifier: Modifier, onPick: (Picker) -> Unit
) {
    val active = open == picker
    Column(
        modifier
            .padding(2.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(if (active) Surface2 else Color.Transparent)
            .border(1.dp, if (active) Amber else Color.Transparent, RoundedCornerShape(4.dp))
            .clickable(enabled = !locked) { onPick(picker) }
            .padding(vertical = 6.dp, horizontal = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        T(label, color = Dim, size = 9)
        T(value, color = if (locked) Dim else Fg, size = 16, bold = true)
        if (mismatch) T("cam: ${actual ?: "?"}", color = Red, size = 9)
    }
}

fun evLabel(t: Int): String {
    val sign = if (t > 0) "+" else if (t < 0) "−" else "±"
    val a = kotlin.math.abs(t)
    return when {
        a % 3 == 0 -> "$sign${a / 3}"
        a < 3 -> "$sign${a % 3}/3"
        else -> "$sign${a / 3}⅓".let { if (a % 3 == 2) "$sign${a / 3}⅔" else it }
    }
}

// ----------------------- Area -----------------------

@Composable
private fun AreaRow(ui: LabUiState, open: Picker?, dispatch: (LabAction) -> Unit, onPick: (Picker) -> Unit) {
    Column(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            T("AREA", color = Dim, size = 10, modifier = Modifier.width(52.dp))
            Segmented(Tool.entries.map { it to it.label.uppercase() }, ui.tool, Modifier.weight(1f), fill = true) { dispatch(LabAction.SetTool(it)) }
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            if (ui.tool == Tool.BRUSH) {
                SmallCell("DIMENS.", "${(ui.brushSize * 100).roundToInt()}%", open == Picker.SIZE, Modifier.weight(1f)) { onPick(Picker.SIZE) }
                SmallCell("BORDO", edgeLabel(ui.brushHardness), open == Picker.EDGE, Modifier.weight(1f)) { onPick(Picker.EDGE) }
                SmallCell("INTENS.", "${(ui.brushIntensity * 100).roundToInt()}%", open == Picker.INTENSITY, Modifier.weight(1f)) { onPick(Picker.INTENSITY) }
            }
            SmallCell("FUSIONE", ui.blend.label, open == Picker.BLEND, Modifier.weight(if (ui.tool == Tool.BRUSH) 1.3f else 1f)) { onPick(Picker.BLEND) }
        }
    }
}

private fun edgeLabel(h: Float) = when {
    h < 0.15f -> "morbido"
    h < 0.5f -> "medio"
    h < 0.85f -> "deciso"
    else -> "netto"
}

@Composable
private fun SmallCell(label: String, value: String, active: Boolean, modifier: Modifier, onClick: () -> Unit) {
    Column(
        modifier
            .clip(RoundedCornerShape(4.dp))
            .background(if (active) Surface2 else Color.Transparent)
            .border(1.dp, if (active) Amber else Line, RoundedCornerShape(4.dp))
            .clickable { onClick() }
            .padding(vertical = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        T(label, color = Dim, size = 9)
        T(value, size = 13, bold = true)
    }
}

// ----------------------- Frase d'intento + azioni -----------------------

@Composable
private fun IntentLine(ui: LabUiState) {
    val c = ui.camera
    val what = ui.sourceCard?.let { "la luce di ${it.label} (già scattata)" }
        ?: "uno scatto ISO ${c.iso} · ${c.shutterLabel} · f/${c.apertureLabel}${if (ui.focusPull) " con fuoco mosso" else ""}"
    val text = when {
        ui.slitRecording -> "Slit-scan in registrazione: muovi la scena o la fotocamera. ■ FERMA lo trasforma in un'esposizione."
        ui.tool == Tool.FULL -> "◉ ESPONI: $what entra in tutto il fotogramma."
        ui.tool == Tool.LINEAR -> "Trascina dal pieno al vuoto: $what entra sfumando${if (ui.autoExpose) " appena alzi il dito" else ", poi ◉ ESPONI"}."
        ui.autoExpose -> "Quando alzi il dito, $what entra solo nell'area dipinta."
        else -> "Dipingi una o più aree, poi ◉ ESPONI: $what entra solo lì."
    } + if (ui.blend != Blend.NORMAL && !ui.slitRecording) " Fusione: ${ui.blend.label.lowercase()}." else ""
    Row(Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 6.dp)) {
        T("→ ", color = Amber, size = 12, bold = true)
        T(text, color = Fg.copy(alpha = 0.9f), size = 12, lines = 3)
    }
}

@Composable
private fun ActionBar(ui: LabUiState, dispatch: (LabAction) -> Unit, onMenu: () -> Unit, onSave: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().background(Surface1).border(1.dp, Line).padding(horizontal = 10.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Btn("≡", Modifier.width(52.dp), onClick = onMenu)
        Btn(if (ui.hasPending) "↶ AREA" else "↶ ULTIMA", Modifier.weight(1f), enabled = ui.hasPending || ui.opCount > 0) { dispatch(LabAction.Undo) }
        if (ui.slitRecording) {
            Btn("■ FERMA", Modifier.weight(1.4f), primary = true, tall = true) { dispatch(LabAction.Slit(false)) }
        } else {
            val can = ui.hasPending || ui.tool == Tool.FULL
            Btn("◉ ESPONI", Modifier.weight(1.4f), primary = true, tall = true, enabled = can) { dispatch(LabAction.Expose) }
        }
        Btn(if (ui.saving) "…" else "SALVA", Modifier.weight(1f), enabled = ui.opCount > 0 && !ui.saving, onClick = onSave)
    }
}

// ----------------------- Pannelli -----------------------

@Composable
private fun BottomPanel(title: String, onClose: () -> Unit, modifier: Modifier, content: @Composable ColumnScope.() -> Unit) {
    Column(modifier.fillMaxWidth().background(Surface1).border(1.dp, Line)) {
        Row(Modifier.fillMaxWidth().padding(start = 14.dp, end = 6.dp, top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            T(title, color = Amber, size = 12, bold = true, modifier = Modifier.weight(1f))
            Box(Modifier.clickable { onClose() }.padding(12.dp)) { T("FATTO ✓", size = 12, bold = true) }
        }
        HorizontalDivider(color = Line)
        Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(12.dp), content = content)
    }
}

@Composable
private fun PickerContent(p: Picker, ui: LabUiState, dispatch: (LabAction) -> Unit) {
    val c = ui.camera
    fun cam(s: LiveCameraSettings) = dispatch(LabAction.SetCamera(s))
    when (p) {
        Picker.ISO -> {
            Hint("Più alta = più luminosa e più rumore.")
            ValueStrip(ExposureScale.iso, c.iso, { it }) { cam(c.copy(iso = it)) }
        }
        Picker.SHUTTER -> {
            Hint("Più lungo = più luce e più mosso. Funziona con la ghiera su M (o S).")
            ValueStrip(ExposureScale.shutter, c.shutterLabel, { it }) { cam(c.copy(shutterLabel = it)) }
        }
        Picker.APERTURE -> {
            Hint("Numero più piccolo = più luce e meno profondità di campo. Ghiera su M (o A).")
            ValueStrip(ExposureScale.aperture, c.apertureLabel, { "f/$it" }) { cam(c.copy(apertureLabel = it)) }
        }
        Picker.WB -> {
            Hint("Più basso = immagine più fredda (blu), più alto = più calda.")
            ValueStrip(ExposureScale.kelvin, c.kelvin, { "${it}K" }) { cam(c.copy(kelvin = it)) }
        }
        Picker.EV -> {
            Hint("Solo nei modi P, A, S: con la ghiera su M non ha effetto.")
            LabeledSlider(evLabel(c.exposureThirds), c.exposureThirds.toFloat(), -9f..9f, 17) { cam(c.copy(exposureThirds = it.roundToInt())) }
        }
        Picker.SIZE -> {
            Hint("Anteprima al centro del mirino.")
            LabeledSlider("${(ui.brushSize * 100).roundToInt()}% della larghezza", ui.brushSize, 0.01f..0.3f) { dispatch(LabAction.SetBrush(size = it)) }
        }
        Picker.EDGE -> {
            Hint("Morbido: il passaggio tra due esposizioni non si vede. Netto: bordo preciso.")
            LabeledSlider(edgeLabel(ui.brushHardness), ui.brushHardness, 0f..1f) { dispatch(LabAction.SetBrush(hardness = it)) }
        }
        Picker.INTENSITY -> {
            Hint("Quanta luce entra con una passata. Sotto il 100% puoi ripassare per accumulare.")
            LabeledSlider("${(ui.brushIntensity * 100).roundToInt()}%", ui.brushIntensity, 0.1f..1f) { dispatch(LabAction.SetBrush(intensity = it)) }
        }
        Picker.BLEND -> Blend.entries.forEach { b ->
            val sel = ui.blend == b
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(4.dp))
                    .background(if (sel) Surface2 else Color.Transparent)
                    .border(1.dp, if (sel) Amber else Line, RoundedCornerShape(4.dp))
                    .clickable { dispatch(LabAction.SetBlend(b)) }.padding(10.dp)
            ) {
                T(if (sel) "● " else "○ ", color = if (sel) Amber else Dim, size = 13)
                Column {
                    T(b.label, size = 13, bold = true)
                    T(BLEND_HELP[b] ?: "", color = Dim, size = 11, lines = 2)
                }
            }
        }
    }
}

@Composable
private fun <V> ValueStrip(values: List<V>, selected: V, label: (V) -> String, onSelect: (V) -> Unit) {
    val state = rememberLazyListState(initialFirstVisibleItemIndex = (values.indexOf(selected) - 2).coerceAtLeast(0))
    LazyRow(state = state, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        itemsIndexed(values) { _, v ->
            val sel = v == selected
            Box(
                Modifier.heightIn(min = 48.dp).clip(RoundedCornerShape(4.dp))
                    .background(if (sel) Amber else Color.Transparent)
                    .border(1.dp, if (sel) Amber else Line, RoundedCornerShape(4.dp))
                    .clickable { onSelect(v) }.padding(horizontal = 14.dp),
                contentAlignment = Alignment.Center
            ) { T(label(v), color = if (sel) Color.Black else Fg, size = 15, bold = true) }
        }
    }
}

@Composable
private fun MenuContent(ui: LabUiState, dispatch: (LabAction) -> Unit) {
    var confirmNew by remember { mutableStateOf(false) }
    var showHelp by remember { mutableStateOf(!ui.connected) }
    var showLog by remember { mutableStateOf(false) }
    Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(22.dp)) {
        Group("FOTOCAMERA") {
            Segmented(CameraType.entries.map { it to it.label }, ui.cameraType, Modifier.fillMaxWidth(), fill = true) { dispatch(LabAction.SetCameraType(it)) }
            Row(verticalAlignment = Alignment.CenterVertically) {
                T(if (ui.connected) "● collegata" else "○ non collegata", color = if (ui.connected) Green else Dim, size = 12, modifier = Modifier.weight(1f))
                Btn(if (ui.connected) "RICOLLEGA" else "COLLEGA", Modifier.width(140.dp), primary = !ui.connected) { dispatch(LabAction.Connect) }
            }
            if (ui.connected) {
                val rb = ui.readback
                Row(verticalAlignment = Alignment.CenterVertically) {
                    T("Letti dalla fotocamera: ISO ${rb.iso ?: "?"} · ${rb.shutter ?: "?"} · f/${rb.aperture ?: "?"}", color = Dim, size = 11, modifier = Modifier.weight(1f), lines = 2)
                    Box(Modifier.clickable { dispatch(LabAction.ReadSettings) }.padding(8.dp)) { T("↻", size = 14, bold = true) }
                }
            }
            Disclosure("Come collegare", showHelp, { showHelp = !showHelp }) {
                Hint(
                    if (ui.cameraType == CameraType.GX80)
                        "1. GX80: ghiera su M. MENU/SET → Setup (chiave inglese) → Wi-Fi → Funzione Wi-Fi → Nuova connessione → Scatto e visione remoti.\n" +
                            "2. Telefono: Wi-Fi → rete GX80-… (resta connesso anche senza internet). Chiudi LUMIX Sync.\n" +
                            "3. Qui: COLLEGA, poi conferma sullo schermo della fotocamera."
                    else
                        "1. a6000: ghiera su M. MENU → Applicazione → Smart Remote Embedded (o Smart Remote Control).\n" +
                            "2. Telefono: Wi-Fi → rete DIRECT-…:ILCE-6000 con la password mostrata (resta connesso senza internet).\n" +
                            "3. Qui: COLLEGA."
                )
            }
            if (ui.log.isNotEmpty()) Disclosure("Registro comandi (${ui.log.size})", showLog, { showLog = !showLog }) {
                ui.log.takeLast(14).forEach { line -> T("› $line", color = if (line.endsWith("ok")) Dim else Red, size = 10) }
            }
        }
        Group("IMMAGINE") {
            Toggle("Esponi appena alzi il dito", "Se spento, disegni più aree e poi premi ◉ ESPONI.", ui.autoExpose) { dispatch(LabAction.SetAutoExpose(it)) }
            Btn(if (confirmNew) "CONFERMA: SVUOTA TUTTO" else "NUOVA IMMAGINE", Modifier.fillMaxWidth(), primary = confirmNew) {
                if (confirmNew) { dispatch(LabAction.NewImage); confirmNew = false } else confirmNew = true
            }
        }
        Group("ESPERIMENTI") {
            Toggle(
                "Fuoco mosso",
                if (ui.supportsFocusPull) "Ogni nuovo scatto fa scorrere il fuoco durante la posa (usa un tempo di 1\" o più)." else "Non disponibile con la Sony a6000.",
                ui.focusPull, enabled = ui.supportsFocusPull
            ) { dispatch(LabAction.SetFocusPull(it)) }
            if (ui.focusPull) LabeledSlider("${ui.focusSteps} passi di fuoco", ui.focusSteps.toFloat(), 2f..24f, 21) { dispatch(LabAction.SetFocusPull(true, it.roundToInt())) }
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                T("Slit-scan", size = 13, bold = true)
                Hint("Costruisce un'esposizione dal live, una colonna per fotogramma. Poi la fai entrare con il pennello come le altre.")
                LabeledSlider("fessura al ${(ui.slitPosition * 100).roundToInt()}%", ui.slitPosition, 0f..1f) { dispatch(LabAction.SetSlitPosition(it)) }
                Btn(if (ui.slitRecording) "■ FERMA SLIT-SCAN" else "AVVIA SLIT-SCAN", Modifier.fillMaxWidth(), primary = ui.slitRecording) {
                    dispatch(LabAction.Slit(!ui.slitRecording))
                }
            }
            Toggle("Esponi al suono", "Un suono forte espone l'area disegnata (come premere ◉ ESPONI).", ui.soundTrigger) { dispatch(LabAction.SoundTrigger(it)) }
        }
        CommandLab(ui, dispatch)
        Spacer(Modifier.height(4.dp))
    }
}

@Composable
private fun CommandLab(ui: LabUiState, dispatch: (LabAction) -> Unit) {
    var query by remember { mutableStateOf(if (ui.cameraType == CameraType.GX80) "mode=getinfo&type=allmenu" else "getAvailableApiList") }
    Group("LABORATORIO COMANDI") {
        Hint(
            if (ui.cameraType == CameraType.GX80)
                "Parla con la fotocamera vera e mostra cosa accetta. INTERROGA chiede i menu interni; PROVA elenca le impostazioni supportate; sotto puoi mandare una richiesta libera (es. mode=getsetting&type=iso)."
            else
                "Parla con la fotocamera vera. INTERROGA mostra i comandi disponibili; PROVA cerca la posa B e gli altri; sotto una richiesta libera (es. getEvent o startBulbShooting)."
        )
        if (!ui.connected) Hint("Collega prima la fotocamera: senza connessione non c'è niente da interrogare.")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn(if (ui.probeBusy) "…" else "INTERROGA", Modifier.weight(1f), enabled = ui.connected && !ui.probeBusy) { dispatch(LabAction.Discover) }
            Btn("PROVA", Modifier.weight(1f), enabled = ui.connected && !ui.probeBusy) { dispatch(LabAction.Probe) }
        }
        OutlinedTextField(
            value = query, onValueChange = { query = it.take(200) },
            singleLine = true, textStyle = TextStyle(fontFamily = Mono, fontSize = 13.sp, color = Fg),
            placeholder = { T(if (ui.cameraType == CameraType.GX80) "mode=…" else "metodo o metodo(arg)", color = Faint, size = 13) },
            colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = Amber, unfocusedBorderColor = Line, cursorColor = Amber),
            modifier = Modifier.fillMaxWidth()
        )
        Btn("INVIA RICHIESTA", Modifier.fillMaxWidth(), enabled = ui.connected && !ui.probeBusy && query.isNotBlank()) { dispatch(LabAction.SendRaw(query.trim())) }
        if (ui.probeOutput.isNotBlank()) {
            Box(
                Modifier.fillMaxWidth().heightIn(max = 280.dp)
                    .border(1.dp, Line, RoundedCornerShape(4.dp)).background(Bg)
                    .verticalScroll(rememberScrollState()).padding(10.dp)
            ) { T(ui.probeOutput, color = Fg, size = 11, lines = 400) }
            Box(Modifier.align(Alignment.End).clickable { dispatch(LabAction.ClearProbe) }.padding(6.dp)) { T("pulisci", color = Dim, size = 11) }
        }
    }
}

@Composable
private fun SaveContent(ui: LabUiState, film: FilmProfile, onFilm: (FilmProfile) -> Unit, onSave: () -> Unit) {
    val first = ui.exposures.firstOrNull()
    Hint("La pellicola si vede ora nel mirino. Il file viene ricalcolato dai JPEG originali" +
        (first?.let { " a ${it.width}×${it.height}" } ?: "") + "; le parti mai esposte restano nere.")
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        FILMS.forEach { (f, name) ->
            val sel = f == film
            Box(
                Modifier.heightIn(min = 44.dp).clip(RoundedCornerShape(4.dp))
                    .background(if (sel) Amber else Color.Transparent)
                    .border(1.dp, if (sel) Amber else Line, RoundedCornerShape(4.dp))
                    .clickable { onFilm(f) }.padding(horizontal = 12.dp),
                contentAlignment = Alignment.Center
            ) { T(name, color = if (sel) Color.Black else Fg, size = 13, bold = sel) }
        }
    }
    Btn("SALVA IN GALLERIA", Modifier.fillMaxWidth(), primary = true, tall = true, enabled = !ui.saving, onClick = onSave)
}

// ----------------------- Componenti -----------------------

@Composable
private fun Group(title: String, content: @Composable ColumnScope.() -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        T(title, color = Amber, size = 11, bold = true)
        content()
    }
}

@Composable
private fun Hint(text: String) = T(text, color = Dim, size = 11, lines = 6)

@Composable
private fun Disclosure(title: String, open: Boolean, toggle: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    Column {
        Row(Modifier.fillMaxWidth().clickable { toggle() }.padding(vertical = 6.dp)) {
            T(if (open) "▾ $title" else "▸ $title", size = 12)
        }
        if (open) Column(Modifier.padding(start = 12.dp), verticalArrangement = Arrangement.spacedBy(3.dp), content = content)
    }
}

@Composable
private fun Toggle(title: String, help: String, on: Boolean, enabled: Boolean = true, onChange: (Boolean) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            T(title, color = if (enabled) Fg else Faint, size = 13, bold = true)
            T(help, color = Dim, size = 11, lines = 3)
        }
        Switch(
            checked = on, onCheckedChange = onChange, enabled = enabled,
            colors = SwitchDefaults.colors(checkedTrackColor = Amber, checkedThumbColor = Color.Black, uncheckedTrackColor = Surface2)
        )
    }
}

@Composable
private fun <V> Segmented(options: List<Pair<V, String>>, selected: V, modifier: Modifier = Modifier, small: Boolean = false, fill: Boolean = false, onSelect: (V) -> Unit) {
    Row(modifier.clip(RoundedCornerShape(4.dp)).border(1.dp, Line, RoundedCornerShape(4.dp))) {
        options.forEach { (v, label) ->
            val sel = v == selected
            Box(
                Modifier.let { if (fill) it.weight(1f) else it }
                    .heightIn(min = if (small) 32.dp else 40.dp)
                    .background(if (sel) Amber else Color.Transparent)
                    .clickable { onSelect(v) }.padding(horizontal = 12.dp),
                contentAlignment = Alignment.Center
            ) { T(label, color = if (sel) Color.Black else Dim, size = if (small) 11 else 12, bold = sel) }
        }
    }
}

@Composable
private fun LabeledSlider(valueText: String, value: Float, range: ClosedFloatingPointRange<Float>, steps: Int = 0, onChange: (Float) -> Unit) {
    Column {
        T(valueText, size = 14, bold = true)
        Slider(
            value = value, onValueChange = onChange, valueRange = range, steps = steps,
            colors = SliderDefaults.colors(
                thumbColor = Amber, activeTrackColor = Amber, inactiveTrackColor = Line,
                activeTickColor = Color.Transparent, inactiveTickColor = Color.Transparent
            )
        )
    }
}

@Composable
private fun Btn(text: String, modifier: Modifier = Modifier, primary: Boolean = false, tall: Boolean = false, enabled: Boolean = true, onClick: () -> Unit) {
    val on = primary && enabled
    Box(
        modifier
            .heightIn(min = if (tall) 54.dp else 46.dp)
            .clip(RoundedCornerShape(4.dp))
            .background(if (on) Amber else Color.Transparent)
            .border(1.dp, if (on) Amber else if (enabled) Line else Surface2, RoundedCornerShape(4.dp))
            .clickable(enabled = enabled) { onClick() }
            .padding(horizontal = 8.dp),
        contentAlignment = Alignment.Center
    ) { T(text, color = if (on) Color.Black else if (enabled) Fg else Faint, size = 13, bold = true) }
}

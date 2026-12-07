package com.gx80lab

import android.content.Context
import android.graphics.*
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.gx80lab.camera.*
import com.gx80lab.engine.*
import com.gx80lab.network.LumixNetworkBinder
import com.gx80lab.sensors.SynestheticTriggers
import kotlinx.coroutines.*
import java.io.File
import java.util.concurrent.Executors
import kotlin.math.pow

// ======================= Stato =======================

enum class CameraType(val label: String) { GX80("Panasonic GX80"), SONY("Sony a6000") }
enum class Tool(val label: String) { BRUSH("Pennello"), LINEAR("Sfumatura"), FULL("Tutto") }
enum class ViewMode(val label: String) { IMAGE("Immagine"), FINDER("Mirino") }
enum class StatusLevel { INFO, WORK, OK, ERROR }

data class ExposureCard(val id: Int, val label: String, val thumb: Bitmap, val settings: LiveCameraSettings?, val width: Int, val height: Int)

data class LabUiState(
    // fotocamera
    val cameraType: CameraType = CameraType.GX80,
    val connected: Boolean = false,
    val camera: LiveCameraSettings = LiveCameraSettings(),
    val readback: CameraReadback = CameraReadback(),
    val log: List<String> = emptyList(),
    // stato
    val message: String = "Non collegata · prova pure: le esposizioni vengono simulate",
    val level: StatusLevel = StatusLevel.INFO,
    val queue: Int = 0,
    val saving: Boolean = false,
    // immagine
    val live: Bitmap? = null,
    val image: Bitmap? = null,
    val aspect: Float = 4f / 3f,
    val exposures: List<ExposureCard> = emptyList(),
    val opCount: Int = 0,
    val source: Int? = null,
    // area
    val tool: Tool = Tool.BRUSH,
    val brushSize: Float = 0.06f,
    val brushHardness: Float = 0.25f,
    val brushIntensity: Float = 1f,
    val blend: Blend = Blend.NORMAL,
    val hasPending: Boolean = false,
    val overlay: Bitmap? = null,
    val overlayNonce: Int = 0,
    val view: ViewMode = ViewMode.IMAGE,
    // preferenze ed esperimenti
    val autoExpose: Boolean = true,
    val focusPull: Boolean = false,
    val focusSteps: Int = 8,
    val slitRecording: Boolean = false,
    val slitPreview: Bitmap? = null,
    val slitPosition: Float = 0.5f,
    val soundTrigger: Boolean = false,
    val bulbRunning: Boolean = false,
    val bulbElapsed: Int = 0,
    val liveNonce: Int = 0
) {
    val sourceCard get() = exposures.firstOrNull { it.id == source }
    val supportsFocusPull get() = cameraType == CameraType.GX80
}

// ======================= Azioni =======================

sealed interface LabAction {
    data class SetCameraType(val type: CameraType) : LabAction
    data object Connect : LabAction
    data object ReadSettings : LabAction
    data class SetCamera(val settings: LiveCameraSettings) : LabAction
    data class SetSource(val exposureId: Int?) : LabAction
    data class SetTool(val tool: Tool) : LabAction
    data class SetBrush(val size: Float? = null, val hardness: Float? = null, val intensity: Float? = null) : LabAction
    data class SetBlend(val blend: Blend) : LabAction
    data class SetView(val view: ViewMode) : LabAction
    data class SetAutoExpose(val on: Boolean) : LabAction
    data class SetFocusPull(val on: Boolean, val steps: Int? = null) : LabAction
    data class DrawStart(val x: Float, val y: Float) : LabAction
    data class DrawMove(val x: Float, val y: Float) : LabAction
    data object DrawEnd : LabAction
    data object Expose : LabAction
    data object Undo : LabAction
    data object NewImage : LabAction
    data class Save(val lookId: String) : LabAction
    data class Slit(val start: Boolean) : LabAction
    data class SetSlitPosition(val x: Float) : LabAction
    data class SoundTrigger(val on: Boolean) : LabAction
    data class Bulb(val start: Boolean) : LabAction
}

// ======================= Controller =======================

/**
 * Tutta la logica dell'app. Lo schermo legge [ui] e invia [dispatch].
 * Il compositore vive su un solo thread di calcolo; lo schermo riceve sempre copie complete.
 */
class LabController(
    private val context: Context,
    private val scope: CoroutineScope,
    private val requestMic: (onGranted: () -> Unit) -> Unit,
    private val saveJpeg: (Bitmap) -> Unit
) {
    var ui by mutableStateOf(LabUiState())
        private set

    private val render = Executors.newSingleThreadExecutor().asCoroutineDispatcher()
    private val composer = Composer(File(context.cacheDir, "exposures").apply { deleteRecursively() })
    private val network = LumixNetworkBinder(context)
    private val triggers = SynestheticTriggers(context)
    private var backend: CameraBackend? = null
    private var connectJob: Job? = null
    private var settingsJob: Job? = null
    private var liveSeen = false

    // area in attesa (non ancora esposta) e richieste in coda
    private val pending = mutableListOf<MaskElement>()
    private var strokePoints = mutableListOf<PointF>()
    private var strokeState: MaskCanvas.StrokeState? = null
    private var linearFrom: PointF? = null
    private var overlay = MaskCanvas(OVERLAY_W, (OVERLAY_W / ui.aspect).toInt())

    private class ShotRequest(val area: List<MaskElement>, val settings: LiveCameraSettings, val blend: Blend, val focusSteps: Int)
    private val queue = ArrayDeque<ShotRequest>()
    private var queueJob: Job? = null

    private val slit = SlitScanRecorder()

    init { set { copy(live = demoFrame()) } }

    private inline fun set(f: LabUiState.() -> LabUiState) { ui = ui.f() }
    private fun status(msg: String, level: StatusLevel = StatusLevel.INFO) = set { copy(message = msg, level = level) }
    private fun logLine(line: String) = scope.launch(Dispatchers.Main) {
        set { copy(log = (log + line).takeLast(40)) }
    }

    fun dispatch(a: LabAction) {
        when (a) {
            is LabAction.SetCameraType -> {
                if (a.type != ui.cameraType) disconnect()
                set { copy(cameraType = a.type, focusPull = focusPull && a.type == CameraType.GX80) }
            }
            LabAction.Connect -> connect()
            LabAction.ReadSettings -> scope.launch { backend?.takeIf { ui.connected }?.let { set { copy(readback = runBlockingRead(it)) } } }
            is LabAction.SetCamera -> setCamera(a.settings)
            is LabAction.SetSource -> set { copy(source = a.exposureId) }
            is LabAction.SetTool -> { clearPending(); set { copy(tool = a.tool) } }
            is LabAction.SetBrush -> set {
                copy(brushSize = a.size ?: brushSize, brushHardness = a.hardness ?: brushHardness, brushIntensity = a.intensity ?: brushIntensity)
            }
            is LabAction.SetBlend -> set { copy(blend = a.blend) }
            is LabAction.SetView -> set { copy(view = a.view) }
            is LabAction.SetAutoExpose -> set { copy(autoExpose = a.on) }
            is LabAction.SetFocusPull -> set { copy(focusPull = a.on && supportsFocusPull, focusSteps = a.steps ?: focusSteps) }
            is LabAction.DrawStart -> drawStart(PointF(a.x, a.y))
            is LabAction.DrawMove -> drawMove(PointF(a.x, a.y))
            LabAction.DrawEnd -> drawEnd()
            LabAction.Expose -> expose()
            LabAction.Undo -> undo()
            LabAction.NewImage -> newImage()
            is LabAction.Save -> save(a.lookId)
            is LabAction.Slit -> if (a.start) slitStart() else slitStop()
            is LabAction.SetSlitPosition -> set { copy(slitPosition = a.x) }
            is LabAction.SoundTrigger -> soundTrigger(a.on)
            is LabAction.Bulb -> if (a.start) bulbStart() else bulbStop()
        }
    }

    private suspend fun runBlockingRead(b: CameraBackend) = b.readSettings()

    // ---------------- Fotocamera ----------------

    private val uuid: String by lazy {
        val prefs = context.getSharedPreferences("gx80lab", Context.MODE_PRIVATE)
        prefs.getString("uuid", null) ?: run {
            val hex = (1..12).map { "0123456789ABCDEF"[kotlin.random.Random.nextInt(16)] }.joinToString("")
            "4D454930-0100-1000-8001-$hex".also { prefs.edit().putString("uuid", it).apply() }
        }
    }

    private fun connect() {
        connectJob?.cancel()
        disconnect()
        val b: CameraBackend = when (ui.cameraType) {
            CameraType.GX80 -> Gx80Backend(uuid, "GX80 Lab ${android.os.Build.MODEL}") { logLine(it) }
            CameraType.SONY -> SonyBackend({ logLine(it) })
        }
        backend = b
        status("Cerco la rete Wi-Fi della ${b.displayName}…", StatusLevel.WORK)
        network.bindToCameraWifi { event ->
            scope.launch(Dispatchers.Main) {
                when (event) {
                    LumixNetworkBinder.Event.Bound -> handshake(b)
                    LumixNetworkBinder.Event.NotFound -> status("Wi-Fi della fotocamera non trovato: collega il telefono alla sua rete", StatusLevel.ERROR)
                    LumixNetworkBinder.Event.Lost -> { disconnect(); status("Wi-Fi della fotocamera perso", StatusLevel.ERROR) }
                }
            }
        }
    }

    private fun handshake(b: CameraBackend) {
        connectJob?.cancel()
        connectJob = scope.launch {
            liveSeen = false
            val err = b.connect(
                scope = scope,
                onStatus = { msg -> scope.launch(Dispatchers.Main) { status(msg, StatusLevel.WORK) } },
                onFrame = ::onLiveFrame,
                onLost = { scope.launch(Dispatchers.Main) { disconnect(); status("Fotocamera non raggiungibile", StatusLevel.ERROR) } }
            )
            if (err != null) { status(err.replaceFirstChar { it.uppercase() }, StatusLevel.ERROR); return@launch }
            set { copy(connected = true) }
            val errors = b.applySettings(ui.camera, force = true)
            set { copy(readback = CameraReadback()) }
            val rb = b.readSettings()
            set { copy(readback = rb) }
            if (errors.isEmpty()) status("Collegata a ${b.displayName} · attendo il live", StatusLevel.OK)
            else status("Collegata · non accettato: ${errors.joinToString(" · ")}", StatusLevel.ERROR)
        }
    }

    fun disconnect() {
        backend?.disconnect()
        if (ui.connected) set { copy(connected = false) }
        if (ui.slitRecording) slitStop()
        if (ui.bulbRunning) { bulbJob?.cancel(); set { copy(bulbRunning = false) } }
    }

    private fun setCamera(s: LiveCameraSettings) {
        set { copy(camera = s) }
        val b = backend ?: return
        if (!ui.connected) return
        settingsJob?.cancel()
        settingsJob = scope.launch {
            delay(350)
            val errors = b.applySettings(s)
            val rb = b.readSettings()
            set { copy(readback = rb) }
            if (errors.isNotEmpty()) status("La fotocamera non accetta: ${errors.joinToString(" · ")}", StatusLevel.ERROR)
        }
    }

    private fun onLiveFrame(frame: Bitmap) {
        if (!liveSeen) {
            liveSeen = true
            status("Collegata · live attivo", StatusLevel.OK)
        }
        if (ui.slitRecording) {
            val more = slit.add(frame, ui.slitPosition, 2)
            set { copy(live = frame, slitPreview = slit.bitmap, liveNonce = liveNonce + 1) }
            if (!more) slitStop()
        } else {
            set { copy(live = frame, liveNonce = liveNonce + 1) }
        }
        val a = frame.width.toFloat() / frame.height
        if (composer.aspect == null && kotlin.math.abs(a - ui.aspect) > 0.01f) setAspect(a)
    }

    private fun setAspect(a: Float) {
        overlay = MaskCanvas(OVERLAY_W, (OVERLAY_W / a).toInt())
        set { copy(aspect = a) }
        redrawOverlay()
    }

    // ---------------- Area ----------------

    private fun strokeSpec(points: List<PointF>) =
        MaskElement.Stroke(points, ui.brushSize, ui.brushHardness, ui.brushIntensity)

    private fun drawStart(p: PointF) {
        when (ui.tool) {
            Tool.BRUSH -> {
                strokePoints = mutableListOf(p)
                strokeState = overlay.beginStroke(strokeSpec(strokePoints), p)
                bumpOverlay()
            }
            Tool.LINEAR -> { linearFrom = p; drawMove(p) }
            Tool.FULL -> Unit
        }
    }

    private fun drawMove(p: PointF) {
        when (ui.tool) {
            Tool.BRUSH -> {
                val s = strokeState ?: return
                strokePoints += p
                overlay.strokeTo(s, p)
                bumpOverlay()
            }
            Tool.LINEAR -> {
                val from = linearFrom ?: return
                redrawOverlay(extra = MaskElement.Linear(from, p))
                lastLinear = MaskElement.Linear(from, p)
            }
            Tool.FULL -> Unit
        }
    }

    private var lastLinear: MaskElement.Linear? = null

    private fun drawEnd() {
        when (ui.tool) {
            Tool.BRUSH -> {
                if (strokeState == null) return
                pending += strokeSpec(strokePoints.toList())
                strokeState = null
            }
            Tool.LINEAR -> {
                lastLinear?.let { pending += it }
                lastLinear = null
                linearFrom = null
            }
            Tool.FULL -> return
        }
        set { copy(hasPending = true) }
        if (ui.autoExpose) expose()
    }

    private fun clearPending() {
        pending.clear()
        strokeState = null
        set { copy(hasPending = false) }
        redrawOverlay()
    }

    /** Ridisegna la velatura: aree in coda + area in attesa (+ elemento in corso). */
    private fun redrawOverlay(extra: MaskElement? = null) {
        overlay.clear()
        queue.forEach { overlay.drawAll(it.area) }
        overlay.drawAll(pending)
        extra?.let { overlay.draw(it) }
        bumpOverlay()
    }

    private fun bumpOverlay() = set { copy(overlay = this@LabController.overlay.bitmap, overlayNonce = overlayNonce + 1) }

    // ---------------- Esposizione ----------------

    private fun expose() {
        val area: List<MaskElement> = if (ui.tool == Tool.FULL) listOf(MaskElement.Full) else pending.toList()
        if (area.isEmpty()) { status("Prima disegna l'area sul mirino", StatusLevel.INFO); return }
        pending.clear()
        set { copy(hasPending = false) }
        val src = ui.source
        if (src != null) {
            // riuso di un'esposizione già fatta: nessuno scatto
            val blend = ui.blend
            scope.launch {
                withContext(render) { composer.apply(Op(src, area, blend)) }
                publishImage()
                redrawOverlay()
                status("Area riempita da ${ui.sourceCard?.label ?: "E$src"}", StatusLevel.OK)
            }
        } else {
            queue.addLast(ShotRequest(area, ui.camera, ui.blend, if (ui.focusPull) ui.focusSteps else 0))
            set { copy(queue = this@LabController.queue.size) }
            redrawOverlay()
            runQueue()
        }
    }

    private fun runQueue() {
        if (queueJob?.isActive == true) return
        queueJob = scope.launch {
            while (queue.isNotEmpty()) {
                val req = queue.first()
                val n = ui.exposures.size + 1
                val ok = runCatching { shoot(req, n) }.onFailure {
                    status("Esposizione $n non riuscita: ${it.message}", StatusLevel.ERROR)
                }.getOrDefault(false)
                queue.removeFirst()
                if (!ok) {
                    // l'area torna in attesa: si può riprovare senza ridisegnarla
                    pending.addAll(0, req.area.filter { it !is MaskElement.Full })
                    set { copy(hasPending = pending.isNotEmpty()) }
                }
                set { copy(queue = this@LabController.queue.size) }
                redrawOverlay()
            }
        }
    }

    private suspend fun shoot(req: ShotRequest, n: Int): Boolean {
        val label = "E$n"
        val b = backend
        val exposure: Exposure = if (b == null || !ui.connected) {
            status("$label simulata (non collegata)", StatusLevel.WORK)
            val sim = simulate(demoFrame(), req.settings)
            withContext(render) { composer.addExposure(sim, label, req.settings) }
        } else {
            status("$label · scatto ${req.settings.shutterLabel}…", StatusLevel.WORK)
            val r = b.captureAndFetch(req.settings, req.focusSteps) { msg ->
                scope.launch(Dispatchers.Main) { status("$label · $msg", StatusLevel.WORK) }
            }
            val bytes = r.bytes ?: run {
                status("$label non riuscita: ${r.error}", StatusLevel.ERROR)
                return false
            }
            status("$label · elaboro ${bytes.size / 1024} KB…", StatusLevel.WORK)
            withContext(render) { composer.addExposure(bytes, label, req.settings) }
        }
        withContext(render) { composer.apply(Op(exposure.id, req.area, req.blend)) }
        if (composer.aspect != null && kotlin.math.abs(composer.aspect!! - ui.aspect) > 0.01f) setAspect(composer.aspect!!)
        publishImage()
        status("$label entrata nell'immagine · ${exposure.fullWidth}×${exposure.fullHeight}", StatusLevel.OK)
        return true
    }

    private suspend fun publishImage() {
        val (img, cards, ops) = withContext(render) {
            Triple(
                if (composer.isEmpty()) null else composer.snapshot(),
                composer.exposures.map { ExposureCard(it.id, it.label, it.thumb, it.settings, it.fullWidth, it.fullHeight) },
                composer.ops.size
            )
        }
        set { copy(image = img, exposures = cards, opCount = ops) }
    }

    private fun undo() {
        if (pending.isNotEmpty() || strokeState != null) {
            clearPending()
            status("Area in attesa cancellata")
            return
        }
        scope.launch {
            val done = withContext(render) { composer.undo() }
            publishImage()
            status(if (done) "Ultima esposizione tolta dall'immagine" else "Niente da annullare")
        }
    }

    private fun newImage() {
        queue.clear()
        queueJob?.cancel()
        clearPending()
        scope.launch {
            withContext(render) { composer.clear() }
            set { copy(image = null, exposures = emptyList(), opCount = 0, source = null, queue = 0) }
            ui.live?.let { setAspect(it.width.toFloat() / it.height) }
            status("Nuova immagine")
        }
    }

    private fun save(lookId: String) {
        if (ui.saving) return
        if (composer.isEmpty()) { status("L'immagine è vuota: esponi almeno un'area", StatusLevel.INFO); return }
        set { copy(saving = true) }
        status("Calcolo l'immagine a piena risoluzione…", StatusLevel.WORK)
        scope.launch {
            val r = withContext(render) {
                runCatching {
                    val full = try { composer.renderFull(6000) } catch (e: OutOfMemoryError) { composer.renderFull(3000) }
                    val out = Looks.apply(context, lookId, full)
                    saveJpeg(out)
                    "${out.width}×${out.height}"
                }
            }
            set { copy(saving = false) }
            r.fold({ status("Salvata in Galleria (Pictures/LumixGX80Lab) · $it", StatusLevel.OK) },
                { status("Salvataggio non riuscito: ${it.message}", StatusLevel.ERROR) })
        }
    }

    // ---------------- Esperimenti ----------------

    private fun slitStart() {
        if (!ui.connected) { status("Lo slit-scan usa il live: collega prima la fotocamera", StatusLevel.INFO); return }
        slit.reset()
        set { copy(slitRecording = true, slitPreview = null) }
        status("Slit-scan: registro una colonna per fotogramma…", StatusLevel.WORK)
    }

    private fun slitStop() {
        val bmp = slit.bitmap
        set { copy(slitRecording = false) }
        if (bmp == null) return
        scope.launch {
            val e = withContext(render) { composer.addExposure(bmp, "Slit", null) }
            publishImage()
            set { copy(source = e.id, slitPreview = null) }
            status("Slit-scan pronto come esposizione ${e.label}: disegna dove farlo entrare", StatusLevel.OK)
        }
    }

    // Posa B / lunga (sperimentale): otturatore aperto finché l'utente non chiude.
    private var bulbJob: Job? = null

    private fun bulbStart() {
        if (ui.bulbRunning) return
        if (ui.slitRecording) slitStop()
        set { copy(bulbRunning = true, bulbElapsed = 0) }
        bulbJob = scope.launch {
            val b = backend
            if (b != null && ui.connected) {
                val r = b.bulbOpen { msg -> scope.launch(Dispatchers.Main) { status("Posa B · $msg", StatusLevel.WORK) } }
                if (!r.ok) {
                    set { copy(bulbRunning = false) }
                    status("Posa B rifiutata: ${r.error} · serve M con ghiera su B", StatusLevel.ERROR)
                    return@launch
                }
            } else {
                status("Posa B simulata (non collegata) · premi di nuovo per chiudere", StatusLevel.WORK)
            }
            val start = System.currentTimeMillis()
            while (isActive && ui.bulbRunning) {
                set { copy(bulbElapsed = ((System.currentTimeMillis() - start) / 1000).toInt()) }
                status("Posa B aperta · ${ui.bulbElapsed}s (chiudi quando vuoi)", StatusLevel.WORK)
                delay(1000)
            }
        }
    }

    private fun bulbStop() {
        if (!ui.bulbRunning) return
        val seconds = ui.bulbElapsed
        set { copy(bulbRunning = false) }
        bulbJob?.cancel()
        scope.launch {
            val b = backend
            val label = "B${seconds}s"
            val exposure: Exposure = if (b != null && ui.connected) {
                val r = b.bulbCloseAndFetch { msg -> scope.launch(Dispatchers.Main) { status("Posa B · $msg", StatusLevel.WORK) } }
                val bytes = r.bytes ?: run {
                    status("Posa B non riuscita: ${r.error}", StatusLevel.ERROR)
                    return@launch
                }
                status("Posa B · elaboro ${bytes.size / 1024} KB…", StatusLevel.WORK)
                withContext(render) { composer.addExposure(bytes, label, ui.camera) }
            } else {
                val sim = simulate(demoFrame(), ui.camera.copy(shutterLabel = "${seconds.coerceAtLeast(1)}\""))
                withContext(render) { composer.addExposure(sim, label, ui.camera) }
            }
            withContext(render) { composer.apply(Op(exposure.id, listOf(MaskElement.Full), Blend.NORMAL)) }
            if (composer.aspect != null && kotlin.math.abs(composer.aspect!! - ui.aspect) > 0.01f) setAspect(composer.aspect!!)
            publishImage()
            set { copy(source = exposure.id) }
            status("Posa B di ${seconds}s entrata come ${exposure.label} · ${exposure.fullWidth}×${exposure.fullHeight}", StatusLevel.OK)
        }
    }

    private fun soundTrigger(on: Boolean) {
        if (!on) {
            triggers.stopAll()
            set { copy(soundTrigger = false) }
            status("Scatto al suono spento")
            return
        }
        requestMic {
            runCatching {
                triggers.startAudioPeakTrigger(scope) {
                    withContext(Dispatchers.Main) { if (ui.hasPending || ui.tool == Tool.FULL) expose() }
                }
            }.onSuccess {
                set { copy(soundTrigger = true) }
                status("In ascolto: un suono forte espone l'area disegnata")
            }.onFailure { status("Microfono non disponibile", StatusLevel.ERROR) }
        }
    }

    fun release() {
        triggers.stopAll()
        disconnect()
        network.release()
        render.close()
    }

    // ---------------- Demo ----------------

    private fun simulate(src: Bitmap, c: LiveCameraSettings): Bitmap {
        val t = ExposureScale.seconds(c.shutterLabel) / (1.0 / 125)
        val iso = (c.iso.toDoubleOrNull() ?: 400.0) / 400.0
        val f = c.apertureLabel.toDoubleOrNull() ?: 4.0
        val gain = (t * iso * (4.0 / f).pow(2) * 2.0.pow(c.exposureThirds / 3.0)).toFloat().coerceIn(0.03f, 20f)
        val out = Bitmap.createBitmap(src.width, src.height, Bitmap.Config.ARGB_8888)
        Canvas(out).drawBitmap(src, 0f, 0f, Paint().apply {
            colorFilter = ColorMatrixColorFilter(ColorMatrix().apply { setScale(gain, gain, gain, 1f) })
        })
        return out
    }

    companion object {
        const val OVERLAY_W = 480

        fun demoFrame(w: Int = 1600, h: Int = 1200): Bitmap {
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val c = Canvas(bmp)
            val p = Paint(Paint.ANTI_ALIAS_FLAG)
            p.shader = LinearGradient(0f, 0f, 0f, h.toFloat(), 0xFF2B3A67.toInt(), 0xFFC8794A.toInt(), Shader.TileMode.CLAMP)
            c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
            p.shader = RadialGradient(w * 0.68f, h * 0.5f, h * 0.16f, 0xFFFFF3D0.toInt(), 0x00FFF3D0, Shader.TileMode.CLAMP)
            c.drawCircle(w * 0.68f, h * 0.5f, h * 0.16f, p)
            p.shader = null
            p.color = 0xFF14161C.toInt()
            c.drawPath(Path().apply {
                moveTo(0f, h * 0.74f)
                quadTo(w * 0.25f, h * 0.58f, w * 0.5f, h * 0.72f)
                quadTo(w * 0.75f, h * 0.86f, w.toFloat(), h * 0.68f)
                lineTo(w.toFloat(), h.toFloat()); lineTo(0f, h.toFloat()); close()
            }, p)
            p.color = 0xFF2A2018.toInt()
            c.drawRect(w * 0.2f, h * 0.45f, w * 0.27f, h * 0.8f, p)
            c.drawCircle(w * 0.235f, h * 0.41f, h * 0.05f, p)
            return bmp
        }
    }
}

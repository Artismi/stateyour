package com.gx80lab

import android.Manifest
import android.content.ContentValues
import android.content.pm.PackageManager
import android.graphics.*
import android.os.Bundle
import android.provider.MediaStore
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.*
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.gx80lab.camera.*
import com.gx80lab.engine.*
import com.gx80lab.network.LumixNetworkBinder
import com.gx80lab.sensors.SynestheticTriggers
import com.gx80lab.ui.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.max
import kotlin.math.pow

class MainActivity : ComponentActivity() {
    private lateinit var networkBinder: LumixNetworkBinder
    private lateinit var triggers: SynestheticTriggers
    private val engine = VirtualSensorEngine(maxLongSide = 3072)
    private var backend: CameraBackend? = null

    private var labState by mutableStateOf(LabState())
    private var liveFrame by mutableStateOf<Bitmap?>(null)
    private var statusText by mutableStateOf("Non collegata · prova offline con l'immagine demo")
    private var renderNonce by mutableIntStateOf(0)
    private var connected by mutableStateOf(false)
    private var busy by mutableStateOf(false)
    private var readback by mutableStateOf("")
    private val logLines = mutableStateListOf<String>()
    private var settingsJob: Job? = null
    private var connectJob: Job? = null
    private var liveConfirmed = false

    // Gesti di esposizione: tratti in attesa e coda di scatti da fondere
    private val pendingStrokes = mutableStateListOf<List<androidx.compose.ui.geometry.Offset>>()
    private var currentStroke = mutableListOf<androidx.compose.ui.geometry.Offset>()
    private class ExposureJob(val strokes: List<List<PointF>>, val settings: LiveCameraSettings, val spec: BrushSpec, val film: FilmProfile, val full: Boolean)
    private val jobs = ArrayDeque<ExposureJob>()
    private var queued by mutableIntStateOf(0)
    private var exposures by mutableIntStateOf(0)
    private var jobRunner: Job? = null

    private var pendingAudioStart = false
    private val micPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (ok && pendingAudioStart) startAudioTrigger() else if (!ok) statusText = "Permesso microfono negato"
        pendingAudioStart = false
    }

    private val log: (String) -> Unit = { line ->
        runOnUiThread {
            logLines += line
            if (logLines.size > 40) logLines.removeRange(0, logLines.size - 40)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        networkBinder = LumixNetworkBinder(this)
        triggers = SynestheticTriggers(this)
        liveFrame = demoFrame()

        setContent {
            MaterialTheme(colorScheme = darkColorScheme()) {
                val s = labState
                val active = activeLayer(s)
                Gx80LabScreen(
                    ui = LabUi(
                        liveFrame = liveFrame,
                        plate = engine.compositePlate,
                        activeLayer = active?.bitmap,
                        layers = engine.layers.map { LayerInfo(it.id, it.label) },
                        renderNonce = renderNonce,
                        pendingStrokes = pendingStrokes.toList(),
                        queued = queued,
                        exposures = exposures,
                        status = statusText,
                        connected = connected,
                        busy = busy,
                        cameraReadback = readback,
                        log = logLines.toList(),
                        state = s
                    ),
                    act = LabActions(
                        onStateChange = ::updateState,
                        onConnect = ::connect,
                        onShootLayer = ::shootLayer,
                        onShutterOnly = ::shutterOnly,
                        onCaptureZone = ::applyZone,
                        onGestureStart = { nx, ny ->
                            currentStroke = mutableListOf(androidx.compose.ui.geometry.Offset(nx, ny))
                            pendingStrokes += currentStroke.toList()
                        },
                        onGestureMove = { nx, ny ->
                            currentStroke += androidx.compose.ui.geometry.Offset(nx, ny)
                            if (pendingStrokes.isNotEmpty()) pendingStrokes[pendingStrokes.lastIndex] = currentStroke.toList()
                        },
                        onGestureEnd = { if (labState.shootOnRelease) exposeNow(full = false) },
                        onExposeNow = { exposeNow(full = false) },
                        onExposeFull = { exposeNow(full = true) },
                        onDiscardStrokes = { pendingStrokes.clear(); statusText = "Tratti cancellati" },
                        onNewImage = {
                            engine.newImage(); pendingStrokes.clear(); exposures = 0
                            liveFrame?.let { engine.matchAspect(it.width, it.height) }
                            renderNonce++; statusText = "Nuova immagine"
                        },
                        onBrushStart = ::brushStart,
                        onBrushMove = { nx, ny -> engine.brushMove(nx, ny); renderNonce++ },
                        onBrushEnd = { engine.brushEnd() },
                        onUndo = { if (engine.undo()) { renderNonce++; statusText = "Annullato" } else statusText = "Niente da annullare" },
                        onToggleSlitScan = ::toggleSlit,
                        onFocusPullShot = ::focusPull,
                        onToggleAudioTrigger = ::toggleAudio,
                        onUseAsBase = {
                            activeLayer(labState)?.let { engine.useAsBase(it); renderNonce++; statusText = "Strato usato come base" }
                        },
                        onDeleteLayer = ::deleteLayer,
                        onReadSettings = ::readSettings,
                        onSave = ::save,
                        onClearWork = { engine.clearWork(); renderNonce++; statusText = "Ripartito dalla base" }
                    )
                )
            }
        }
    }

    private fun activeLayer(s: LabState): Layer? =
        engine.layers.firstOrNull { it.id == s.activeLayerId } ?: engine.layers.lastOrNull()

    /** Sorgente da cui dipingere: lo strato attivo (piena qualità) o, se non ce ne sono, il live. */
    private fun paintSource(): Bitmap? = activeLayer(labState)?.bitmap ?: liveFrame

    // ---------------- Regolazioni ----------------

    private fun updateState(next: LabState) {
        val prev = labState
        labState = next
        if (next.cameraType != prev.cameraType && connected) {
            disconnectCamera()
            statusText = "Fotocamera cambiata: premi COLLEGA"
        }
        if (next.camera != prev.camera && connected) {
            settingsJob?.cancel()
            settingsJob = lifecycleScope.launch {
                delay(350)
                val b = backend ?: return@launch
                val errors = b.applySettings(next.camera)
                statusText = if (errors.isEmpty()) "Regolazioni accettate dalla fotocamera"
                else "Rifiutato: ${errors.joinToString(" · ")}"
                readback = b.readSettings()
            }
        }
    }

    private fun readSettings() {
        val b = backend
        if (!connected || b == null) { statusText = "Non collegata"; return }
        lifecycleScope.launch { readback = b.readSettings() }
    }

    // ---------------- Connessione ----------------

    private val cameraUuid: String by lazy {
        val prefs = getSharedPreferences("gx80lab", MODE_PRIVATE)
        prefs.getString("uuid", null) ?: run {
            val hex = (1..12).map { "0123456789ABCDEF"[kotlin.random.Random.nextInt(16)] }.joinToString("")
            "4D454930-0100-1000-8001-$hex".also { prefs.edit().putString("uuid", it).apply() }
        }
    }

    private fun connect() {
        connectJob?.cancel()
        disconnectCamera()
        val b: CameraBackend = when (labState.cameraType) {
            CameraType.GX80 -> Gx80Backend(cameraUuid, "GX80 Lab ${android.os.Build.MODEL}", log)
            CameraType.SONY -> SonyBackend(log)
        }
        backend = b
        statusText = "Cerco la rete Wi-Fi della ${b.displayName}..."
        networkBinder.bindToCameraWifi { event ->
            runOnUiThread {
                when (event) {
                    LumixNetworkBinder.Event.Bound -> handshake(b)
                    LumixNetworkBinder.Event.NotFound ->
                        statusText = "Wi-Fi non trovato: collega il telefono alla rete della fotocamera"
                    LumixNetworkBinder.Event.Lost -> {
                        disconnectCamera()
                        statusText = "Wi-Fi della fotocamera perso"
                    }
                }
            }
        }
    }

    private fun handshake(b: CameraBackend) {
        connectJob?.cancel()
        connectJob = lifecycleScope.launch {
            liveConfirmed = false
            val err = b.connect(
                scope = lifecycleScope,
                onStatus = { msg -> runOnUiThread { statusText = msg } },
                onFrame = ::onLiveFrame,
                onLost = { runOnUiThread { disconnectCamera(); statusText = "Fotocamera non raggiungibile" } }
            )
            if (err != null) {
                statusText = err
                return@launch
            }
            connected = true
            val errors = b.applySettings(labState.camera, force = true)
            readback = b.readSettings()
            statusText = if (errors.isEmpty()) "Collegata · in attesa del live..."
            else "Collegata · rifiutato: ${errors.joinToString(" · ")}"
        }
    }

    private fun disconnectCamera() {
        connected = false
        backend?.disconnect()
        if (labState.slitRunning) labState = labState.copy(slitRunning = false)
    }

    private fun onLiveFrame(frame: Bitmap) {
        if (!liveConfirmed) {
            liveConfirmed = true
            statusText = "Collegata · live attivo"
        }
        liveFrame = frame
        engine.matchAspect(frame.width, frame.height)
        val s = labState
        if (s.slitRunning) engine.appendSlitScanColumn(frame, s.slitPosition, s.slitWidth, s.film)
        renderNonce++
    }

    // ---------------- Gesti di esposizione ----------------

    /** Trasforma i tratti in attesa (o tutto il fotogramma) in uno scatto in coda. */
    private fun exposeNow(full: Boolean) {
        val s = labState
        val strokes = pendingStrokes.map { st -> st.map { PointF(it.x, it.y) } }
        if (!full && strokes.isEmpty()) { statusText = "Dipingi prima sul live dove vuoi la luce"; return }
        pendingStrokes.clear()
        jobs.addLast(ExposureJob(strokes, s.camera, BrushSpec(s.brushSize, s.brushHardness, s.brushIntensity, s.brushBlend), s.film, full))
        queued = jobs.size
        renderNonce++
        runJobs()
    }

    private fun runJobs() {
        if (jobRunner?.isActive == true) return
        jobRunner = lifecycleScope.launch {
            busy = true
            try {
                while (jobs.isNotEmpty()) {
                    val job = jobs.first()
                    val n = exposures + 1
                    val src = acquirePhoto(job.settings, "Esposizione $n") ?: run {
                        // fallita: i tratti tornano in attesa per riprovare
                        jobs.removeFirst()
                        job.strokes.forEach { st -> pendingStrokes += st.map { androidx.compose.ui.geometry.Offset(it.x, it.y) } }
                        null
                    } ?: continue
                    withContext(Dispatchers.Default) {
                        engine.exposeGesture(src, job.strokes, job.spec, job.film, job.full)
                    }
                    val label = "E$n ${job.settings.shutterLabel} f${job.settings.apertureLabel}"
                    val layer = engine.addLayer(src, label, asBase = false)
                    if (layer.bitmap !== src) src.recycle()
                    jobs.removeFirst()
                    exposures = engine.exposures
                    queued = jobs.size
                    renderNonce++
                    statusText = "Esposizione $n fusa · ${engine.width}×${engine.height}"
                }
            } finally {
                queued = jobs.size
                busy = false
            }
        }
    }

    /** Scatta e scarica la foto vera; offline usa una simulazione sulla demo. */
    private suspend fun acquirePhoto(settings: LiveCameraSettings, what: String): Bitmap? {
        val b = backend
        if (!connected || b == null) {
            statusText = "$what simulata (non collegata)"
            return simulatedExposure(demoFrame(), settings)
        }
        val r = b.captureAndFetch(settings) { msg -> runOnUiThread { statusText = "$what · $msg" } }
        val bytes = r.bytes ?: run {
            statusText = "$what non riuscita: ${r.error}"
            return null
        }
        statusText = "$what · elaboro la foto (${bytes.size / 1024} KB)..."
        return withContext(Dispatchers.Default) { decodeLarge(bytes) } ?: run {
            statusText = "$what: foto non leggibile"
            null
        }
    }

    // ---------------- Strati ----------------

    private fun shootLayer() {
        if (busy) return
        val s = labState
        val label = "ISO${s.camera.iso} ${s.camera.shutterLabel} f${s.camera.apertureLabel}"
        val b = backend
        if (!connected || b == null) {
            // Offline: strato simulato dalla demo, più o meno esposto secondo le regolazioni
            addLayer(simulatedExposure(liveFrame ?: demoFrame(), s.camera), "demo $label")
            statusText = "Strato demo aggiunto (non collegata)"
            return
        }
        busy = true
        lifecycleScope.launch {
            try {
                val r = b.captureAndFetch(s.camera) { msg -> runOnUiThread { statusText = msg } }
                val bytes = r.bytes
                if (bytes == null) {
                    statusText = "Foto non scaricata: ${r.error}"
                    return@launch
                }
                statusText = "Elaboro la foto (${bytes.size / 1024} KB)..."
                val bmp = withContext(Dispatchers.Default) { decodeLarge(bytes) }
                if (bmp == null) {
                    statusText = "Foto scaricata ma non leggibile"
                    return@launch
                }
                val origW = bmp.width
                val origH = bmp.height
                addLayer(bmp, label)
                statusText = "Strato ${engine.layers.size} aggiunto · foto ${origW}×${origH}"
            } finally {
                busy = false
            }
        }
    }

    private fun addLayer(bmp: Bitmap, label: String) {
        val layer = engine.addLayer(bmp, label)
        if (layer.bitmap !== bmp) bmp.recycle()
        labState = labState.copy(activeLayerId = layer.id)
        renderNonce++
    }

    private fun deleteLayer() {
        val l = activeLayer(labState) ?: return
        engine.removeLayer(l)
        labState = labState.copy(activeLayerId = engine.layers.lastOrNull()?.id)
        renderNonce++
        statusText = "Strato eliminato"
    }

    private fun decodeLarge(bytes: ByteArray): Bitmap? {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
        var sample = 1
        while (max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= 2400) sample *= 2
        return BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply {
            inSampleSize = sample
            inPreferredConfig = Bitmap.Config.ARGB_8888
        })
    }

    private fun simulatedExposure(src: Bitmap, c: LiveCameraSettings): Bitmap {
        val t = ExposureScale.seconds(c.shutterLabel) / (1.0 / 125)
        val iso = (c.iso.toDoubleOrNull() ?: 400.0) / 400.0
        val f = (c.apertureLabel.toDoubleOrNull() ?: 4.0)
        val gain = (t * iso * (4.0 / f).pow(2) * 2.0.pow(c.exposureThirds / 3.0)).toFloat().coerceIn(0.05f, 16f)
        val out = Bitmap.createBitmap(src.width, src.height, Bitmap.Config.ARGB_8888)
        Canvas(out).drawBitmap(src, 0f, 0f, Paint().apply { colorFilter = ColorMatrixColorFilter(ColorMatrix().apply { setScale(gain, gain, gain, 1f) }) })
        return out
    }

    // ---------------- Pennello e zone ----------------

    private fun brushStart(nx: Float, ny: Float) {
        val src = paintSource() ?: return
        val s = labState
        engine.brushStart(src, nx, ny, BrushSpec(s.brushSize, s.brushHardness, s.brushIntensity, s.brushBlend), s.film)
        renderNonce++
    }

    private fun applyZone() {
        val src = paintSource() ?: run { statusText = "Scatta prima uno strato"; return }
        val s = labState
        engine.applyZone(src, LabOptions.zones[s.zoneIndex].second, s.zoneFeather, s.zoneBlend, s.film)
        renderNonce++
        statusText = if (engine.layers.isEmpty()) "Zona fusa (dal live: scatta uno strato per la piena qualità)" else "Zona fusa dallo strato attivo"
    }

    private fun toggleSlit(active: Boolean) {
        if (active) engine.resetPlate()
        labState = labState.copy(slitRunning = active)
        renderNonce++
        statusText = when {
            active && !connected -> "Slit-scan attivo (serve il live della fotocamera)"
            active -> "Slit-scan in corso"
            else -> "Slit-scan in pausa"
        }
    }

    // ---------------- Scatti ----------------

    private fun shutterOnly() {
        val b = backend
        if (!connected || b == null) { statusText = "Non collegata"; return }
        lifecycleScope.launch {
            val r = b.capture()
            statusText = if (r.ok) "Scatto salvato sulla scheda" else "Scatto rifiutato: ${r.error}"
        }
    }

    private fun focusPull() {
        val b = backend
        if (!connected || b == null) { statusText = "Non collegata"; return }
        if (!b.supportsFocusPull) { statusText = "Fuoco mosso non disponibile con ${b.displayName}"; return }
        val steps = labState.focusSteps
        lifecycleScope.launch {
            statusText = "Fuoco mosso ($steps passi)..."
            val r = b.focusPull(steps)
            statusText = if (r.ok) "Fuoco mosso completato (foto sulla scheda)" else "Scatto rifiutato: ${r.error}"
        }
    }

    private fun toggleAudio(enable: Boolean) {
        if (!enable) {
            triggers.stopAll()
            labState = labState.copy(audioActive = false)
            statusText = "Scatto a suono disattivato"
            return
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            startAudioTrigger()
        } else {
            pendingAudioStart = true
            micPermission.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    private fun startAudioTrigger() {
        triggers.stopAll()
        runCatching {
            triggers.startAudioPeakTrigger(lifecycleScope, amplitudeThreshold = labState.audioThreshold) {
                val b = backend
                if (connected && b != null) b.capture()
                runOnUiThread { statusText = "Suono rilevato: scatto!" }
            }
        }.onSuccess {
            labState = labState.copy(audioActive = true)
            statusText = "In ascolto..."
        }.onFailure {
            statusText = "Microfono non disponibile"
        }
    }

    // ---------------- Salvataggio ----------------

    private fun save() {
        val s = labState
        if (busy) return
        busy = true
        statusText = "Salvataggio..."
        lifecycleScope.launch {
            val result = withContext(Dispatchers.Default) {
                runCatching {
                    val flat = engine.flattened()
                    val out = FilmEmulationEngine.applyProfile(flat, s.film)
                    saveJpeg(out)
                    "${out.width}×${out.height}"
                }
            }
            busy = false
            statusText = result.fold(
                { "Salvato in Galleria · Pictures/LumixGX80Lab · $it" },
                { "Errore salvataggio: ${it.message}" }
            )
        }
    }

    private fun saveJpeg(bitmap: Bitmap) {
        val values = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, "GX80_Lab_${System.currentTimeMillis()}.jpg")
            put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
            put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/LumixGX80Lab")
        }
        val uri = contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values) ?: error("MediaStore non disponibile")
        contentResolver.openOutputStream(uri)?.use { out -> bitmap.compress(Bitmap.CompressFormat.JPEG, 95, out) }
    }

    /** Immagine di prova, così pennello e zone si possono provare senza fotocamera. */
    private fun demoFrame(): Bitmap {
        val w = 1280
        val h = 960
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        p.shader = LinearGradient(0f, 0f, 0f, h.toFloat(), 0xFF1E3A8A.toInt(), 0xFFF97316.toInt(), Shader.TileMode.CLAMP)
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.shader = RadialGradient(w * 0.68f, h * 0.55f, 180f, 0xFFFFF7D6.toInt(), 0x00FFF7D6, Shader.TileMode.CLAMP)
        c.drawCircle(w * 0.68f, h * 0.55f, 180f, p)
        p.shader = null
        p.color = 0xFF111111.toInt()
        val hills = Path().apply {
            moveTo(0f, h * 0.78f)
            quadTo(w * 0.25f, h * 0.6f, w * 0.5f, h * 0.75f)
            quadTo(w * 0.75f, h * 0.88f, w.toFloat(), h * 0.7f)
            lineTo(w.toFloat(), h.toFloat()); lineTo(0f, h.toFloat()); close()
        }
        c.drawPath(hills, p)
        return bmp
    }

    override fun onDestroy() {
        super.onDestroy()
        triggers.stopAll()
        disconnectCamera()
        networkBinder.release()
    }
}

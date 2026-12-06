package com.gx80lab

import android.Manifest
import android.content.ContentValues
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.os.Bundle
import android.provider.MediaStore
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.*
import androidx.compose.ui.graphics.Color
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.gx80lab.camera.*
import com.gx80lab.engine.*
import com.gx80lab.network.LumixNetworkBinder
import com.gx80lab.sensors.SynestheticTriggers
import com.gx80lab.ui.Gx80LabScreen
import com.gx80lab.ui.LabOptions
import com.gx80lab.ui.LabState
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private lateinit var networkBinder: LumixNetworkBinder
    private val cgiClient = LumixCgiClient()
    private val udpReceiver = LumixUdpStreamReceiver(49152)
    private val sensorEngine = VirtualSensorEngine(1280, 960)
    private lateinit var triggers: SynestheticTriggers

    // Stato condiviso (letto anche dalle callback del flusso UDP)
    private var labState by mutableStateOf(LabState())
    private var liveFrame by mutableStateOf<Bitmap?>(null)
    private var statusText by mutableStateOf("Demo offline · tocca ☰ e Collega GX80")
    private var renderNonce by mutableIntStateOf(0)
    private var connected by mutableStateOf(false)
    private var settingsJob: Job? = null
    private var connectJob: Job? = null
    private var liveConfirmed = false

    private var pendingAudioStart = false
    private val micPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (ok && pendingAudioStart) startAudioTrigger()
        else if (!ok) statusText = "Permesso microfono negato"
        pendingAudioStart = false
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        networkBinder = LumixNetworkBinder(this)
        triggers = SynestheticTriggers(this)
        liveFrame = demoFrame()

        setContent {
            MaterialTheme(colorScheme = darkColorScheme(primary = Color(0xFFFDBA74))) {
                Gx80LabScreen(
                    liveFrame = liveFrame,
                    compositePlate = sensorEngine.compositePlate,
                    renderNonce = renderNonce,
                    connectionStatus = statusText,
                    connected = connected,
                    state = labState,
                    onStateChange = ::updateState,
                    onConnect = ::connect,
                    onShutter = ::shutter,
                    onCaptureZone = ::captureZone,
                    onBrushStart = { nx, ny -> brush(nx, ny, start = true) },
                    onBrushMove = { nx, ny -> brush(nx, ny, start = false) },
                    onBrushEnd = { sensorEngine.paintLightBrushEnd() },
                    onToggleSlitScan = ::toggleSlit,
                    onFocusPullShot = ::focusPull,
                    onToggleAudioTrigger = ::toggleAudio,
                    onSave = ::save,
                    onResetPlate = {
                        sensorEngine.resetPlate()
                        renderNonce++
                        statusText = "Tavola pulita"
                    }
                )
            }
        }
    }

    private fun updateState(next: LabState) {
        val cameraChanged = next.camera != labState.camera
        labState = next
        if (cameraChanged && connected) {
            // Attende che il dito si fermi, poi invia solo i valori cambiati
            settingsJob?.cancel()
            settingsJob = lifecycleScope.launch {
                delay(300)
                val errors = cgiClient.applySettings(next.camera)
                statusText = if (errors.isEmpty()) "Impostazioni inviate"
                else "Rifiutato: ${errors.joinToString(" · ")} (ghiera su M?)"
            }
        }
    }

    private val cameraUuid: String by lazy {
        val prefs = getSharedPreferences("gx80lab", MODE_PRIVATE)
        prefs.getString("uuid", null) ?: run {
            val hex = (1..12).map { "0123456789ABCDEF"[kotlin.random.Random.nextInt(16)] }.joinToString("")
            val id = "4D454930-0100-1000-8001-$hex"
            prefs.edit().putString("uuid", id).apply()
            id
        }
    }

    private fun connect() {
        connectJob?.cancel()
        disconnectCamera()
        statusText = "Cerco la rete Wi-Fi della GX80..."
        networkBinder.bindToCameraWifi { event ->
            runOnUiThread {
                when (event) {
                    LumixNetworkBinder.Event.Bound -> handshake()
                    LumixNetworkBinder.Event.NotFound ->
                        statusText = "Wi-Fi GX80 non trovato: collega il telefono alla rete della fotocamera"
                    LumixNetworkBinder.Event.Lost -> {
                        disconnectCamera()
                        statusText = "Wi-Fi GX80 perso"
                    }
                }
            }
        }
    }

    private fun handshake() {
        connectJob?.cancel()
        connectJob = lifecycleScope.launch {
            statusText = "Wi-Fi ok · contatto la fotocamera..."
            if (!cgiClient.ping()) {
                statusText = "La GX80 non risponde su 192.168.54.1"
                return@launch
            }
            val paired = cgiClient.pair(cameraUuid, "GX80 Lab ${android.os.Build.MODEL}", onWaiting = { err ->
                statusText = "Conferma la connessione sullo schermo della GX80 ($err)"
            })
            if (!paired.ok) {
                statusText = "Abbinamento rifiutato: ${paired.error}"
                return@launch
            }
            cgiClient.recMode()
            liveConfirmed = false
            if (!udpReceiver.start(lifecycleScope, ::onLiveFrame)) {
                statusText = "Impossibile ricevere il live: ${udpReceiver.lastError}"
                return@launch
            }
            val stream = cgiClient.startLiveStream(udpReceiver.port)
            connected = true
            val errors = cgiClient.applySettings(labState.camera, force = true)
            cgiClient.startKeepAlive(lifecycleScope, udpReceiver.port) {
                runOnUiThread {
                    disconnectCamera()
                    statusText = "Fotocamera non raggiungibile"
                }
            }
            statusText = when {
                !stream.ok -> "Collegata, ma live rifiutato: ${stream.error}"
                errors.isNotEmpty() -> "Collegata · rifiutato: ${errors.joinToString(" · ")} (ghiera su M?)"
                else -> "Collegata · in attesa del live..."
            }
            // Controllo che il live arrivi davvero; se no, richiede di nuovo lo stream e spiega cosa manca
            repeat(3) { attempt ->
                delay(3000)
                if (!connected) return@launch
                if (System.currentTimeMillis() - udpReceiver.lastFrameAt < 3000) return@launch
                cgiClient.recMode()
                val again = cgiClient.startLiveStream(udpReceiver.port)
                statusText = when {
                    udpReceiver.packets == 0 ->
                        "Nessun dato live dalla GX80 (tentativo ${attempt + 1}/3, stream: ${if (again.ok) "ok" else again.error})"
                    else -> "Live: ${udpReceiver.packets} pacchetti ma 0 immagini leggibili"
                }
            }
        }
    }

    private fun disconnectCamera() {
        if (connected) lifecycleScope.launch { cgiClient.stopLiveStream() }
        connected = false
        cgiClient.disconnect()
        udpReceiver.stop()
    }

    private fun onLiveFrame(frame: Bitmap) {
        if (!liveConfirmed) {
            liveConfirmed = true
            statusText = "Collegata · live attivo"
        }
        liveFrame = frame
        val s = labState
        if (s.slitRunning) {
            sensorEngine.appendSlitScanColumn(
                liveFrame = frame,
                slitRatioX = s.slitPosition,
                sliceWidthPx = s.slitWidth,
                profile = s.film,
                evGain = 0f
            )
        }
        renderNonce++
    }

    private fun brush(nx: Float, ny: Float, start: Boolean) {
        val frame = liveFrame ?: return
        val s = labState
        val x = nx * sensorEngine.width
        val y = ny * sensorEngine.height
        if (start) {
            sensorEngine.paintLightBrushStart(frame, x, y, s.brushRadius, s.film, 0f)
        } else {
            sensorEngine.paintLightBrushMove(frame, x, y, s.brushRadius, s.film, 0f)
        }
        renderNonce++
    }

    private fun shutter() {
        if (!connected) {
            statusText = "Non connesso: collega la GX80 dal menu"
            return
        }
        lifecycleScope.launch {
            val r = cgiClient.captureFrame()
            statusText = if (r.ok) "Scatto eseguito" else "Scatto rifiutato: ${r.error}"
        }
    }

    private fun captureZone() {
        val s = labState
        val rect = LabOptions.zones[s.zoneIndex].second
        lifecycleScope.launch {
            val source = liveFrame
            if (connected) {
                // Scatta anche la foto vera sulla scheda SD; la tavola usa il fotogramma live
                val r = cgiClient.captureFrame()
                if (!r.ok) statusText = "Scatto rifiutato: ${r.error}"
            }
            if (source == null) {
                statusText = "Nessuna immagine disponibile"
                return@launch
            }
            val filtered = FilmEmulationEngine.applyProfile(source.copy(Bitmap.Config.ARGB_8888, false), s.film)
            val px = RectF(
                rect.left * sensorEngine.width, rect.top * sensorEngine.height,
                rect.right * sensorEngine.width, rect.bottom * sensorEngine.height
            )
            sensorEngine.applyMaskedZone(filtered, px, s.blend)
            renderNonce++
            statusText = "Zona fusa nella tavola"
        }
    }

    private fun toggleSlit(active: Boolean) {
        if (active) sensorEngine.resetPlate()
        labState = labState.copy(slitRunning = active)
        renderNonce++
        statusText = when {
            active && !connected -> "Slit-scan attivo (serve il live della GX80)"
            active -> "Slit-scan in corso"
            else -> "Slit-scan in pausa"
        }
    }

    private fun focusPull() {
        if (!connected) {
            statusText = "Non connesso: collega la GX80 dal menu"
            return
        }
        val steps = labState.focusSteps
        lifecycleScope.launch {
            statusText = "Focus pull ($steps passi)..."
            val r = cgiClient.executeLongExposureFocusPull(steps = steps)
            statusText = if (r.ok) "Fuoco mosso completato" else "Scatto rifiutato: ${r.error}"
        }
    }

    private fun toggleAudio(enable: Boolean) {
        if (!enable) {
            triggers.stopAll()
            labState = labState.copy(audioActive = false)
            statusText = "Trigger disattivato"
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
                if (connected) cgiClient.captureFrame()
                runOnUiThread { statusText = "Trigger audio: scatto!" }
            }
        }.onSuccess {
            labState = labState.copy(audioActive = true)
            statusText = "Trigger audio attivo"
        }.onFailure {
            statusText = "Microfono non disponibile"
        }
    }

    private fun save() {
        val s = labState
        runCatching {
            val output = FilmEmulationEngine.applyProfile(sensorEngine.flattened(), s.film)
            saveBitmapToMediaStore(output)
        }.onSuccess {
            val film = LabOptions.films.firstOrNull { it.first == s.film }?.second ?: "STD"
            statusText = "Salvato in Galleria · Pictures/LumixGX80Lab ($film)"
        }.onFailure {
            statusText = "Errore salvataggio: ${it.message}"
        }
    }

    private fun saveBitmapToMediaStore(bitmap: Bitmap) {
        val values = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, "GX80_Lab_${System.currentTimeMillis()}.png")
            put(MediaStore.Images.Media.MIME_TYPE, "image/png")
            put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/LumixGX80Lab")
        }
        val uri = contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
            ?: error("MediaStore non disponibile")
        contentResolver.openOutputStream(uri)?.use { out ->
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
        }
    }

    /** Immagine di prova, così pennello e zone si possono provare senza fotocamera. */
    private fun demoFrame(): Bitmap {
        val w = 640
        val h = 480
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        p.shader = LinearGradient(0f, 0f, 0f, h.toFloat(), 0xFF1E3A8A.toInt(), 0xFFF97316.toInt(), Shader.TileMode.CLAMP)
        c.drawRect(0f, 0f, w.toFloat(), h.toFloat(), p)
        p.shader = RadialGradient(w * 0.68f, h * 0.55f, 90f, 0xFFFFF7D6.toInt(), 0x00FFF7D6, Shader.TileMode.CLAMP)
        c.drawCircle(w * 0.68f, h * 0.55f, 90f, p)
        p.shader = null
        p.color = 0xFF111111.toInt()
        val hills = android.graphics.Path().apply {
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

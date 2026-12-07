package com.gx80lab.camera

import android.graphics.Bitmap
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Panasonic Lumix GX80 / GX85 (e Lumix simili con cam.cgi). */
class Gx80Backend(
    private val uuid: String,
    private val deviceName: String,
    private val log: (String) -> Unit
) : CameraBackend {
    override val displayName = "Panasonic GX80"
    override val supportsFocusPull = true

    private val cgi = LumixCgiClient(log = log)
    private val udp = LumixUdpStreamReceiver(49152)
    private val media = LumixMediaDownloader()
    private var connected = false

    override val lastFrameAt get() = udp.lastFrameAt

    override fun liveDiagnosis(): String = when {
        udp.packets == 0 -> "nessun dato live dalla GX80"
        udp.frames == 0 -> "live: ${udp.packets} pacchetti ma 0 immagini leggibili"
        else -> "live ok (${udp.frames} fotogrammi)"
    }

    override suspend fun connect(
        scope: CoroutineScope,
        onStatus: (String) -> Unit,
        onFrame: (Bitmap) -> Unit,
        onLost: () -> Unit
    ): String? {
        onStatus("Wi-Fi ok · contatto la GX80...")
        if (!cgi.ping()) return "la GX80 non risponde su 192.168.54.1"
        val paired = cgi.pair(uuid, deviceName, onWaiting = { err ->
            onStatus("Conferma la connessione sullo schermo della GX80 ($err)")
        })
        if (!paired.ok) return "abbinamento rifiutato: ${paired.error}"
        cgi.recMode()
        if (!udp.start(scope, onFrame)) return "impossibile ricevere il live: ${udp.lastError}"
        val stream = cgi.startLiveStream(udp.port)
        connected = true
        cgi.startKeepAlive(scope, udp.port, onLost)
        if (!stream.ok) onStatus("Collegata, ma live rifiutato: ${stream.error}")
        // Se il live non arriva, lo richiede di nuovo
        scope.launch {
            repeat(3) {
                delay(3000)
                if (!connected || System.currentTimeMillis() - udp.lastFrameAt < 3000) return@launch
                cgi.recMode()
                cgi.startLiveStream(udp.port)
            }
            if (connected && System.currentTimeMillis() - udp.lastFrameAt > 3000) onStatus("Collegata · ${liveDiagnosis()}")
        }
        return null
    }

    override suspend fun applySettings(s: LiveCameraSettings, force: Boolean) = cgi.applySettings(s, force)

    override suspend fun readSettings() = cgi.readSettings()

    override suspend fun capture() = cgi.captureFrame()

    override suspend fun captureAndFetch(s: LiveCameraSettings, focusPullSteps: Int, onStatus: (String) -> Unit): FetchResult {
        val errors = cgi.applySettings(s)
        if (errors.isNotEmpty()) onStatus("attenzione: ${errors.joinToString(" · ")}")
        onStatus("scatto ${s.shutterLabel}…")
        val shot = if (focusPullSteps > 0) cgi.executeLongExposureFocusPull(steps = focusPullSteps) else cgi.captureFrame()
        if (!shot.ok) return FetchResult(null, "scatto rifiutato: ${shot.error}")
        val wait = (ExposureScale.seconds(s.shutterLabel) * 1000).toLong() + 2000
        delay(wait)
        onStatus("scarico la foto…")
        cgi.paused = true
        return try {
            cgi.playMode()
            delay(1200)
            val r = media.fetchLatestJpeg()
            log("download → ${r.url?.substringAfterLast('/') ?: r.error}")
            FetchResult(r.bytes, r.error, r.url)
        } finally {
            cgi.recMode()
            delay(500)
            cgi.startLiveStream(udp.port)
            cgi.paused = false
        }
    }

    override suspend fun bulbOpen(onStatus: (String) -> Unit): CamReply {
        onStatus("apro l'otturatore (serve ghiera su B)…")
        val r = cgi.bulbOpen()
        if (r.ok) cgi.paused = true
        return r
    }

    override suspend fun bulbCloseAndFetch(onStatus: (String) -> Unit): FetchResult {
        onStatus("chiudo l'otturatore…")
        val close = cgi.bulbClose()
        if (!close.ok) { cgi.paused = false; return FetchResult(null, "chiusura rifiutata: ${close.error}") }
        delay(2000)
        onStatus("scarico la foto…")
        return try {
            cgi.playMode()
            delay(1200)
            val r = media.fetchLatestJpeg()
            log("download posa B → ${r.url?.substringAfterLast('/') ?: r.error}")
            FetchResult(r.bytes, r.error, r.url)
        } finally {
            cgi.recMode()
            delay(500)
            cgi.startLiveStream(udp.port)
            cgi.paused = false
        }
    }

    override fun disconnect() {
        connected = false
        cgi.disconnect()
        udp.stop()
    }
}

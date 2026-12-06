package com.gx80lab.camera

import kotlinx.coroutines.*
import okhttp3.OkHttpClient
import okhttp3.Request
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

/**
 * Impostazioni inviate alla fotocamera.
 * Tempi e diaframmi in formato APEX x256, come li vuole cam.cgi (es. 1/125 = "1792/256", f/4 = "1024/256").
 */
data class LiveCameraSettings(
    val iso: String = "auto",
    val shutterFraction: String = "1792/256",
    val shutterLabel: String = "1/125",
    val apertureFraction: String = "1024/256",
    val apertureLabel: String = "4",
    val kelvin: Int = 5500,
    val exposureThirds: Int = 0
)

/** Risposta di cam.cgi: ok oppure codice d'errore della fotocamera (err_param, err_reject, err_busy...). */
data class CamReply(val ok: Boolean, val raw: String) {
    val error: String
        get() = Regex("<result>(.*?)</result>").find(raw)?.groupValues?.get(1)
            ?: raw.substringBefore(',').take(40).ifBlank { "nessuna risposta" }
}

/**
 * Client per il protocollo Wi-Fi Lumix (cam.cgi su 192.168.54.1).
 * Riferimenti: cleverfox/lumixproto (GX80), peci1/lumix-link-desktop, totoantibes/LumixCameraAscomDriver.
 */
class LumixCgiClient(
    private val cameraIp: String = "192.168.54.1"
) {
    private val http = OkHttpClient.Builder()
        .connectTimeout(3, TimeUnit.SECONDS)
        .readTimeout(6, TimeUnit.SECONDS)
        .build()

    private var keepAliveJob: Job? = null
    private var lastApplied: LiveCameraSettings? = null

    suspend fun get(query: String): CamReply = withContext(Dispatchers.IO) {
        runCatching {
            val req = Request.Builder().url("http://$cameraIp/cam.cgi?$query").build()
            http.newCall(req).execute().use { resp ->
                val body = resp.body?.string().orEmpty().trim()
                CamReply(resp.isSuccessful && (body.startsWith("ok") || body.contains("<result>ok</result>")), body)
            }
        }.getOrElse { CamReply(false, "rete: ${it.javaClass.simpleName}") }
    }

    /** True se la fotocamera risponde su HTTP. */
    suspend fun ping(): Boolean = withContext(Dispatchers.IO) {
        runCatching {
            val req = Request.Builder().url("http://$cameraIp/cam.cgi?mode=getstate").build()
            http.newCall(req).execute().use { true }
        }.getOrDefault(false)
    }

    /**
     * Abbinamento: la GX80 mostra una richiesta sullo schermo da confermare.
     * Ripete la richiesta finché la fotocamera accetta o scade il tempo.
     */
    suspend fun pair(uuid: String, deviceName: String, onWaiting: (String) -> Unit, timeoutMs: Long = 45_000): CamReply {
        val name = URLEncoder.encode(deviceName, "UTF-8").replace("+", "%20")
        val start = System.currentTimeMillis()
        var reply: CamReply
        do {
            reply = get("mode=accctrl&type=req_acc&value=$uuid&value2=$name")
            if (reply.ok) {
                get("mode=setsetting&type=device_name&value=$name")
                return reply
            }
            if (reply.raw.startsWith("rete")) return reply
            onWaiting(reply.error)
            delay(2000)
        } while (System.currentTimeMillis() - start < timeoutMs)
        return reply
    }

    suspend fun recMode() = get("mode=camcmd&value=recmode")

    suspend fun startLiveStream(udpPort: Int) = get("mode=startstream&value=$udpPort")

    suspend fun stopLiveStream() = get("mode=stopstream")

    /** La GX80 smette di trasmettere dopo ~10 s senza richieste: getstate periodico + startstream di rinforzo. */
    fun startKeepAlive(scope: CoroutineScope, udpPort: Int, onLost: () -> Unit) {
        keepAliveJob?.cancel()
        keepAliveJob = scope.launch {
            var tick = 0
            var failures = 0
            while (isActive) {
                delay(3000L)
                val r = get("mode=getstate")
                failures = if (r.raw.startsWith("rete")) failures + 1 else 0
                if (failures >= 3) { onLost(); break }
                if (++tick % 3 == 0) startLiveStream(udpPort)
            }
        }
    }

    /** Invia solo i valori cambiati; restituisce gli errori (vuoto = tutto ok). */
    suspend fun applySettings(next: LiveCameraSettings, force: Boolean = false): List<String> {
        val prev = if (force) null else lastApplied
        val errors = mutableListOf<String>()
        suspend fun send(label: String, q: String) {
            val r = get(q)
            if (!r.ok) errors += "$label ${r.error}"
        }
        if (prev?.iso != next.iso) send("ISO", "mode=setsetting&type=iso&value=${next.iso}")
        if (prev?.shutterFraction != next.shutterFraction) send("Tempo", "mode=setsetting&type=shtrspeed&value=${next.shutterFraction}")
        if (prev?.apertureFraction != next.apertureFraction) send("Apertura", "mode=setsetting&type=focal&value=${next.apertureFraction}")
        if (prev?.kelvin != next.kelvin) send("Bianco", "mode=setsetting&type=whitebalance&value=color_temp&value2=${next.kelvin}")
        if (prev?.exposureThirds != next.exposureThirds) send("EV", "mode=setsetting&type=exposure&value=${thirds(next.exposureThirds)}")
        lastApplied = next
        return errors
    }

    private fun thirds(n: Int): String = if (n % 3 == 0) "${n / 3}" else "$n/3"

    suspend fun captureFrame() = get("mode=camcmd&value=capture")

    suspend fun stepFocus(direction: String = "tele-normal") =
        get("mode=camctrl&type=focus&value=$direction")

    /** Scatta e fa scorrere il fuoco durante la posa (serve un tempo lungo, es. 1" o più). */
    suspend fun executeLongExposureFocusPull(
        steps: Int = 8,
        intervalMs: Long = 120L,
        direction: String = "tele-normal"
    ): CamReply {
        val r = captureFrame()
        repeat(steps) {
            delay(intervalMs)
            stepFocus(direction)
        }
        return r
    }

    fun disconnect() {
        keepAliveJob?.cancel()
        keepAliveJob = null
        lastApplied = null
    }
}

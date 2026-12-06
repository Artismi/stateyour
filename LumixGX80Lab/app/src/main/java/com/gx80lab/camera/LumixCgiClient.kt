package com.gx80lab.camera

import kotlinx.coroutines.*
import okhttp3.OkHttpClient
import okhttp3.Request
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

/**
 * Client per il protocollo Wi-Fi Lumix (cam.cgi su 192.168.54.1).
 * Riferimenti: cleverfox/lumixproto (GX80), peci1/lumix-link-desktop, totoantibes/LumixCameraAscomDriver.
 */
class LumixCgiClient(
    private val cameraIp: String = "192.168.54.1",
    private val log: (String) -> Unit = {}
) {
    private val http = OkHttpClient.Builder()
        .connectTimeout(3, TimeUnit.SECONDS)
        .readTimeout(6, TimeUnit.SECONDS)
        .build()

    private var keepAliveJob: Job? = null
    private var lastApplied: LiveCameraSettings? = null

    /** Durante il download in playmode il keep-alive non deve richiedere lo stream. */
    @Volatile var paused = false

    suspend fun get(query: String, quiet: Boolean = false): CamReply = withContext(Dispatchers.IO) {
        val r = runCatching {
            val req = Request.Builder().url("http://$cameraIp/cam.cgi?$query").build()
            http.newCall(req).execute().use { resp ->
                val body = resp.body?.string().orEmpty().trim()
                CamReply(resp.isSuccessful && (body.startsWith("ok") || body.contains("<result>ok</result>")), body)
            }
        }.getOrElse { CamReply(false, "rete: ${it.javaClass.simpleName}") }
        if (!quiet) log("${query.removePrefix("mode=")} → ${if (r.ok) "ok" else r.error}")
        r
    }

    suspend fun ping(): Boolean = withContext(Dispatchers.IO) {
        runCatching {
            val req = Request.Builder().url("http://$cameraIp/cam.cgi?mode=getstate").build()
            http.newCall(req).execute().use { true }
        }.getOrDefault(false)
    }

    /** Abbinamento: la GX80 chiede conferma sul proprio schermo. Ripete finché accetta o scade. */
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
    suspend fun playMode() = get("mode=camcmd&value=playmode")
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
                if (paused) continue
                val r = get("mode=getstate", quiet = true)
                failures = if (r.raw.startsWith("rete")) failures + 1 else 0
                if (failures >= 3) { onLost(); break }
                if (++tick % 3 == 0) get("mode=startstream&value=$udpPort", quiet = true)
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
        if (prev?.shutterLabel != next.shutterLabel) {
            SHUTTER[next.shutterLabel]?.let { send("Tempo", "mode=setsetting&type=shtrspeed&value=$it") }
        }
        if (prev?.apertureLabel != next.apertureLabel) {
            APERTURE[next.apertureLabel]?.let { send("Apertura", "mode=setsetting&type=focal&value=$it") }
        }
        if (prev?.kelvin != next.kelvin) send("Bianco", "mode=setsetting&type=whitebalance&value=color_temp&value2=${next.kelvin}")
        if (prev?.exposureThirds != next.exposureThirds) send("EV", "mode=setsetting&type=exposure&value=${thirds(next.exposureThirds)}")
        lastApplied = next
        return errors
    }

    /** Legge i valori effettivi (getsetting). */
    suspend fun readSettings(): CameraReadback {
        fun value(r: CamReply) = Regex("<settingvalue[^>]*?=\"([^\"]*)\"").find(r.raw)?.groupValues?.get(1)
            ?: r.raw.replace(Regex("<[^>]+>"), " ").trim().take(24).ifBlank { null }
        val iso = value(get("mode=getsetting&type=iso", quiet = true))
        val sh = value(get("mode=getsetting&type=shtrspeed", quiet = true))?.let { code -> SHUTTER.entries.firstOrNull { it.value == code }?.key ?: code }
        val f = value(get("mode=getsetting&type=focal", quiet = true))?.let { code -> APERTURE.entries.firstOrNull { it.value == code }?.key ?: code }
        return CameraReadback(iso, sh, f)
    }

    private fun thirds(n: Int): String = if (n % 3 == 0) "${n / 3}" else "$n/3"

    /** Richiesta libera: ritorna il corpo grezzo della risposta (per il laboratorio comandi). */
    suspend fun raw(query: String): String = withContext(Dispatchers.IO) {
        val q = query.trim().removePrefix("?").removePrefix("cam.cgi?")
        runCatching {
            val req = Request.Builder().url("http://$cameraIp/cam.cgi?$q").build()
            http.newCall(req).execute().use { resp ->
                "[HTTP ${resp.code}] " + (resp.body?.string().orEmpty().trim().ifBlank { "(corpo vuoto)" })
            }
        }.getOrElse { "rete: ${it.javaClass.simpleName}: ${it.message}" }
    }

    /** Interroga la fotocamera e restituisce tutto quello che dichiara di saper fare. */
    suspend fun discover(): String {
        val sections = listOf(
            "Stato" to "mode=getstate",
            "Capacità" to "mode=getinfo&type=capability",
            "Obiettivo" to "mode=getinfo&type=lens",
            "Menu correnti" to "mode=getinfo&type=curmenu",
            "Tutti i menu" to "mode=getinfo&type=allmenu"
        )
        val out = StringBuilder()
        for ((label, q) in sections) {
            out.append("══ $label ══\n").append("cam.cgi?$q\n")
            out.append(raw(q).take(6000)).append("\n\n")
        }
        return out.toString().trim()
    }

    /** Prova (sola lettura) un elenco di impostazioni e dice a quali la fotocamera risponde. */
    suspend fun probeSettings(): String {
        val keys = listOf(
            "iso", "shtrspeed", "focal", "whitebalance", "exposure", "focusmode",
            "mf_asst", "mf_asst_mag", "quality", "photostyle", "ssweep", "burst",
            "interval", "bracket", "longexp_nr", "silentmode", "ex_tele_conv",
            "videoquality", "afmode", "liveviewsize", "flash", "hdr", "device_name"
        )
        val out = StringBuilder("Impostazioni a cui la fotocamera risponde (getsetting):\n\n")
        for (k in keys) {
            val body = raw("mode=getsetting&type=$k")
            val ok = body.contains("<result>ok</result>") || body.contains("settingvalue") || body.contains("curvalue")
            val value = Regex("<(?:settingvalue|curvalue)[^>]*?=\"([^\"]*)\"").find(body)?.groupValues?.get(1)
                ?: Regex(">([^<]+)</").find(body)?.groupValues?.get(1)
            out.append(if (ok) "  ✓ " else "  · ").append(k.padEnd(14))
                .append(if (ok) (value?.let { "= $it" } ?: "(ok)") else "non supportato").append("\n")
        }
        return out.toString().trim()
    }

    suspend fun captureFrame() = get("mode=camcmd&value=capture")

    suspend fun stepFocus(direction: String = "tele-normal") =
        get("mode=camctrl&type=focus&value=$direction")

    suspend fun executeLongExposureFocusPull(steps: Int = 8, intervalMs: Long = 120L, direction: String = "tele-normal"): CamReply {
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

    companion object {
        /** APEX x256 (LumixCameraAscomDriver). */
        val SHUTTER = mapOf(
            "1/4000" to "3072/256", "1/2000" to "2816/256", "1/1000" to "2560/256", "1/500" to "2304/256",
            "1/250" to "2048/256", "1/125" to "1792/256", "1/60" to "1536/256", "1/30" to "1280/256",
            "1/15" to "1024/256", "1/8" to "768/256", "1/4" to "512/256", "1/2" to "256/256",
            "1\"" to "0/256", "2\"" to "-256/256", "4\"" to "-512/256", "8\"" to "-768/256",
            "15\"" to "-1024/256", "30\"" to "-1280/256", "60\"" to "-1536/256"
        )

        /** lumix-link-desktop. */
        val APERTURE = mapOf(
            "1.7" to "392/256", "1.8" to "427/256", "2" to "512/256", "2.2" to "598/256", "2.5" to "683/256",
            "2.8" to "768/256", "3.2" to "854/256", "3.5" to "938/256", "4" to "1024/256", "4.5" to "1110/256",
            "5" to "1195/256", "5.6" to "1280/256", "6.3" to "1366/256", "7.1" to "1451/256", "8" to "1536/256",
            "9" to "1622/256", "10" to "1707/256", "11" to "1792/256", "13" to "1878/256", "14" to "1963/256",
            "16" to "2048/256", "22" to "2304/256"
        )
    }
}

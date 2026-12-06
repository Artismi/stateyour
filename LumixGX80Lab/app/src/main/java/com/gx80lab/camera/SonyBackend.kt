package com.gx80lab.camera

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import kotlinx.coroutines.*
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.InputStream
import java.util.concurrent.TimeUnit

/**
 * Sony a6000 (ILCE-6000) e Sony con "Smart Remote Embedded/Control": Camera Remote API (JSON-RPC).
 * Indirizzo della fotocamera in Wi-Fi diretto: 192.168.122.1, servizio /sony/camera.
 */
class SonyBackend(
    private val log: (String) -> Unit,
    private val hosts: List<String> = listOf("192.168.122.1:8080", "192.168.122.1:10000")
) : CameraBackend {
    override val displayName = "Sony a6000"
    override val supportsFocusPull = false

    private val http = OkHttpClient.Builder()
        .connectTimeout(3, TimeUnit.SECONDS)
        .readTimeout(10, TimeUnit.SECONDS)
        .build()
    private var endpoint: String? = null
    private var liveJob: Job? = null
    private var lastApplied: LiveCameraSettings? = null
    private var callId = 1

    @Volatile override var lastFrameAt = 0L
        private set
    @Volatile private var frames = 0
    @Volatile private var liveError = ""

    override fun liveDiagnosis() = when {
        frames > 0 -> "live ok ($frames fotogrammi)"
        liveError.isNotBlank() -> "live: $liveError"
        else -> "nessun dato live dalla Sony"
    }

    /** Chiamata JSON-RPC. Ritorna (result, errore). */
    suspend fun call(method: String, params: JSONArray = JSONArray(), timeoutSec: Long = 10, quiet: Boolean = false, url: String? = null): Pair<JSONArray?, String?> =
        withContext(Dispatchers.IO) {
            val target = url ?: endpoint ?: return@withContext null to "non collegata"
            val body = JSONObject()
                .put("method", method).put("params", params)
                .put("id", callId++).put("version", "1.0")
                .toString()
            val res = runCatching {
                val client = if (timeoutSec == 10L) http else http.newBuilder().readTimeout(timeoutSec, TimeUnit.SECONDS).build()
                val req = Request.Builder().url(target).post(body.toRequestBody("application/json".toMediaType())).build()
                client.newCall(req).execute().use { resp ->
                    val json = JSONObject(resp.body?.string().orEmpty())
                    when {
                        json.has("result") -> json.getJSONArray("result") to null
                        json.has("error") -> {
                            val e = json.getJSONArray("error")
                            null to "${e.optInt(0)} ${describe(e.optInt(0), e.optString(1))}"
                        }
                        else -> null to "risposta vuota"
                    }
                }
            }.getOrElse { null to "rete: ${it.javaClass.simpleName}" }
            if (!quiet) log("$method ${params.toString().take(30)} → ${res.second ?: "ok"}")
            res
        }

    private fun describe(code: Int, msg: String) = when (code) {
        1 -> "non disponibile ora (ghiera su M?)"
        3 -> "valore non valido"
        12 -> "non supportato"
        40403 -> "posa lunga in corso"
        else -> msg
    }

    override suspend fun connect(
        scope: CoroutineScope,
        onStatus: (String) -> Unit,
        onFrame: (Bitmap) -> Unit,
        onLost: () -> Unit
    ): String? {
        onStatus("Wi-Fi ok · contatto la Sony...")
        endpoint = hosts.map { "http://$it/sony/camera" }.firstOrNull { url ->
            call("getVersions", url = url, timeoutSec = 4).second == null
        } ?: return "la Sony non risponde: avvia Smart Remote sulla fotocamera"
        call("startRecMode")
        delay(1500)
        call("setPostviewImageSize", JSONArray().put("Original"))
        val (lv, err) = call("startLiveview")
        val liveUrl = lv?.optString(0)
        if (liveUrl.isNullOrBlank()) return "live rifiutato: $err"
        startLiveReader(scope, liveUrl, onFrame, onLost)
        return null
    }

    private fun startLiveReader(scope: CoroutineScope, url: String, onFrame: (Bitmap) -> Unit, onLost: () -> Unit) {
        liveJob?.cancel()
        frames = 0
        liveJob = scope.launch(Dispatchers.IO) {
            val client = http.newBuilder().readTimeout(0, TimeUnit.SECONDS).build()
            try {
                client.newCall(Request.Builder().url(url).build()).execute().use { resp ->
                    val input = resp.body?.byteStream() ?: error("stream vuoto")
                    val parser = SonyLiveviewParser(input)
                    while (isActive) {
                        val jpeg = parser.nextJpeg() ?: break
                        val bmp = BitmapFactory.decodeByteArray(jpeg, 0, jpeg.size) ?: continue
                        lastFrameAt = System.currentTimeMillis()
                        frames++
                        withContext(Dispatchers.Main) { onFrame(bmp) }
                    }
                }
            } catch (e: Exception) {
                if (isActive) liveError = e.javaClass.simpleName
            }
            if (isActive) withContext(Dispatchers.Main) { onLost() }
        }
    }

    override suspend fun applySettings(s: LiveCameraSettings, force: Boolean): List<String> {
        val prev = if (force) null else lastApplied
        val errors = mutableListOf<String>()
        suspend fun send(label: String, method: String, vararg p: Any) {
            val arr = JSONArray().apply { p.forEach { put(it) } }
            call(method, arr).second?.let { errors += "$label $it" }
        }
        if (prev?.iso != s.iso) send("ISO", "setIsoSpeedRate", if (s.iso == "auto") "AUTO" else s.iso)
        if (prev?.shutterLabel != s.shutterLabel) send("Tempo", "setShutterSpeed", s.shutterLabel)
        if (prev?.apertureLabel != s.apertureLabel) send("Apertura", "setFNumber", sonyF(s.apertureLabel))
        if (prev?.kelvin != s.kelvin) send("Bianco", "setWhiteBalance", "Color Temperature", true, s.kelvin)
        if (prev?.exposureThirds != s.exposureThirds) send("EV", "setExposureCompensation", s.exposureThirds)
        lastApplied = s
        return errors
    }

    /** Sony vuole "4.0", "5.6", "11". */
    private fun sonyF(label: String): String {
        val v = label.toDoubleOrNull() ?: return label
        return if (v < 10) String.format(java.util.Locale.US, "%.1f", v) else v.toInt().toString()
    }

    override suspend fun readSettings(): CameraReadback {
        val iso = call("getIsoSpeedRate", quiet = true).first?.optString(0)
        val sh = call("getShutterSpeed", quiet = true).first?.optString(0)
        val f = call("getFNumber", quiet = true).first?.optString(0)
        return CameraReadback(iso?.let { if (it.equals("AUTO", true)) "auto" else it }, sh, f)
    }

    private suspend fun takePicture(s: LiveCameraSettings?): Pair<String?, String?> {
        val timeout = ((s?.let { ExposureScale.seconds(it.shutterLabel) } ?: 0.0) + 30).toLong()
        var (r, err) = call("actTakePicture", timeoutSec = timeout)
        if (err?.startsWith("40403") == true) {
            val again = call("awaitTakePicture", timeoutSec = timeout)
            r = again.first; err = again.second
        }
        val url = r?.optJSONArray(0)?.optString(0)
        return url to err
    }

    override suspend fun capture(): CamReply {
        val (url, err) = takePicture(null)
        return CamReply(err == null, url ?: err ?: "")
    }

    override suspend fun captureAndFetch(s: LiveCameraSettings, focusPullSteps: Int, onStatus: (String) -> Unit): FetchResult {
        val errors = applySettings(s)
        if (errors.isNotEmpty()) onStatus("attenzione: ${errors.joinToString(" · ")}")
        onStatus("scatto ${s.shutterLabel}…")
        val (url, err) = takePicture(s)
        if (url.isNullOrBlank()) return FetchResult(null, "scatto rifiutato: $err")
        onStatus("scarico la foto…")
        return withContext(Dispatchers.IO) {
            runCatching {
                val client = http.newBuilder().readTimeout(60, TimeUnit.SECONDS).build()
                client.newCall(Request.Builder().url(url).build()).execute().use { resp ->
                    if (!resp.isSuccessful) error("HTTP ${resp.code}")
                    FetchResult(resp.body?.bytes(), null, url)
                }
            }.getOrElse { FetchResult(null, "download: ${it.message}") }
        }
    }

    override suspend fun discover(): String {
        val out = StringBuilder()
        val (api, apiErr) = call("getAvailableApiList")
        out.append("══ Comandi disponibili ora ══\n")
        out.append(apiErr ?: (api?.optJSONArray(0)?.let { a -> (0 until a.length()).joinToString(", ") { a.optString(it) } } ?: "—"))
        out.append("\n\n══ Versioni ══\n")
        out.append(call("getVersions").let { it.second ?: it.first?.toString() ?: "—" }).append("\n\n")
        for (m in listOf("getApplicationInfo", "getAvailableIsoSpeedRate", "getAvailableShutterSpeed", "getAvailableFNumber", "getAvailableExposureMode", "getAvailableWhiteBalance", "getSupportedShootMode")) {
            val (r, e) = call(m, quiet = true)
            out.append("── $m ──\n").append(e ?: r?.toString()?.take(1500) ?: "—").append("\n\n")
        }
        return out.toString().trim()
    }

    override suspend fun probe(): String {
        val (api, err) = call("getAvailableApiList")
        if (err != null) return "getAvailableApiList: $err"
        val list = api?.optJSONArray(0) ?: return "nessuna lista"
        val names = (0 until list.length()).map { list.optString(it) }
        val interesting = listOf("startBulbShooting", "stopBulbShooting", "setShutterSpeed", "setFNumber", "setIsoSpeedRate", "actTakePicture", "startContShooting", "setExposureCompensation", "setFlashMode", "setFocusMode", "setLiveviewSize", "startIntervalStillRec")
        val out = StringBuilder("Comandi che la Sony accetta adesso:\n\n")
        for (n in interesting) out.append(if (n in names) "  ✓ " else "  · ").append(n).append(if (n in names) "" else "  (non ora)").append("\n")
        out.append("\nLista completa (").append(names.size).append("):\n").append(names.joinToString(", "))
        return out.toString()
    }

    override suspend fun rawRequest(query: String): String {
        val method = query.substringBefore("(").substringAfter("=").trim().ifBlank { query.trim() }
        val argsText = query.substringAfter("(", "").substringBeforeLast(")", "").trim()
        val params = JSONArray()
        if (argsText.isNotBlank()) argsText.split(",").forEach { tok ->
            val t = tok.trim().trim('"')
            params.put(t.toIntOrNull() ?: t.toDoubleOrNull() ?: t)
        }
        val (r, e) = call(method, params)
        return e?.let { "errore: $it" } ?: (r?.toString() ?: "(vuoto)")
    }

    override fun disconnect() {
        liveJob?.cancel()
        liveJob = null
        lastApplied = null
        if (endpoint != null) {
            val ep = endpoint
            CoroutineScope(Dispatchers.IO).launch { call("stopLiveview", quiet = true, url = ep) }
        }
        endpoint = null
    }
}

/**
 * Flusso live Sony: intestazione comune 8 byte (0xFF, tipo, seq, timestamp),
 * intestazione payload 128 byte (0x24 0x35 0x68 0x79, dimensione JPEG 3 byte, padding 1 byte), JPEG, padding.
 */
class SonyLiveviewParser(private val input: InputStream) {
    private fun readFully(n: Int): ByteArray? {
        val buf = ByteArray(n)
        var off = 0
        while (off < n) {
            val r = input.read(buf, off, n - off)
            if (r < 0) return null
            off += r
        }
        return buf
    }

    fun nextJpeg(): ByteArray? {
        while (true) {
            // riallineamento sul byte di inizio 0xFF
            var b: Int
            do { b = input.read(); if (b < 0) return null } while (b != 0xFF)
            val rest = readFully(7) ?: return null
            val type = rest[0].toInt() and 0xFF
            val ph = readFully(128) ?: return null
            if ((ph[0].toInt() and 0xFF) != 0x24 || (ph[1].toInt() and 0xFF) != 0x35 ||
                (ph[2].toInt() and 0xFF) != 0x68 || (ph[3].toInt() and 0xFF) != 0x79) continue
            val size = ((ph[4].toInt() and 0xFF) shl 16) or ((ph[5].toInt() and 0xFF) shl 8) or (ph[6].toInt() and 0xFF)
            val padding = ph[7].toInt() and 0xFF
            val data = readFully(size) ?: return null
            if (padding > 0) readFully(padding) ?: return null
            if (type == 0x01) return data
        }
    }
}

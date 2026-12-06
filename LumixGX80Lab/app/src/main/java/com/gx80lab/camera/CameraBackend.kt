package com.gx80lab.camera

import android.graphics.Bitmap
import kotlinx.coroutines.CoroutineScope

/** Regolazioni in forma leggibile; ogni fotocamera le traduce nei propri codici. */
data class LiveCameraSettings(
    val iso: String = "auto",
    val shutterLabel: String = "1/125",
    val apertureLabel: String = "4",
    val kelvin: Int = 5500,
    val exposureThirds: Int = 0
)

/** Risposta della fotocamera: ok oppure codice d'errore. */
data class CamReply(val ok: Boolean, val raw: String) {
    val error: String
        get() = Regex("<result>(.*?)</result>").find(raw)?.groupValues?.get(1)
            ?: raw.substringBefore(',').take(60).ifBlank { "nessuna risposta" }
}

/** Valori letti dalla fotocamera (null = non letto). */
data class CameraReadback(val iso: String? = null, val shutter: String? = null, val aperture: String? = null) {
    fun matches(key: String, wanted: String): Boolean? {
        val got = when (key) { "iso" -> iso; "shutter" -> shutter; "aperture" -> aperture; else -> null } ?: return null
        if (got.equals(wanted, true)) return true
        val a = got.toDoubleOrNull(); val b = wanted.toDoubleOrNull()
        return a != null && b != null && kotlin.math.abs(a - b) < 0.05
    }
}

class FetchResult(val bytes: ByteArray?, val error: String?, val source: String? = null)

/** Valori comuni a tutte le fotocamere (etichette). */
object ExposureScale {
    val shutter = listOf(
        "1/4000", "1/2000", "1/1000", "1/500", "1/250", "1/125", "1/60", "1/30",
        "1/15", "1/8", "1/4", "1/2", "1\"", "2\"", "4\"", "8\"", "15\"", "30\"", "60\""
    )
    val aperture = listOf(
        "1.7", "1.8", "2", "2.2", "2.5", "2.8", "3.2", "3.5", "4", "4.5", "5", "5.6",
        "6.3", "7.1", "8", "9", "10", "11", "13", "14", "16", "22"
    )
    val iso = listOf("auto", "100", "200", "400", "800", "1600", "3200", "6400", "12800", "25600")
    val kelvin = (2500..9900 step 500).toList()

    /** Durata in secondi di un'etichetta di tempo ("1/125", "2\""). */
    fun seconds(label: String): Double = when {
        label.startsWith("1/") -> 1.0 / label.removePrefix("1/").toDouble()
        else -> label.trimEnd('"').toDoubleOrNull() ?: 0.0
    }
}

/** Una fotocamera collegabile via Wi-Fi. */
interface CameraBackend {
    val displayName: String
    val supportsFocusPull: Boolean

    /** Ultimo fotogramma live ricevuto (ms) e diagnosi testuale del live. */
    val lastFrameAt: Long
    fun liveDiagnosis(): String

    /** Collega (Wi-Fi già legato). Ritorna null se tutto ok, altrimenti il motivo. */
    suspend fun connect(
        scope: CoroutineScope,
        onStatus: (String) -> Unit,
        onFrame: (Bitmap) -> Unit,
        onLost: () -> Unit
    ): String?

    /** Invia le regolazioni; ritorna gli errori (vuoto = accettate). */
    suspend fun applySettings(s: LiveCameraSettings, force: Boolean = false): List<String>

    /** Legge dalla fotocamera i valori effettivi. */
    suspend fun readSettings(): CameraReadback

    /** Scatto semplice (la foto resta sulla scheda). */
    suspend fun capture(): CamReply

    /** Scatta e scarica il JPEG a piena qualità. */
    suspend fun captureAndFetch(s: LiveCameraSettings, focusPullSteps: Int, onStatus: (String) -> Unit): FetchResult

    /** Laboratorio comandi: interroga la fotocamera e restituisce tutto ciò che dichiara. */
    suspend fun discover(): String

    /** Laboratorio comandi: prova (sola lettura) quali impostazioni la fotocamera accetta. */
    suspend fun probe(): String

    /** Laboratorio comandi: invia una richiesta libera e restituisce la risposta grezza. */
    suspend fun rawRequest(query: String): String

    fun disconnect()
}

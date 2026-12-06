package com.gx80lab.camera

import kotlinx.coroutines.*
import okhttp3.OkHttpClient
import okhttp3.Request
import java.util.UUID
import java.util.concurrent.TimeUnit

data class LiveCameraSettings(
    val iso: String = "400",
    val shutterFraction: String = "1024/256",
    val shutterLabel: String = "1/125s",
    val apertureFraction: String = "640/256",
    val apertureLabel: String = "4.0",
    val kelvin: Int = 5200,
    val colorMode: String = "standard"
)

class LumixCgiClient(
    private val cameraIp: String = "192.168.54.1"
) {
    private val http = OkHttpClient.Builder()
        .connectTimeout(3, TimeUnit.SECONDS)
        .readTimeout(5, TimeUnit.SECONDS)
        .build()

    private val clientUuid = UUID.randomUUID().toString()
    private var keepAliveJob: Job? = null

    private suspend fun get(query: String): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            val req = Request.Builder()
                .url("http://$cameraIp/cam.cgi?$query")
                .build()
            http.newCall(req).execute().use { resp ->
                resp.body?.string().orEmpty()
            }
        }
    }

    suspend fun connectAndArm(scope: CoroutineScope): Result<Unit> {
        get("mode=accctrl&type=req_acc&value=$clientUuid&value2=GX80Lab")
        val rec = get("mode=camcmd&value=recmode")
        startKeepAlive(scope)
        return rec.map { }
    }

    private fun startKeepAlive(scope: CoroutineScope) {
        keepAliveJob?.cancel()
        keepAliveJob = scope.launch {
            while (isActive) {
                get("mode=getstate")
                delay(2500L)
            }
        }
    }

    suspend fun startLiveStream(udpPort: Int = 49152) =
        get("mode=startstream&value=$udpPort")

    suspend fun lockExposureModeManual() =
        get("mode=setsetting&type=ae_lock&value=on")

    suspend fun setIso(iso: String) =
        get("mode=setsetting&type=iso&value=$iso")

    suspend fun setShutterSpeed(shutterFraction: String) =
        get("mode=setsetting&type=shtrspeed&value=$shutterFraction")

    suspend fun setAperture(apertureFraction: String) =
        get("mode=setsetting&type=focal&value=$apertureFraction")

    suspend fun setWhiteBalanceKelvin(kelvin: Int) =
        get("mode=setsetting&type=whitebalance&value=color_temp&value2=$kelvin")

    suspend fun setColorMode(style: String) =
        get("mode=setsetting&type=colormode&value=$style")

    suspend fun applyLiveCameraSettings(settings: LiveCameraSettings) {
        setIso(settings.iso)
        setShutterSpeed(settings.shutterFraction)
        setAperture(settings.apertureFraction)
        setWhiteBalanceKelvin(settings.kelvin)
        setColorMode(settings.colorMode)
    }

    suspend fun setExposureParams(iso: String, shutterFraction: String, kelvin: Int? = null) {
        setIso(iso)
        setShutterSpeed(shutterFraction)
        kelvin?.let { setWhiteBalanceKelvin(it) }
    }

    suspend fun captureFrame() = get("mode=camcmd&value=capture")

    suspend fun stepFocus(direction: String = "tele-normal") =
        get("mode=camcmd&value=$direction")

    suspend fun executeLongExposureFocusPull(
        steps: Int = 8,
        intervalMs: Long = 220L,
        direction: String = "tele-normal"
    ) {
        captureFrame()
        repeat(steps) {
            delay(intervalMs)
            stepFocus(direction)
        }
    }

    fun disconnect() {
        keepAliveJob?.cancel()
    }
}
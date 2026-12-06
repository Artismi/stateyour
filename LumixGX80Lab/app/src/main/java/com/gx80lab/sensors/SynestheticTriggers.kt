package com.gx80lab.sensors

import android.annotation.SuppressLint
import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import kotlinx.coroutines.*
import kotlin.math.abs
import kotlin.math.sqrt

class SynestheticTriggers(context: Context) {
    private val sensorManager = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
    private var accelListener: SensorEventListener? = null
    private var audioJob: Job? = null

    @SuppressLint("MissingPermission")
    fun startAudioPeakTrigger(
        scope: CoroutineScope,
        amplitudeThreshold: Int = 18000,
        cooldownMs: Long = 1200L,
        onTrigger: suspend () -> Unit
    ) {
        val sampleRate = 44100
        val minBuf = AudioRecord.getMinBufferSize(
            sampleRate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT
        )
        val recorder = AudioRecord(
            MediaRecorder.AudioSource.MIC,
            sampleRate,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
            minBuf
        )

        audioJob = scope.launch(Dispatchers.IO) {
            val buf = ShortArray(minBuf)
            var lastShot = 0L
            recorder.startRecording()
            try {
                while (isActive) {
                    val read = recorder.read(buf, 0, buf.size)
                    val peak = (0 until read).maxOfOrNull { abs(buf[it].toInt()) } ?: 0
                    val now = System.currentTimeMillis()
                    if (peak > amplitudeThreshold && now - lastShot > cooldownMs) {
                        lastShot = now
                        onTrigger()
                    }
                }
            } finally {
                recorder.stop()
                recorder.release()
            }
        }
    }

    fun startMotionTrigger(thresholdG: Float = 14.5f, onTrigger: () -> Unit) {
        val accel = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) ?: return
        var lastShot = 0L
        accelListener = object : SensorEventListener {
            override fun onSensorChanged(event: SensorEvent) {
                val mag = sqrt(
                    event.values[0] * event.values[0] +
                    event.values[1] * event.values[1] +
                    event.values[2] * event.values[2]
                )
                val now = System.currentTimeMillis()
                if (mag > thresholdG && now - lastShot > 1200L) {
                    lastShot = now
                    onTrigger()
                }
            }
            override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
        }
        sensorManager.registerListener(accelListener, accel, SensorManager.SENSOR_DELAY_GAME)
    }

    fun fibonacciIntervalsMs(count: Int = 12, unitMs: Long = 500L): List<Long> {
        var a = 1L; var b = 1L
        return List(count) {
            val current = a * unitMs
            val next = a + b; a = b; b = next
            current
        }
    }

    fun stopAll() {
        audioJob?.cancel()
        accelListener?.let { sensorManager.unregisterListener(it) }
        accelListener = null
    }
}
package com.gx80lab.camera

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import kotlinx.coroutines.*
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetSocketAddress

/** Riceve il live view: ogni pacchetto UDP = piccola intestazione + un JPEG intero. */
class LumixUdpStreamReceiver(val port: Int = 49152) {
    private var socket: DatagramSocket? = null
    private var streamJob: Job? = null

    @Volatile var lastFrameAt: Long = 0L
        private set
    @Volatile var packets: Int = 0
        private set
    @Volatile var frames: Int = 0
        private set

    /** Apre la porta subito (prima di chiedere lo stream), poi riceve in background. */
    fun start(scope: CoroutineScope, onFrame: (Bitmap) -> Unit): Boolean {
        stop()
        val s = runCatching {
            DatagramSocket(null).apply {
                reuseAddress = true
                receiveBufferSize = 1 shl 20
                soTimeout = 2000
                bind(InetSocketAddress(port))
            }
        }.getOrNull() ?: return false
        socket = s
        packets = 0
        frames = 0
        streamJob = scope.launch(Dispatchers.IO) {
            val buffer = ByteArray(65535)
            val packet = DatagramPacket(buffer, buffer.size)
            while (isActive && !s.isClosed) {
                try {
                    packet.length = buffer.size
                    s.receive(packet)
                    val len = packet.length
                    packets++
                    val soi = findJpegStart(buffer, len)
                    if (soi >= 0) {
                        val bmp = BitmapFactory.decodeByteArray(buffer, soi, len - soi)
                        if (bmp != null) {
                            lastFrameAt = System.currentTimeMillis()
                            frames++
                            withContext(Dispatchers.Main) { onFrame(bmp) }
                        }
                    }
                } catch (_: java.net.SocketTimeoutException) {
                    // nessun fotogramma: si riprova
                } catch (_: Exception) {
                    if (!isActive || s.isClosed) break
                }
            }
        }
        return true
    }

    private fun findJpegStart(data: ByteArray, length: Int): Int {
        for (i in 0 until length - 1) {
            if (data[i] == 0xFF.toByte() && data[i + 1] == 0xD8.toByte()) return i
        }
        return -1
    }

    fun stop() {
        streamJob?.cancel()
        streamJob = null
        socket?.close()
        socket = null
    }
}

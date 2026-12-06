package com.gx80lab.camera

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import kotlinx.coroutines.*
import java.net.DatagramPacket
import java.net.DatagramSocket

class LumixUdpStreamReceiver(private val port: Int = 49152) {
    private var socket: DatagramSocket? = null
    private var streamJob: Job? = null

    fun start(scope: CoroutineScope, onFrame: (Bitmap) -> Unit) {
        stop()
        streamJob = scope.launch(Dispatchers.IO) {
            val buffer = ByteArray(65535)
            val packet = DatagramPacket(buffer, buffer.size)
            socket = DatagramSocket(port)

            while (isActive) {
                try {
                    socket?.receive(packet)
                    val len = packet.length
                    val soiOffset = findJpegStart(buffer, len)
                    if (soiOffset >= 0) {
                        val bmp = BitmapFactory.decodeByteArray(
                            buffer,
                            soiOffset,
                            len - soiOffset
                        )
                        if (bmp != null) {
                            withContext(Dispatchers.Main) { onFrame(bmp) }
                        }
                    }
                } catch (_: Exception) {
                    if (!isActive) break
                }
            }
        }
    }

    private fun findJpegStart(data: ByteArray, length: Int): Int {
        for (i in 0 until length - 1) {
            if (data[i] == 0xFF.toByte() && data[i + 1] == 0xD8.toByte()) {
                return i
            }
        }
        return -1
    }

    fun stop() {
        streamJob?.cancel()
        socket?.close()
        socket = null
    }
}
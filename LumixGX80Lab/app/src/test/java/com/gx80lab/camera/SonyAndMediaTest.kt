package com.gx80lab.camera

import kotlinx.coroutines.runBlocking
import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream

class SonyAndMediaTest {
    private fun frame(type: Int, payload: ByteArray, padding: Int = 0): ByteArray {
        val out = ByteArrayOutputStream()
        out.write(byteArrayOf(0xFF.toByte(), type.toByte(), 0, 1, 0, 0, 0, 0))
        val ph = ByteArray(128)
        ph[0] = 0x24; ph[1] = 0x35; ph[2] = 0x68; ph[3] = 0x79
        ph[4] = (payload.size shr 16).toByte(); ph[5] = (payload.size shr 8).toByte(); ph[6] = payload.size.toByte()
        ph[7] = padding.toByte()
        out.write(ph); out.write(payload); out.write(ByteArray(padding))
        return out.toByteArray()
    }

    @Test
    fun liveviewSony() {
        val jpeg1 = byteArrayOf(0xFF.toByte(), 0xD8.toByte(), 1, 2, 3, 0xFF.toByte(), 0xD9.toByte())
        val jpeg2 = ByteArray(70000) { (it % 251).toByte() }
        val stream = byteArrayOf(0x00, 0x11) + frame(1, jpeg1, 4) + frame(2, ByteArray(300)) + frame(1, jpeg2)
        val p = SonyLiveviewParser(ByteArrayInputStream(stream))
        assertArrayEquals(jpeg1, p.nextJpeg())
        assertArrayEquals(jpeg2, p.nextJpeg())
        assertNull(p.nextJpeg())
    }

    @Test
    fun sceltaFotoOriginaleDlna() {
        val didl = """<DIDL-Lite><item id="1"><res protocolInfo="http-get:*:image/jpeg:DLNA.ORG_PN=JPEG_TN">http://192.168.54.1:50001/DT1050633.JPG</res>
            <res protocolInfo="http-get:*:image/jpeg:PANASONIC.COM_PN=CAM_ORG">http://192.168.54.1:50001/DO1050633.JPG</res></item>
            <item id="2"><res protocolInfo="http-get:*:image/jpeg:DLNA.ORG_PN=JPEG_LRG" size="900000">http://192.168.54.1:50001/DL1050634.JPG</res>
            <res protocolInfo="http-get:*:image/jpeg:PANASONIC.COM_PN=CAM_ORG" size="6000000">http://192.168.54.1:50001/DO1050634.JPG</res></item>
            <item id="3"><res protocolInfo="http-get:*:video/mp4:">http://192.168.54.1:50001/DO1050699.MP4</res></item></DIDL-Lite>"""
        assertEquals("http://192.168.54.1:50001/DO1050634.JPG", LumixMediaDownloader.pickLatestOriginal(didl))
        assertEquals("<a&b>", LumixMediaDownloader.unescape("&lt;a&amp;b&gt;"))
    }

    @Test
    fun sonyRegolazioniEScatto() = runBlocking {
        val calls = mutableListOf<String>()
        val server = MockWebServer()
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                if (request.path!!.endsWith(".JPG")) return MockResponse().setBody("JPEGDATA")
                val j = JSONObject(request.body.readUtf8())
                val m = j.getString("method")
                synchronized(calls) { calls += m + j.getJSONArray("params").toString() }
                val id = j.getInt("id")
                val body = when (m) {
                    "setFNumber" -> """{"error":[3,"Illegal Argument"],"id":$id}"""
                    "actTakePicture" -> """{"result":[["http://${request.requestUrl!!.host}:${request.requestUrl!!.port}/postview/pict.JPG"]],"id":$id}"""
                    "getIsoSpeedRate" -> """{"result":["800"],"id":$id}"""
                    "getShutterSpeed" -> """{"result":["1/60"],"id":$id}"""
                    "getFNumber" -> """{"result":["5.6"],"id":$id}"""
                    else -> """{"result":[0],"id":$id}"""
                }
                return MockResponse().setBody(body)
            }
        }
        server.start()
        try {
            val sony = SonyBackend(log = {}, hosts = listOf("${server.hostName}:${server.port}"))
            // collego solo l'endpoint (senza live)
            val ep = "http://${server.hostName}:${server.port}/sony/camera"
            assertNull(sony.call("getVersions", url = ep).second)
            val f = SonyBackend::class.java.getDeclaredField("endpoint"); f.isAccessible = true; f.set(sony, ep)

            val errs = sony.applySettings(LiveCameraSettings(iso = "auto", shutterLabel = "2\"", apertureLabel = "4", kelvin = 5500, exposureThirds = -1), force = true)
            assertTrue(calls.contains("setIsoSpeedRate[\"AUTO\"]"))
            assertTrue(calls.contains("setShutterSpeed[\"2\\\"\"]"))
            assertTrue(calls.contains("setFNumber[\"4.0\"]"))
            assertTrue(calls.contains("setWhiteBalance[\"Color Temperature\",true,5500]"))
            assertTrue(calls.contains("setExposureCompensation[-1]"))
            assertEquals(listOf("Apertura 3 valore non valido"), errs)
            assertEquals(CameraReadback("800", "1/60", "5.6"), sony.readSettings())
            assertEquals(true, sony.readSettings().matches("aperture", "5.6"))

            val r = sony.captureAndFetch(LiveCameraSettings(iso = "auto", shutterLabel = "2\"", apertureLabel = "4", kelvin = 5500, exposureThirds = -1), 0) {}
            assertEquals("JPEGDATA", String(r.bytes!!))
            println(calls.joinToString("\n"))
        } finally {
            server.shutdown()
        }
    }
}

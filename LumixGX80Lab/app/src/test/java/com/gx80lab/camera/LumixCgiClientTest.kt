package com.gx80lab.camera

import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Finta GX80: rifiuta l'accesso due volte (attesa conferma), poi accetta; rifiuta il tempo 60". */
class LumixCgiClientTest {
    @Test
    fun protocolloGx80() = runBlocking {
        val log = mutableListOf<String>()
        var reqAcc = 0
        val server = MockWebServer()
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                val q = request.requestUrl!!.encodedQuery!!
                synchronized(log) { log += q }
                val body = when {
                    q.startsWith("mode=accctrl") -> if (++reqAcc < 3) "err_busy" else "ok,GX80-137EDA,remote,open"
                    q.contains("shtrspeed&value=-1536/256") -> "<camrply><result>err_param</result></camrply>"
                    else -> "<?xml version=\"1.0\"?><camrply><result>ok</result></camrply>"
                }
                return MockResponse().setBody(body)
            }
        }
        server.start()
        try {
            val c = LumixCgiClient("${server.hostName}:${server.port}")
            assertTrue(c.ping())
            val waits = mutableListOf<String>()
            val p = c.pair("4D454930-0100-1000-8001-0123456789AB", "GX80 Lab", { waits += it })
            assertTrue(p.ok)
            assertEquals(listOf("err_busy", "err_busy"), waits)
            assertTrue(log.any { it == "mode=accctrl&type=req_acc&value=4D454930-0100-1000-8001-0123456789AB&value2=GX80%20Lab" })

            val s = LiveCameraSettings(iso = "800", exposureThirds = -2)
            assertEquals(emptyList<String>(), c.applySettings(s, force = true))
            assertTrue(log.contains("mode=setsetting&type=iso&value=800"))
            assertTrue(log.contains("mode=setsetting&type=shtrspeed&value=1792/256"))
            assertTrue(log.contains("mode=setsetting&type=focal&value=1024/256"))
            assertTrue(log.contains("mode=setsetting&type=whitebalance&value=color_temp&value2=5500"))
            assertTrue(log.contains("mode=setsetting&type=exposure&value=-2/3"))

            log.clear()
            val errs = c.applySettings(s.copy(shutterFraction = "-1536/256", shutterLabel = "60\""))
            assertEquals(listOf("mode=setsetting&type=shtrspeed&value=-1536/256"), log)
            assertEquals(listOf("Tempo err_param"), errs)

            assertTrue(c.captureFrame().ok)
            c.stepFocus()
            assertTrue(log.contains("mode=camctrl&type=focus&value=tele-normal"))
            println(log.joinToString("\n"))
        } finally {
            server.shutdown()
        }
    }
}

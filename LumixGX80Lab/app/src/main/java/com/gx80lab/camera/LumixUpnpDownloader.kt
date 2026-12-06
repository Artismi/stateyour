package com.gx80lab.camera

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit

class LumixUpnpDownloader(private val cameraIp: String = "192.168.54.1") {
    private val client = OkHttpClient.Builder()
        .connectTimeout(4, TimeUnit.SECONDS)
        .readTimeout(12, TimeUnit.SECONDS)
        .build()

    suspend fun fetchLatestBitmap(): Bitmap? = withContext(Dispatchers.IO) {
        val soapBody = """
            <?xml version="1.0" encoding="utf-8"?>
            <s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"
                        s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
              <s:Body>
                <u:Browse xmlns:u="urn:schemas-upnp-org:service:ContentDirectory:1">
                  <ObjectID>0</ObjectID>
                  <BrowseFlag>BrowseDirectChildren</BrowseFlag>
                  <Filter>*</Filter>
                  <StartingIndex>0</StartingIndex>
                  <RequestedCount>1</RequestedCount>
                  <SortCriteria>-dc:date</SortCriteria>
                </u:Browse>
              </s:Body>
            </s:Envelope>
        """.trimIndent()

        runCatching {
            val req = Request.Builder()
                .url("http://$cameraIp:50001/cds/control")
                .addHeader("SOAPACTION", "\"urn:schemas-upnp-org:service:ContentDirectory:1#Browse\"")
                .post(soapBody.toRequestBody("text/xml; charset=utf-8".toMediaType()))
                .build()

            val xml = client.newCall(req).execute().use { it.body?.string().orEmpty() }
            val urlRegex = Regex("""http://$cameraIp:50001/[^<\s"]+\.(?:JPG|jpg|JPEG)""")
            val imageUrl = urlRegex.find(xml)?.value ?: return@runCatching null

            val imgReq = Request.Builder().url(imageUrl).build()
            client.newCall(imgReq).execute().use { resp ->
                val bytes = resp.body?.bytes() ?: return@use null
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
            }
        }.getOrNull()
    }
}
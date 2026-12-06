package com.gx80lab.camera

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit

/**
 * Scarica l'ultima foto JPEG dalla scheda SD della GX80 tramite il server DLNA (porta 60606).
 * La fotocamera deve essere in playmode (lo gestisce il chiamante).
 * Riferimenti: meyer-laurent.com (GX80 over WiFi), totoantibes/LumixCameraAscomDriver.
 */
class LumixMediaDownloader(private val host: String = "192.168.54.1:60606") {
    private val client = OkHttpClient.Builder()
        .connectTimeout(4, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .build()

    data class Result(val bytes: ByteArray?, val url: String?, val error: String?)

    private fun browse(start: Int, count: Int): String {
        val body = """<?xml version="1.0" encoding="utf-8"?>
<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
<s:Body><u:Browse xmlns:u="urn:schemas-upnp-org:service:ContentDirectory:1" xmlns:pana="urn:schemas-panasonic-com:pana">
<ObjectID>0</ObjectID><BrowseFlag>BrowseDirectChildren</BrowseFlag><Filter>*</Filter>
<StartingIndex>$start</StartingIndex><RequestedCount>$count</RequestedCount><SortCriteria></SortCriteria>
<pana:X_FromCP>LumixLink2.0</pana:X_FromCP>
</u:Browse></s:Body></s:Envelope>"""
        val req = Request.Builder()
            .url("http://$host/Server0/CDS_control")
            .addHeader("SOAPACTION", "\"urn:schemas-upnp-org:service:ContentDirectory:1#Browse\"")
            .post(body.toRequestBody("text/xml; charset=\"utf-8\"".toMediaType()))
            .build()
        return client.newCall(req).execute().use { resp ->
            if (!resp.isSuccessful) error("DLNA HTTP ${resp.code}")
            resp.body?.string().orEmpty()
        }
    }

    suspend fun fetchLatestJpeg(): Result = withContext(Dispatchers.IO) {
        runCatching {
            val first = browse(0, 1)
            val total = Regex("<TotalMatches>(\\d+)</TotalMatches>").find(first)?.groupValues?.get(1)?.toInt() ?: 0
            if (total == 0) return@runCatching Result(null, null, "nessuna foto sulla scheda")
            // L'ordine del catalogo non è documentato: guardo l'inizio e la fine, e scelgo il numero file più alto
            val pages = listOf(browse(0, 20)) + if (total > 20) listOf(browse(maxOf(0, total - 20), 20)) else emptyList()
            val url = pages.mapNotNull { pickLatestOriginal(unescape(it)) }
                .maxByOrNull { fileNumber(it) }
                ?: return@runCatching Result(null, null, "nessun JPEG (formato solo RAW?)")
            val bytes = client.newCall(Request.Builder().url(url).build()).execute().use { resp ->
                if (!resp.isSuccessful) error("download HTTP ${resp.code}")
                resp.body?.bytes()
            }
            Result(bytes, url, null)
        }.getOrElse { Result(null, null, it.message ?: it.javaClass.simpleName) }
    }

    companion object {
        fun unescape(s: String) = s.replace("&lt;", "<").replace("&gt;", ">")
            .replace("&quot;", "\"").replace("&apos;", "'").replace("&amp;", "&")

        fun fileNumber(url: String): Long =
            Regex("(\\d+)\\.(?:JPG|jpg|JPEG|jpeg)").findAll(url).lastOrNull()?.groupValues?.get(1)?.toLongOrNull() ?: -1

        /** Dal DIDL-Lite sceglie, per l'elemento col numero più alto, la versione originale (CAM_ORG) o la più grande. */
        fun pickLatestOriginal(didl: String): String? {
            val items = Regex("<item\\b.*?</item>", RegexOption.DOT_MATCHES_ALL).findAll(didl).map { it.value }.toList()
                .ifEmpty { listOf(didl) }
            val resRegex = Regex("<res\\b([^>]*)>([^<]+)</res>")
            val candidates = items.mapNotNull { item ->
                val res = resRegex.findAll(item).map { it.groupValues[1] to it.groupValues[2].trim() }
                    .filter { (attrs, url) -> attrs.contains("image/jpeg", true) || url.endsWith(".JPG", true) }
                    .toList()
                if (res.isEmpty()) return@mapNotNull null
                val best = res.firstOrNull { it.first.contains("CAM_ORG") }
                    ?: res.maxByOrNull { (attrs, _) -> sizeOf(attrs) }!!
                best.second
            }
            return candidates.maxByOrNull { fileNumber(it) }
        }

        private fun sizeOf(attrs: String): Long {
            Regex("size=\"(\\d+)\"").find(attrs)?.let { return it.groupValues[1].toLong() }
            Regex("resolution=\"(\\d+)x(\\d+)\"").find(attrs)?.let {
                return it.groupValues[1].toLong() * it.groupValues[2].toLong()
            }
            return 0
        }
    }
}

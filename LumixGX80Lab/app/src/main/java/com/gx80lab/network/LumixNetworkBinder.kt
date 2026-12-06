package com.gx80lab.network

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest

/**
 * Lega l'app alla rete Wi-Fi della fotocamera (che non ha internet),
 * così le richieste a 192.168.54.1 non escono dai dati mobili.
 */
class LumixNetworkBinder(context: Context) {
    private val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    private var activeCallback: ConnectivityManager.NetworkCallback? = null

    sealed interface Event {
        data object Bound : Event
        data object NotFound : Event
        data object Lost : Event
    }

    fun bindToCameraWifi(timeoutMs: Int = 8000, onEvent: (Event) -> Unit) {
        release()
        val request = NetworkRequest.Builder()
            .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
            .removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .build()

        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                cm.bindProcessToNetwork(network)
                onEvent(Event.Bound)
            }

            override fun onUnavailable() {
                onEvent(Event.NotFound)
            }

            override fun onLost(network: Network) {
                cm.bindProcessToNetwork(null)
                onEvent(Event.Lost)
            }
        }
        activeCallback = callback
        cm.requestNetwork(request, callback, timeoutMs)
    }

    fun release() {
        cm.bindProcessToNetwork(null)
        activeCallback?.let { runCatching { cm.unregisterNetworkCallback(it) } }
        activeCallback = null
    }
}

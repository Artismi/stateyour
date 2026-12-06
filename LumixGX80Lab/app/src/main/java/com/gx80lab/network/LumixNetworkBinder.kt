package com.gx80lab.network

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest

class LumixNetworkBinder(context: Context) {
    private val cm =
        context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

    private var activeCallback: ConnectivityManager.NetworkCallback? = null

    fun bindToCameraWifi(onBound: (Boolean, String) -> Unit) {
        val request = NetworkRequest.Builder()
            .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
            .removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .build()

        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                val success = cm.bindProcessToNetwork(network)
                onBound(success, if (success) "Wi-Fi GX80 vincolato" else "Errore binding")
            }

            override fun onLost(network: Network) {
                cm.bindProcessToNetwork(null)
                onBound(false, "Connessione Wi-Fi GX80 persa")
            }
        }

        activeCallback = callback
        cm.requestNetwork(request, callback)
    }

    fun release() {
        cm.bindProcessToNetwork(null)
        activeCallback?.let { cm.unregisterNetworkCallback(it) }
        activeCallback = null
    }
}
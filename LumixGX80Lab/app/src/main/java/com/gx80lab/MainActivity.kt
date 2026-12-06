package com.gx80lab

import android.Manifest
import android.content.ContentValues
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.Bundle
import android.provider.MediaStore
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.gx80lab.ui.LabScreen

class MainActivity : ComponentActivity() {
    private lateinit var controller: LabController
    private var onMicGranted: (() -> Unit)? = null
    private val micPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (ok) onMicGranted?.invoke()
        onMicGranted = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        controller = LabController(
            context = applicationContext,
            scope = lifecycleScope,
            requestMic = { granted ->
                if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) granted()
                else { onMicGranted = granted; micPermission.launch(Manifest.permission.RECORD_AUDIO) }
            },
            saveJpeg = ::saveJpeg
        )
        setContent {
            MaterialTheme(colorScheme = darkColorScheme()) {
                LabScreen(controller.ui, controller::dispatch)
            }
        }
    }

    private fun saveJpeg(bitmap: Bitmap) {
        val values = ContentValues().apply {
            put(MediaStore.Images.Media.DISPLAY_NAME, "GX80_Lab_${System.currentTimeMillis()}.jpg")
            put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
            put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/LumixGX80Lab")
        }
        val uri = contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values) ?: error("Galleria non disponibile")
        contentResolver.openOutputStream(uri)?.use { bitmap.compress(Bitmap.CompressFormat.JPEG, 95, it) } ?: error("Galleria non scrivibile")
    }

    override fun onDestroy() {
        super.onDestroy()
        controller.release()
    }
}

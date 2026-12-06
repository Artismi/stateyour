package com.gx80lab.shots

import android.graphics.*
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.gx80lab.*
import com.gx80lab.camera.CameraReadback
import com.gx80lab.camera.LiveCameraSettings
import com.gx80lab.engine.*
import com.gx80lab.ui.LabScreen
import org.junit.Rule
import org.junit.Test
import java.nio.file.Files

class LabShots {
    @get:Rule val paparazzi = Paparazzi(deviceConfig = DeviceConfig.PIXEL_5)

    private fun exposed(gain: Float): Bitmap {
        val src = LabController.demoFrame()
        val out = Bitmap.createBitmap(src.width, src.height, Bitmap.Config.ARGB_8888)
        Canvas(out).drawBitmap(src, 0f, 0f, Paint().apply { colorFilter = ColorMatrixColorFilter(ColorMatrix().apply { setScale(gain, gain, gain, 1f) }) })
        return out
    }

    private fun stroke(y: Float, x0: Float, x1: Float, size: Float, hard: Float, n: Int = 30) =
        MaskElement.Stroke(List(n) { PointF(x0 + (x1 - x0) * it / (n - 1), y) }, size, hard, 1f)

    /** Immagine composta: fondo scuro su tutto, soggetto chiaro a pennello morbido, cielo con sfumatura. */
    private fun composer(): Composer {
        val c = Composer(Files.createTempDirectory("exp").toFile(), 1600)
        val dark = c.addExposure(exposed(0.35f), "E1", LiveCameraSettings(shutterLabel = "1/250"))
        val bright = c.addExposure(exposed(1.6f), "E2", LiveCameraSettings(shutterLabel = "1/30"))
        val sky = c.addExposure(exposed(0.8f), "E3", LiveCameraSettings(shutterLabel = "1/60"))
        c.apply(Op(dark.id, listOf(MaskElement.Full), Blend.NORMAL))
        c.apply(Op(bright.id, listOf(stroke(0.6f, 0.15f, 0.35f, 0.08f, 0.1f)), Blend.NORMAL))
        c.apply(Op(sky.id, listOf(MaskElement.Linear(PointF(0.5f, 0.05f), PointF(0.5f, 0.45f))), Blend.LIGHTEN))
        return c
    }

    private fun midState(): LabUiState {
        val c = composer()
        val overlay = MaskCanvas(LabController.OVERLAY_W, 360)
        overlay.draw(stroke(0.5f, 0.55f, 0.8f, 0.06f, 0.25f))
        return LabUiState(
            connected = true,
            message = "E3 entrata nell'immagine · 4592×3448",
            level = StatusLevel.OK,
            live = exposed(0.6f),
            image = c.snapshot(),
            exposures = c.exposures.map { ExposureCard(it.id, it.label, it.thumb, it.settings, 4592, 3448) },
            opCount = c.ops.size,
            hasPending = true,
            overlay = overlay.bitmap,
            camera = LiveCameraSettings(iso = "400", shutterLabel = "1/60", apertureLabel = "4"),
            readback = CameraReadback("400", "1/125", "4"),
            autoExpose = false
        )
    }

    private fun shot(ui: LabUiState, panel: String? = null) =
        paparazzi.snapshot { MaterialTheme(colorScheme = darkColorScheme()) { LabScreen(ui, {}, panel) } }

    @Test fun a_empty() = shot(LabUiState(live = LabController.demoFrame()))
    @Test fun b_working() = shot(midState())
    @Test fun c_pickerShutter() = shot(midState(), "SHUTTER")
    @Test fun d_pickerEdge() = shot(midState(), "EDGE")
    @Test fun e_menu() = shot(midState().copy(log = listOf("setsetting&type=iso&value=400 → ok", "setsetting&type=shtrspeed&value=1536/256 → err_param")), "MENU")
    @Test fun f_save() = shot(midState(), "SAVE")
    @Test fun g_reuse() = shot(midState().copy(source = 2, hasPending = false, overlay = null))
    @Test fun i_commandLab() = shot(
        midState().copy(
            connected = true,
            probeOutput = "» Provo i comandi…\nImpostazioni a cui la fotocamera risponde (getsetting):\n\n  ✓ iso           = 400\n  ✓ shtrspeed     = 1536/256\n  ✓ focal         = 1024/256\n  ✓ whitebalance  = color_temp\n  · bracket       non supportato\n  ✓ longexp_nr    = on\n  ✓ silentmode    = off"
        ), "MENU"
    )

    @Test fun h_engine() {
        val c = composer()
        val full = c.renderFull(1600)
        val before = c.snapshot()
        c.undo()
        val afterUndo = c.snapshot()
        paparazzi.snapshot {
            Column(Modifier.fillMaxSize().background(androidx.compose.ui.graphics.Color.Black).padding(8.dp)) {
                Text("renderFull (salvataggio)", color = androidx.compose.ui.graphics.Color.White)
                Image(full.asImageBitmap(), null, Modifier.fillMaxWidth().weight(1f))
                Text("anteprima prima / dopo ANNULLA", color = androidx.compose.ui.graphics.Color.White)
                Row(Modifier.weight(1f)) {
                    Image(before.asImageBitmap(), null, Modifier.weight(1f))
                    Image(afterUndo.asImageBitmap(), null, Modifier.weight(1f))
                }
            }
        }
    }
}

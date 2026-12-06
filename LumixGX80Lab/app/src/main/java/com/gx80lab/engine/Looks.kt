package com.gx80lab.engine

import android.content.Context
import android.graphics.Bitmap
import java.io.File

/**
 * Elenco unificato dei "look" applicabili alla foto vera al salvataggio:
 *  - film a matrice integrati (FilmProfile);
 *  - LUT .cube incluse (assets/luts), i nostri look;
 *  - LUT .cube dell'utente in <file esterni app>/LUTS.
 * Tutto si applica sul telefono, alla foto a piena qualità. Niente di questo tocca la fotocamera.
 */
object Looks {
    data class LookItem(val id: String, val label: String)

    private const val ASSET_DIR = "luts"
    val USER_DIR_NAME = "LUTS"

    private val films = listOf(
        LookItem("film:NONE", "Originale"),
        LookItem("film:KODACHROME_64", "Kodachrome"),
        LookItem("film:PORTRA_400", "Portra"),
        LookItem("film:TRIX_RECIPROCITY", "Tri-X"),
        LookItem("film:CYANOTYPE", "Cianotipia"),
        LookItem("film:INVERT_NEGATIVE", "Negativo"),
        LookItem("film:DATA_GLITCH", "Glitch")
    )

    private val cache = HashMap<String, CubeLut?>()
    @Volatile private var discovered: List<LookItem>? = null

    fun userDir(context: Context): File = File(context.getExternalFilesDir(null), USER_DIR_NAME)

    /** Tutti i look: film integrati + LUT incluse + LUT dell'utente. */
    fun all(context: Context): List<LookItem> = films + lutLooks(context)

    fun lutLooks(context: Context): List<LookItem> {
        discovered?.let { return it }
        val out = ArrayList<LookItem>()
        runCatching {
            context.assets.list(ASSET_DIR)?.filter { it.endsWith(".cube", true) }?.sorted()?.forEach {
                out.add(LookItem("asset:$it", prettify(it)))
            }
        }
        val dir = userDir(context)
        if (dir.isDirectory) dir.listFiles { f -> f.isFile && f.name.endsWith(".cube", true) }
            ?.sortedBy { it.name }?.forEach { out.add(LookItem("user:${it.name}", prettify(it.name) + " ·")) }
        return out.also { discovered = it }
    }

    /** Dimentica la scansione (dopo che l'utente aggiunge LUT). */
    fun refresh() { discovered = null }

    fun isLut(id: String) = id.startsWith("asset:") || id.startsWith("user:")

    fun filmProfile(id: String): FilmProfile =
        if (id.startsWith("film:")) runCatching { FilmProfile.valueOf(id.removePrefix("film:")) }.getOrDefault(FilmProfile.NONE)
        else FilmProfile.NONE

    private fun lutFor(context: Context, id: String): CubeLut? = cache.getOrPut(id) {
        runCatching {
            when {
                id.startsWith("asset:") -> context.assets.open("$ASSET_DIR/${id.removePrefix("asset:")}").bufferedReader()
                id.startsWith("user:") -> File(userDir(context), id.removePrefix("user:")).bufferedReader()
                else -> null
            }?.use { CubeLut.parse(it, prettify(id.substringAfterLast(':'))) }
        }.getOrNull()
    }

    /** Applica il look scelto a una copia del bitmap. */
    fun apply(context: Context, id: String, source: Bitmap): Bitmap = when {
        isLut(id) -> lutFor(context, id)?.apply(source) ?: source
        else -> FilmEmulationEngine.applyProfile(source, filmProfile(id))
    }

    private fun prettify(fileName: String): String =
        fileName.substringBeforeLast('.').replace('_', ' ').replace('-', ' ')
            .split(' ').filter { it.isNotBlank() }.joinToString(" ") {
                it.replaceFirstChar { c -> c.uppercase() }
            }.ifBlank { fileName }
}

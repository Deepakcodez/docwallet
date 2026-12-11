package com.margelo.nitro.app.docshare

import android.content.ActivityNotFoundException
import android.content.ContentValues
import android.content.Intent
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.core.content.FileProvider
import com.margelo.nitro.core.Promise
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.NitroActivityInitializer
import java.io.File
import java.lang.ref.WeakReference
import java.net.URI

/** Keeps the current Activity so share/download run in the app's task. */
object DocShareActivity : NitroActivityInitializer {
  internal var current = WeakReference<NitroActivity>(null)

  override fun onCreate(activity: NitroActivity) {
    current = WeakReference(activity)
  }
}

class HybridDocShare : HybridDocShareSpec() {
  companion object : HybridDocShareSpec.Companion {
    private fun fileFromUri(fileUri: String): File =
      if (fileUri.startsWith("file://")) File(URI(fileUri)) else File(fileUri)

    override fun shareFile(fileUri: String, mimeType: String, title: String): Promise<String> {
      val activity = DocShareActivity.current.get()
        ?: return Promise.rejected(IllegalStateException("No Activity is available to show the share sheet."))
      val file = fileFromUri(fileUri)
      if (!file.exists()) {
        return Promise.rejected(IllegalArgumentException("No such file: $fileUri"))
      }
      val contentUri = FileProvider.getUriForFile(
        activity,
        "${activity.packageName}.docshare.fileprovider",
        file,
      )
      val send = Intent(Intent.ACTION_SEND).apply {
        type = mimeType.ifEmpty { "application/octet-stream" }
        putExtra(Intent.EXTRA_STREAM, contentUri)
        putExtra(Intent.EXTRA_SUBJECT, title)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      val chooser = Intent.createChooser(send, title).apply {
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      return try {
        activity.startActivity(chooser)
        Promise.resolved("presented")
      } catch (error: ActivityNotFoundException) {
        Promise.rejected(IllegalStateException("No app can share this file.", error))
      }
    }

    override fun downloadFile(fileUri: String, fileName: String, mimeType: String): Promise<String> =
      Promise.parallel {
        val activity = DocShareActivity.current.get()
          ?: throw IllegalStateException("No Activity is available to download the file.")
        val source = fileFromUri(fileUri)
        if (!source.exists()) throw IllegalArgumentException("No such file: $fileUri")
        val safeName = fileName.ifBlank { source.name }
        val mime = mimeType.ifEmpty { "application/octet-stream" }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
          val resolver = activity.contentResolver
          val values = ContentValues().apply {
            put(MediaStore.Downloads.DISPLAY_NAME, safeName)
            put(MediaStore.Downloads.MIME_TYPE, mime)
            put(MediaStore.Downloads.RELATIVE_PATH, "Download/DocWallet")
            put(MediaStore.Downloads.IS_PENDING, 1)
          }
          val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
            ?: throw IllegalStateException("Could not create a download entry.")
          try {
            val out = resolver.openOutputStream(uri)
              ?: throw IllegalStateException("Could not open the download destination.")
            out.use { destination -> source.inputStream().use { it.copyTo(destination) } }
            values.clear()
            values.put(MediaStore.Downloads.IS_PENDING, 0)
            resolver.update(uri, values, null, null)
          } catch (error: Exception) {
            resolver.delete(uri, null, null)
            throw error
          }
          uri.toString()
        } else {
          // API 26–28: public Downloads needs a legacy permission, so fall
          // back to the app-specific external downloads folder.
          val dir = activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
            ?: throw IllegalStateException("External downloads folder is unavailable.")
          dir.mkdirs()
          val destination = File(dir, safeName)
          source.inputStream().use { input -> destination.outputStream().use { input.copyTo(it) } }
          destination.absolutePath
        }
      }
  }
}

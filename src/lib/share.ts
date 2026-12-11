import { Platform } from 'nitro-ui-core'
import { Share } from 'nitro-ui-share'
import { DocShare } from 'app-docshare'
import type { DocItem } from './store'

/**
 * Share a stored document with another app.
 *
 * Uses the installed `nitro-ui-share` package on iOS, where its
 * `UIActivityViewController` receives the file URL and attaches the file.
 * That package cannot attach files on Android — its Kotlin implementation
 * sends a `text/plain` intent with only the text (verified in its source) —
 * so Android goes through the local `app-docshare` module, which shares via
 * `EXTRA_STREAM` + FileProvider.
 */
export async function shareDocument(doc: DocItem): Promise<string> {
  if (Platform.OS === 'ios') {
    const result = await Share.share({ title: doc.title, text: doc.title, url: doc.uri })
    return result.status
  }
  return DocShare.shareFile(doc.uri, doc.mimeType, doc.title)
}

function downloadName(doc: DocItem): string {
  const ext = doc.fileName.match(/\.([A-Za-z0-9]+)$/)?.[1]
  const base = doc.title.replace(/[/\\:*?"<>|]/g, '-').trim() || 'document'
  return ext ? `${base}.${ext}` : base
}

/**
 * Copies the document to public downloads: `Download/DocWallet/<name>` on
 * Android (MediaStore, no permission needed on API 29+), or via the system
 * document picker on iOS. Resolves with where it landed.
 */
export async function downloadDocument(doc: DocItem): Promise<string> {
  return DocShare.downloadFile(doc.uri, downloadName(doc), doc.mimeType)
}

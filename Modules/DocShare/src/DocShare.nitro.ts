import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/DocShare'

/**
 * File sharing/downloading for DocWallet's private document copies.
 *
 * `nitro-ui-share` (used on iOS by the app) only sends text on Android
 * (`ACTION_SEND`/`text/plain`), so Android file attachments go through this
 * module instead: `EXTRA_STREAM` via FileProvider for sharing, and a
 * MediaStore insert into `Download/DocWallet` for downloading.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridDocShare' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridDocShare' } })
export declare class DocShare extends HybridObject {
  /** Opens the system share sheet with `fileUri` (a `file://` URI) attached. Resolves `'presented'` (Android) or the iOS activity status. */
  static shareFile(fileUri: string, mimeType: string, title: string): Promise<string>
  /** Copies `fileUri` to public downloads (`Download/DocWallet/<fileName>` on Android; saves via document picker on iOS). Resolves where it landed. */
  static downloadFile(fileUri: string, fileName: string, mimeType: string): Promise<string>
}

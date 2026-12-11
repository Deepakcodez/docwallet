import { Directory, File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { DocItem } from './store';

function exportName(doc: DocItem): string {
  const extension = doc.fileName.match(/\.([A-Za-z0-9]+)$/)?.[1];
  const base = doc.title.replace(/[/\\:*?"<>|]/g, '-').trim() || 'document';
  return extension ? `${base}.${extension}` : base;
}

/** Opens the system share sheet with the private file attached. */
export async function shareDocument(doc: DocItem): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }
  await Sharing.shareAsync(doc.uri, {
    mimeType: doc.mimeType,
    dialogTitle: doc.title,
  });
}

/**
 * Copies the document out of the app: the user picks a destination folder
 * (system document picker) and the file is written there. Resolves with
 * 'cancelled' when the picker is dismissed.
 */
export async function saveDocument(doc: DocItem): Promise<'saved' | 'cancelled'> {
  let directory: Directory;
  try {
    directory = await Directory.pickDirectoryAsync();
  } catch {
    return 'cancelled';
  }
  // createFile (not `new File(dir, name)`) so SAF content:// destinations get a
  // real document URI on Android.
  const destination = directory.createFile(exportName(doc), doc.mimeType);
  await new File(doc.uri).copy(destination, { overwrite: true });
  return 'saved';
}

/**
 * Opens the file in the platform's native viewer (Quick Look on iOS,
 * ACTION_VIEW on Android) when something can handle it.
 */
export async function previewDocument(doc: DocItem): Promise<void> {
  const file = new File(doc.uri);
  if (!(await File.canPreview(file, { mimeType: doc.mimeType }))) {
    throw new Error('No app on this device can preview this file.');
  }
  await File.preview(file, { title: doc.title, mimeType: doc.mimeType });
}

import { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { readDocBytes, type DocItem } from './store'

/**
 * One ImageLoader per stored file, reused across renders. The loader reads
 * the whole file as base64 on demand (see TODO in App.tsx about generating
 * small thumbnails at import time for large libraries).
 */
const loaders = new Map<string, ImageLoader>()

export function loaderFor(doc: DocItem): ImageLoader {
  let loader = loaders.get(doc.uri)
  if (!loader) {
    loader = new ImageLoader(() => readDocBytes(doc.uri))
    loaders.set(doc.uri, loader)
  }
  return loader
}

export function forgetLoader(uri: string): void {
  loaders.delete(uri)
}

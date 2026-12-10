import { MMKV } from 'nitro-mmkv'
import {
  Paths,
  copyAsync,
  deleteAsync,
  getInfoAsync,
  makeDirectoryAsync,
  readAsStringAsync,
} from 'nitro-ui-file-system'
import type { PickedAsset } from 'nitro-ui-media-picker'

export interface DocItem {
  id: string
  /** Display name; editable, independent of the stored file name. */
  title: string
  /** file:// URI of the private copy in the app's Documents/docwallet folder. */
  uri: string
  fileName: string
  mimeType: string
  kind: 'image' | 'video'
  size: number
  width: number
  height: number
  addedAt: number
  /** Folder id; documents imported before folders existed land in 'other'. */
  folderId: string
}

export interface DocFolder {
  id: string
  name: string
  builtIn: boolean
  createdAt: number
}

/** Fallback folder for imports and documents whose folder was deleted. */
export const FALLBACK_FOLDER_ID = 'other'

const BUILT_IN_FOLDERS: ReadonlyArray<{ id: string; name: string }> = [
  { id: 'id-cards', name: 'ID Cards' },
  { id: 'travel', name: 'Passport & Travel' },
  { id: 'education', name: 'Education' },
  { id: 'bills', name: 'Bills & Receipts' },
  { id: 'health', name: 'Health' },
  { id: 'finance', name: 'Finance' },
  { id: 'personal', name: 'Personal' },
  { id: FALLBACK_FOLDER_ID, name: 'Other' },
]

const store = new MMKV({ id: 'docwallet' })
const KEY = 'docs'
const FOLDERS_KEY = 'folders'
const FOLDER = 'docwallet'

export function walletDir(): string {
  return Paths.join(Paths.document, FOLDER)
}

export function loadDocs(): DocItem[] {
  const raw = store.getString(KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as Array<DocItem & { folderId?: string }>
    if (!Array.isArray(parsed)) return []
    return parsed.map((d) => ({ ...d, folderId: d.folderId ?? FALLBACK_FOLDER_ID }))
  } catch {
    return []
  }
}

/**
 * Folders are seeded once (prebuilt categories); afterwards the stored list
 * is authoritative, so a deleted built-in folder stays deleted.
 */
export function loadFolders(): DocFolder[] {
  const raw = store.getString(FOLDERS_KEY)
  if (raw === undefined) {
    const seeded: DocFolder[] = BUILT_IN_FOLDERS.map((f, i) => ({
      ...f,
      builtIn: true,
      createdAt: i,
    }))
    saveFolders(seeded)
    return seeded
  }
  try {
    const parsed = JSON.parse(raw) as DocFolder[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveFolders(folders: DocFolder[]): void {
  store.set(FOLDERS_KEY, JSON.stringify(folders))
}

export function createFolder(name: string, folders: DocFolder[]): DocFolder[] | undefined {
  const trimmed = name.trim().replace(/\s+/g, ' ')
  if (!trimmed) return undefined
  if (folders.some((f) => f.name.toLowerCase() === trimmed.toLowerCase())) return undefined
  const folder: DocFolder = {
    id: `folder-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
    name: trimmed,
    builtIn: false,
    createdAt: Date.now(),
  }
  const next = [...folders, folder]
  saveFolders(next)
  return next
}

/** Deletes a folder; its documents move to the fallback folder. 'Other' cannot be deleted. */
export function deleteFolder(
  id: string,
  folders: DocFolder[],
  docs: DocItem[],
): { folders: DocFolder[]; docs: DocItem[] } | undefined {
  if (id === FALLBACK_FOLDER_ID) return undefined
  const nextFolders = folders.filter((f) => f.id !== id)
  saveFolders(nextFolders)
  const nextDocs = docs.map((d) => (d.folderId === id ? { ...d, folderId: FALLBACK_FOLDER_ID } : d))
  saveDocs(nextDocs)
  return { folders: nextFolders, docs: nextDocs }
}

export function moveDoc(id: string, folderId: string, docs: DocItem[]): DocItem[] {
  const next = docs.map((d) => (d.id === id ? { ...d, folderId } : d))
  saveDocs(next)
  return next
}

function saveDocs(docs: DocItem[]): void {
  store.set(KEY, JSON.stringify(docs))
}

/** Drop index entries whose file no longer exists (e.g. after a restore). */
export async function reconcileDocs(docs: DocItem[]): Promise<DocItem[]> {
  const kept: DocItem[] = []
  for (const doc of docs) {
    const info = await getInfoAsync(doc.uri).catch(() => null)
    if (info?.exists && !info.isDirectory) kept.push(doc)
  }
  if (kept.length !== docs.length) saveDocs(kept)
  return kept
}

function safeFileName(name: string, fallback: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9._-]/g, '_').replace(/^\.+/, '')
  return cleaned.length > 0 ? cleaned : fallback
}

function extensionFor(asset: PickedAsset): string {
  const fromName = asset.fileName.match(/\.([A-Za-z0-9]+)$/)?.[1]
  if (fromName) return fromName.toLowerCase()
  const byMime: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/heic': 'heic',
    'image/heif': 'heif',
    'image/gif': 'gif',
    'video/mp4': 'mp4',
    'video/quicktime': 'mov',
  }
  return byMime[asset.mimeType] ?? 'bin'
}

/**
 * Copies a picked gallery/camera file from the picker's cache folder into
 * DocWallet's own folder, so it survives cache clears and gallery deletions.
 */
export async function importAsset(
  asset: PickedAsset,
  existing: DocItem[],
  folderId: string = FALLBACK_FOLDER_ID,
): Promise<DocItem> {
  const dir = walletDir()
  await makeDirectoryAsync(dir, { intermediates: true })
  const ext = extensionFor(asset)
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`
  const fileName = safeFileName(`${stamp}.${ext}`, `${stamp}.bin`)
  const uri = Paths.join(dir, fileName)
  await copyAsync({ from: asset.uri, to: uri })
  const doc: DocItem = {
    id: `${stamp}-${existing.length}`,
    title: asset.fileName.replace(/\.[^.]+$/, '') || 'Untitled document',
    uri,
    fileName,
    mimeType: asset.mimeType,
    kind: asset.kind,
    size: asset.fileSize,
    width: asset.width,
    height: asset.height,
    addedAt: Date.now(),
    folderId,
  }
  saveDocs([doc, ...existing])
  return doc
}

export async function removeDoc(doc: DocItem, docs: DocItem[]): Promise<DocItem[]> {
  await deleteAsync(doc.uri, { idempotent: true })
  const next = docs.filter((d) => d.id !== doc.id)
  saveDocs(next)
  return next
}

export function renameDoc(id: string, title: string, docs: DocItem[]): DocItem[] {
  const trimmed = title.trim()
  const next = docs.map((d) => (d.id === id && trimmed ? { ...d, title: trimmed } : d))
  saveDocs(next)
  return next
}

// --- helpers for rendering -------------------------------------------------

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '')
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4))
  let byteIndex = 0
  for (let i = 0; i < clean.length; i += 4) {
    const a = BASE64.indexOf(clean[i] ?? '')
    const b = BASE64.indexOf(clean[i + 1] ?? '')
    const c = clean[i + 2] === '=' || clean[i + 2] === undefined ? 0 : BASE64.indexOf(clean[i + 2] ?? '')
    const d = clean[i + 3] === '=' || clean[i + 3] === undefined ? 0 : BASE64.indexOf(clean[i + 3] ?? '')
    if (a < 0 || b < 0) break
    bytes[byteIndex++] = (a << 2) | (b >> 4)
    if (clean[i + 2] !== '=') bytes[byteIndex++] = ((b & 15) << 4) | (c >> 2)
    if (clean[i + 3] !== '=') bytes[byteIndex++] = ((c & 3) << 6) | d
  }
  return bytes.buffer.slice(0, byteIndex) as ArrayBuffer
}

/** Reads a stored file's bytes (base64) for an ImageLoader thumbnail/preview. */
export async function readDocBytes(uri: string): Promise<ArrayBuffer> {
  const base64 = await readAsStringAsync(uri, { encoding: 'base64' })
  return base64ToArrayBuffer(base64)
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function formatDate(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

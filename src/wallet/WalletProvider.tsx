import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { captureMedia, getPendingResult, pickMedia, type PickedAsset } from 'nitro-ui-media-picker'
import {
  FALLBACK_FOLDER_ID,
  createFolder,
  deleteFolder,
  importAsset,
  loadDocs,
  loadFolders,
  moveDoc,
  reconcileDocs,
  removeDoc,
  renameDoc,
  type DocFolder,
  type DocItem,
} from '../lib/store'
import { forgetLoader } from '../lib/thumbs'
import { WalletContext, type Wallet } from './WalletContext'

/**
 * Owns all wallet state (documents, folders, import/delete) and shares it
 * with every stack screen. Persistence itself lives in `lib/store.ts`.
 */
export function WalletProvider({ children }: { children: ReactNode }) {
  const [docs, setDocs] = useState<DocItem[]>([])
  const [folders, setFolders] = useState<DocFolder[]>([])
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | undefined>()
  const docsRef = useRef(docs)
  docsRef.current = docs
  const foldersRef = useRef(folders)
  foldersRef.current = folders

  const importAssets = useCallback(
    async (assets: PickedAsset[], base: DocItem[], folderId: string): Promise<DocItem[]> => {
      setBusy(true)
      setError(undefined)
      let current = base
      try {
        for (const asset of assets) {
          const doc = await importAsset(asset, current, folderId)
          current = [doc, ...current]
          setDocs(current)
        }
        return current
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not save the selected document.')
        return current
      } finally {
        setBusy(false)
      }
    },
    [],
  )

  // Restore the wallet (seeding prebuilt folders on first launch), then adopt
  // any pick that finished while the OS had ended the app (Android).
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const restoredFolders = loadFolders()
      const restored = await reconcileDocs(loadDocs()).catch(() => loadDocs())
      if (cancelled) return
      setFolders(restoredFolders)
      setDocs(restored)
      setLoaded(true)
      try {
        const pending = await getPendingResult()
        if (!cancelled && pending && !pending.canceled && pending.assets.length > 0) {
          await importAssets(pending.assets, restored, FALLBACK_FOLDER_ID)
        }
      } catch {
        // Pending picks are best-effort; a normal launch has none.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [importAssets])

  const wallet = useMemo<Wallet>(
    () => ({
      loaded,
      docs,
      folders,
      busy,
      error,
      totalSize: docs.reduce((sum, d) => sum + d.size, 0),
      folderNameOf: (id) => foldersRef.current.find((f) => f.id === id)?.name ?? 'Other',
      statsOf: (id) => {
        const inFolder = docsRef.current.filter((d) => d.folderId === id)
        return { count: inFolder.length, size: inFolder.reduce((s, d) => s + d.size, 0) }
      },
      addFromGallery: (folderId: string) => {
        void (async () => {
          setError(undefined)
          try {
            const result = await pickMedia({
              mediaKinds: ['image', 'video'],
              selectionLimit: 0,
              orderedSelection: true,
              format: 'original',
            })
            if (!result.canceled && result.assets.length > 0) {
              await importAssets(result.assets, docsRef.current, folderId)
            }
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Gallery picker failed.')
          }
        })()
      },
      addFromCamera: (folderId: string) => {
        void (async () => {
          setError(undefined)
          try {
            const result = await captureMedia({ kind: 'image' })
            if (!result.canceled && result.assets.length > 0) {
              await importAssets(result.assets, docsRef.current, folderId)
            }
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Camera capture failed.')
          }
        })()
      },
      deleteDoc: (doc: DocItem) => {
        void (async () => {
          setError(undefined)
          try {
            setDocs(await removeDoc(doc, docsRef.current))
            forgetLoader(doc.uri)
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not delete this document.')
          }
        })()
      },
      renameDocById: (id, title) => setDocs(renameDoc(id, title, docsRef.current)),
      moveDocById: (id, folderId) => setDocs(moveDoc(id, folderId, docsRef.current)),
      createFolderByName: (name) => {
        const next = createFolder(name, foldersRef.current)
        if (!next) return false
        setFolders(next)
        return true
      },
      deleteFolderById: (id) => {
        const result = deleteFolder(id, foldersRef.current, docsRef.current)
        if (!result) return
        setFolders(result.folders)
        setDocs(result.docs)
      },
    }),
    [loaded, docs, folders, busy, error, importAssets],
  )

  return <WalletContext.Provider value={wallet}>{children}</WalletContext.Provider>
}

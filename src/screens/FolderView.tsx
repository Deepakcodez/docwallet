import { useEffect, useState } from 'react'
import { ScrollView, ScrollViewContent, Text, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { FALLBACK_FOLDER_ID, formatSize, type DocItem } from '../lib/store'
import { ALL, C, folderColor } from '../theme'
import { useWallet } from '../wallet/WalletContext'
import { DocGrid, DocSkeletonGrid } from '../components/DocCard'
import { AddButtons, EmptyState, FolderTile, TapView } from '../components/primitives'

/**
 * Documents inside one folder (or every document for `ALL`), as a card grid.
 *
 * This is a NORMAL view inside Home, not a stack screen: Home swaps it in by
 * state, so opening a folder is instant. While the real cards mount (each
 * thumbnail reads + decodes its whole file — see lib/thumbs.ts), a skeleton
 * grid is shown so the folder never feels stuck on first open.
 *
 * Why local files still take a moment on first open: there is no network —
 * the delay is mounting N cards whose ImageLoaders each read the full file
 * as base64, decode it in JS, then decode the full-resolution image natively,
 * all at once. Later opens hit the loader cache.
 */
export function FolderView({
  folderId,
  onBack,
  onOpenDoc,
}: {
  folderId: string
  onBack: () => void
  onOpenDoc: (doc: DocItem) => void
}) {
  const wallet = useWallet()
  const insets = useSafeAreaInsets()
  const isAll = folderId === ALL
  const folder = wallet.folders.find((f) => f.id === folderId)
  const stats = isAll ? { count: wallet.docs.length, size: wallet.totalSize } : wallet.statsOf(folderId)
  const docsInFolder = isAll ? wallet.docs : wallet.docs.filter((d) => d.folderId === folderId)

  // Show the skeleton for at least one beat so the (already-mounted) cards'
  // thumbnail decodes don't block the folder appearing.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setReady(false)
    const timer = setTimeout(() => setReady(true), 300)
    return () => clearTimeout(timer)
  }, [folderId])

  return (
    <View layout={{ flex: 1 }} style={{ background: C.bg }}>
      <View layout={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 12 }}>
        <TapView onTap={onBack} layout={{ paddingVertical: 6 }}>
          <Text color={C.accent} fontSize={16} fontWeight="semibold" iosRenderer="core-text" numberOfLines={1}>‹  My Documents</Text>
        </TapView>
        <View layout={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <FolderTile color={isAll ? C.accent : folder ? folderColor(folder) : C.accent} />
          <View layout={{ flex: 1, marginLeft: 14 }}>
            <Text color={C.text} fontSize={26} fontWeight="bold" numberOfLines={1} iosRenderer="core-text">
              {isAll ? 'All Documents' : (folder?.name ?? 'Folder')}
            </Text>
            <Text color={C.muted} fontSize={14} numberOfLines={1} iosRenderer="core-text">
              {`${stats.count} ${stats.count === 1 ? 'Item' : 'Items'} · Storage ${formatSize(stats.size)}`}
            </Text>
          </View>
        </View>
        {wallet.error ? (
          <Text color={C.danger} fontSize={13} layout={{ marginTop: 10 }} numberOfLines={3}>{wallet.error}</Text>
        ) : null}
        <AddButtons folderId={isAll ? FALLBACK_FOLDER_ID : folderId} />
        {!isAll && folder && folder.id !== FALLBACK_FOLDER_ID ? (
          <TapView
            onTap={() => {
              wallet.deleteFolderById(folder.id)
              onBack()
            }}
            layout={{ paddingVertical: 10 }}
          >
            <Text color={C.danger} fontSize={13} fontWeight="semibold" numberOfLines={1} iosRenderer="core-text">
              Delete folder (documents move to Other)
            </Text>
          </TapView>
        ) : null}
      </View>
      <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
        <ScrollViewContent layout={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: insets.bottom + 24 }}>
          {!wallet.loaded || !ready ? (
            <DocSkeletonGrid count={docsInFolder.length} />
          ) : docsInFolder.length === 0 ? (
            <EmptyState searching={false} />
          ) : (
            <DocGrid docs={docsInFolder} folderNameOf={wallet.folderNameOf} onOpen={onOpenDoc} />
          )}
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}

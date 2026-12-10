import { ScrollView, ScrollViewContent, Text, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { FALLBACK_FOLDER_ID, formatSize } from '../lib/store'
import { ALL, C, folderColor } from '../theme'
import { useWallet } from '../wallet/WalletContext'
import type { Routes, WalletNavigation } from '../navigation/types'
import { DocGrid } from '../components/DocCard'
import { AddButtons, EmptyState, FolderTile, TapView } from '../components/primitives'

/** Documents inside one folder (or every document for `ALL`), as a card grid. */
export function FolderScreen({ route }: { route: { params: Routes['Folder'] } }) {
  const wallet = useWallet()
  const navigation = useNavigation<WalletNavigation>()
  const insets = useSafeAreaInsets()
  const folderId = route.params.folderId
  const isAll = folderId === ALL
  const folder = wallet.folders.find((f) => f.id === folderId)
  const stats = isAll ? { count: wallet.docs.length, size: wallet.totalSize } : wallet.statsOf(folderId)
  const docsInFolder = isAll ? wallet.docs : wallet.docs.filter((d) => d.folderId === folderId)

  return (
    <View layout={{ flex: 1 }} style={{ background: C.bg }}>
      <View layout={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 12 }}>
        <TapView onTap={() => navigation.goBack()} layout={{ paddingVertical: 6 }}>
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
              navigation.goBack()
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
          {!wallet.loaded ? (
            <Text color={C.muted} fontSize={15} iosRenderer="core-text" numberOfLines={1}>Opening your wallet…</Text>
          ) : docsInFolder.length === 0 ? (
            <EmptyState searching={false} />
          ) : (
            <DocGrid
              docs={docsInFolder}
              folderNameOf={wallet.folderNameOf}
              onOpen={(doc) => navigation.push('Detail', { docId: doc.id })}
            />
          )}
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}

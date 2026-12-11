import { useEffect, useMemo, useState } from 'react'
import { ScrollView, ScrollViewContent, Text, TextInput, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { FALLBACK_FOLDER_ID, formatSize, type DocFolder, type DocItem } from '../lib/store'
import { ALL, C } from '../theme'
import { useWallet } from '../wallet/WalletContext'
import type { WalletNavigation } from '../navigation/types'
import { DocGrid } from '../components/DocCard'
import { FolderCard } from '../components/FolderCard'
import { AddButtons, EmptyState, FolderTile, StorageBar, TapView } from '../components/primitives'
import { FolderView } from './FolderView'

/** “My Documents”: search, create-folder, All Documents card, large folder grid. */
export function HomeScreen() {
  const wallet = useWallet()
  const navigation = useNavigation<WalletNavigation>()
  const insets = useSafeAreaInsets()
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [createNonce, setCreateNonce] = useState(0)
  const [folderDraft, setFolderDraft] = useState('')
  const [folderNotice, setFolderNotice] = useState<string | undefined>()
  // The folder view is a normal view inside Home (instant state switch, no
  // stack push). Detail still pushes onto the stack above Home, so Back from
  // a document returns here with the folder still open.
  const [openFolderId, setOpenFolderId] = useState<string | undefined>()

  // While a folder is open, Android Back closes it instead of exiting the
  // app. The handler is registered only then: present at the root, it would
  // swallow Back entirely (native stack checks handler != null first).
  useEffect(() => {
    navigation.setOptions({
      onAndroidBackPress: openFolderId ? () => setOpenFolderId(undefined) : undefined,
    })
  }, [navigation, openFolderId])

  const searching = query.trim().length > 0
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return wallet.docs.filter(
      (d) => d.title.toLowerCase().includes(q) || d.fileName.toLowerCase().includes(q),
    )
  }, [wallet.docs, query])

  const openDoc = (doc: DocItem) => navigation.push('Detail', { docId: doc.id })
  const openFolder = (folderId: string) => setOpenFolderId(folderId)

  if (openFolderId) {
    return (
      <FolderView folderId={openFolderId} onBack={() => setOpenFolderId(undefined)} onOpenDoc={openDoc} />
    )
  }

  const handleCreateFolder = () => {
    if (!wallet.createFolderByName(folderDraft)) {
      setFolderNotice('Enter a unique folder name.')
      return
    }
    setFolderDraft('')
    setFolderNotice(undefined)
    setCreating(false)
    setCreateNonce((n) => n + 1)
  }

  const rows: Array<Array<DocFolder>> = []
  for (let i = 0; i < wallet.folders.length; i += 2) rows.push(wallet.folders.slice(i, i + 2))

  return (
    <View layout={{ flex: 1 }} style={{ background: C.bg }}>
      <View layout={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: 4 }}>
        <Text color={C.text} fontSize={32} fontWeight="bold" numberOfLines={1} iosRenderer="core-text">My</Text>
        <Text color={C.text} fontSize={32} fontWeight="bold" numberOfLines={1} iosRenderer="core-text">Documents</Text>
        <Text color={C.muted} fontSize={14} layout={{ marginTop: 4 }} numberOfLines={1} iosRenderer="core-text">
          {`${wallet.docs.length} ${wallet.docs.length === 1 ? 'document' : 'documents'} · ${formatSize(wallet.totalSize)} stored on this device`}
        </Text>

        <View
          layout={{ paddingHorizontal: 14, paddingVertical: 4, marginTop: 16, borderWidth: 1 }}
          style={{ background: C.card, borderColor: C.border, cornerRadius: 14 }}
        >
          <TextInput placeholder="Search" onTextChanged={(change) => setQuery(change.text)} />
        </View>

        {wallet.error ? (
          <Text color={C.danger} fontSize={13} layout={{ marginTop: 10 }} numberOfLines={3}>{wallet.error}</Text>
        ) : null}

        <TapView onTap={() => { setCreating((v) => !v); setFolderNotice(undefined) }} layout={{ alignItems: 'center', paddingVertical: 12 }}>
          <Text color={C.accent} fontSize={15} fontWeight="semibold" numberOfLines={1} iosRenderer="core-text">
            +  Create New folder
          </Text>
        </TapView>

        {creating ? (
          <View layout={{ marginBottom: 6 }}>
            <View layout={{ flexDirection: 'row', alignItems: 'center' }}>
              <View
                layout={{ flex: 1, paddingHorizontal: 14, paddingVertical: 2, marginRight: 8, borderWidth: 1 }}
                style={{ background: C.card, borderColor: C.border, cornerRadius: 12 }}
              >
                <TextInput
                  key={`create-${createNonce}`}
                  placeholder="Folder name"
                  onTextChanged={(change) => { setFolderDraft(change.text); setFolderNotice(undefined) }}
                />
              </View>
              <TapView
                onTap={handleCreateFolder}
                layout={{ paddingVertical: 12, paddingHorizontal: 18, flexShrink: 0 }}
                style={{ background: C.accent, cornerRadius: 12 }}
              >
                <Text color={C.accentText} fontSize={14} fontWeight="bold" numberOfLines={1} iosRenderer="core-text">Create</Text>
              </TapView>
            </View>
            {folderNotice ? (
              <Text color={C.danger} fontSize={12} layout={{ marginTop: 6 }} numberOfLines={1} iosRenderer="core-text">{folderNotice}</Text>
            ) : null}
          </View>
        ) : null}
      </View>

      <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}>
        <ScrollViewContent layout={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: insets.bottom + 24 }}>
          {searching ? (
            searchResults.length === 0 ? (
              <EmptyState searching />
            ) : (
              <DocGrid docs={searchResults} folderNameOf={wallet.folderNameOf} onOpen={openDoc} />
            )
          ) : !wallet.loaded ? (
            <Text color={C.muted} fontSize={15} iosRenderer="core-text" numberOfLines={1}>Opening your wallet…</Text>
          ) : (
            <>
              <TapView
                onTap={() => openFolder(ALL)}
                layout={{ flexDirection: 'row', alignItems: 'center', padding: 16, marginBottom: 14, borderWidth: 1, overflow: 'hidden' }}
                style={{ background: C.card, borderColor: C.border, cornerRadius: 20 }}
              >
                <FolderTile color={C.accent} />
                <View layout={{ flex: 1, marginLeft: 14 }}>
                  <Text color={C.text} fontSize={19} fontWeight="bold" numberOfLines={1} iosRenderer="core-text">All Documents</Text>
                  <Text color={C.muted} fontSize={13} layout={{ marginTop: 3 }} numberOfLines={1} iosRenderer="core-text">
                    {`${wallet.docs.length} ${wallet.docs.length === 1 ? 'Item' : 'Items'} · Storage ${formatSize(wallet.totalSize)}`}
                  </Text>
                  <StorageBar fraction={1} color={C.accent} />
                </View>
                <Text color={C.muted} fontSize={22} layout={{ marginLeft: 10 }} iosRenderer="core-text" numberOfLines={1}>›</Text>
              </TapView>

              <AddButtons folderId={FALLBACK_FOLDER_ID} />

              <View layout={{ height: 14 }} />
              {rows.map((row) => (
                <View key={row.map((f) => f.id).join('-')} layout={{ flexDirection: 'row' }}>
                  {row.map((folder, i) => {
                    const stats = wallet.statsOf(folder.id)
                    return (
                      <FolderCard
                        key={folder.id}
                        folder={folder}
                        count={stats.count}
                        sizeBytes={stats.size}
                        totalBytes={wallet.totalSize}
                        left={i === 0}
                        onOpen={openFolder}
                        onDelete={folder.id === FALLBACK_FOLDER_ID ? undefined : wallet.deleteFolderById}
                      />
                    )
                  })}
                  {row.length === 1 ? <View layout={{ flex: 1, marginLeft: 7 }} /> : null}
                </View>
              ))}
            </>
          )}
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}

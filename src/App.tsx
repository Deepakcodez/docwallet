import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Appearance } from 'nitro-ui-renderer'
import { ImageLoader } from 'nitro-ui-renderer/hybrids'
import {
  Image,
  ScrollView,
  ScrollViewContent,
  TapGestureRecognizer,
  Text,
  TextInput,
  View,
  useSafeAreaInsets,
} from 'nitro-ui-renderer'
import {
  AndroidBackSwipeEdge,
  createStackNavigator,
  NavigationContainer,
  useNavigation,
  type AndroidBackTransition,
  type StackNavigationProp,
} from 'nitro-ui-navigation'
import { captureMedia, getPendingResult, pickMedia, type PickedAsset } from 'nitro-ui-media-picker'
import {
  FALLBACK_FOLDER_ID,
  createFolder,
  deleteFolder,
  formatDate,
  formatSize,
  importAsset,
  loadDocs,
  loadFolders,
  moveDoc,
  readDocBytes,
  reconcileDocs,
  removeDoc,
  renameDoc,
  type DocFolder,
  type DocItem,
} from './store'
import folderIcon from './assets/icons/folder.svg'

// DocWallet is a dark-theme app regardless of the system appearance.
try {
  Appearance.setColorScheme('dark')
} catch {
  // No window yet on iOS; the fixed dark palette below still applies.
}

const C = {
  bg: '#0a0e14',
  card: '#151b26',
  cardAlt: '#1c2433',
  border: '#263144',
  track: '#232c3d',
  text: '#f2f5f9',
  muted: '#8a96a8',
  accent: '#ffb84d',
  accentText: '#231703',
  danger: '#ff6b6b',
} as const

const ALL = 'all'

// --- navigation ---------------------------------------------------------------
// A real native stack: pushes/pops (in-app back, Android system back, and the
// predictive-back edge swipe) animate natively. `defaultBackTransition`
// shrinks + rounds the outgoing screen while dimming the one underneath —
// the standard Android back behaviour.

// Why the SDK default looked like a fade: `defaultBackTransition` animates
// `opacity: 1 - completion` on the outgoing screen and dims the incoming one,
// so on Back the previous screen appears to fade in from dimmed. This custom
// transition keeps both screens fully opaque and only scales the outgoing
// screen down (to 88%, corners rounding) over the previous screen — pure
// scale-down, no cross-fade. `completion` drives the same motion for
// button/in-app Back, where there is no gesture progress.
const scaleDownBackTransition: AndroidBackTransition = ({ progress, completion, swipeEdge, touchOffsetY, width, height }) => {
  const p = Math.max(progress, completion)
  const eased = 1 - (1 - p) ** 2
  const direction = swipeEdge === AndroidBackSwipeEdge.Left ? 1 : -1
  const marginY = height * 0.06 * eased
  return {
    outgoing: {
      scale: 1 - 0.12 * eased,
      translateX: direction * width * 0.06 * eased,
      translateY: Math.max(-marginY, Math.min(marginY, touchOffsetY * 0.3)),
      opacity: 1,
      cornerRadius: 28 * eased,
    },
    incoming: { opacity: 1 },
  }
}

type Routes = {
  Home: undefined
  Folder: { folderId: string }
  Detail: { docId: string }
}

const Stack = createStackNavigator<Routes>()
type WalletNavigation = StackNavigationProp<Routes>

// --- wallet state (shared across stack screens) ------------------------------

interface Wallet {
  loaded: boolean
  docs: DocItem[]
  folders: DocFolder[]
  busy: boolean
  error?: string
  totalSize: number
  folderNameOf: (id: string) => string
  statsOf: (id: string) => { count: number; size: number }
  addFromGallery: (folderId: string) => void
  addFromCamera: (folderId: string) => void
  deleteDoc: (doc: DocItem) => void
  renameDocById: (id: string, title: string) => void
  moveDocById: (id: string, folderId: string) => void
  createFolderByName: (name: string) => boolean
  deleteFolderById: (id: string) => void
}

const WalletContext = createContext<Wallet | undefined>(undefined)

function useWallet(): Wallet {
  const wallet = useContext(WalletContext)
  if (!wallet) throw new Error('DocWallet screens must render inside WalletProvider')
  return wallet
}

// --- thumbnails ---------------------------------------------------------------
const loaders = new Map<string, ImageLoader>()
function loaderFor(doc: DocItem): ImageLoader {
  let loader = loaders.get(doc.uri)
  if (!loader) {
    loader = new ImageLoader(() => readDocBytes(doc.uri))
    loaders.set(doc.uri, loader)
  }
  return loader
}

// --- folder colours -------------------------------------------------------------
const FOLDER_COLORS: Record<string, string> = {
  'id-cards': '#6d5df6',
  travel: '#f97316',
  education: '#f5a623',
  bills: '#3b82f6',
  health: '#22c55e',
  finance: '#14b8a6',
  personal: '#ec4899',
  other: '#64748b',
}
const CUSTOM_COLORS = ['#6d5df6', '#f97316', '#f5a623', '#3b82f6', '#22c55e', '#14b8a6', '#ec4899']

function folderColor(folder: DocFolder): string {
  const known = FOLDER_COLORS[folder.id]
  if (known) return known
  let hash = 0
  for (const ch of folder.name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return CUSTOM_COLORS[hash % CUSTOM_COLORS.length] ?? CUSTOM_COLORS[0]
}

// --- building blocks --------------------------------------------------------

function TapView({
  onTap,
  layout,
  style,
  children,
}: {
  onTap: () => void
  layout?: Record<string, unknown>
  style?: Record<string, unknown>
  children: React.ReactNode
}) {
  const latest = useRef(onTap)
  latest.current = onTap
  const tap = useMemo(() => {
    const recognizer = new TapGestureRecognizer()
    recognizer.onTap = () => latest.current()
    return recognizer
  }, [])
  return (
    <View layout={layout as never} style={style as never} gestureRecognizers={[tap]}>
      {children}
    </View>
  )
}

function StorageBar({ fraction, color }: { fraction: number; color: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(fraction * 100)))
  return (
    <View layout={{ height: 6, marginTop: 12, overflow: 'hidden' }} style={{ background: C.track, cornerRadius: 3 }}>
      <View layout={{ height: 6, width: `${pct}%`, flexShrink: 0 }} style={{ background: color, cornerRadius: 3 }} />
    </View>
  )
}

function FolderTile({ color, size = 52 }: { color: string; size?: number }) {
  return (
    <View
      layout={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}
      style={{ background: color, cornerRadius: 14 }}
    >
      <Image image={folderIcon} resizeMode="contain" layout={{ width: 30, height: 30 }} style={{ tintColor: '#ffffff' }} />
    </View>
  )
}

function DocCard({ doc, folderName, left, onOpen }: { doc: DocItem; folderName: string; left: boolean; onOpen: (doc: DocItem) => void }) {
  return (
    <TapView
      onTap={() => onOpen(doc)}
      layout={{ flex: 1, padding: 10, marginBottom: 14, marginRight: left ? 7 : 0, marginLeft: left ? 0 : 7, borderWidth: 1 }}
      style={{ background: C.card, borderColor: C.border, cornerRadius: 18 }}
    >
      <View layout={{ height: 118, overflow: 'hidden' }} style={{ background: C.cardAlt, cornerRadius: 12 }}>
        {doc.kind === 'image' ? (
          <Image image={loaderFor(doc)} recyclingKey={doc.uri} resizeMode="cover" layout={{ width: '100%', height: 118 }} />
        ) : (
          <View layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text color={C.accent} fontSize={28} fontWeight="bold" iosRenderer="core-text" numberOfLines={1}>▶</Text>
            <Text color={C.muted} fontSize={12} layout={{ marginTop: 4 }} iosRenderer="core-text" numberOfLines={1}>Video</Text>
          </View>
        )}
      </View>
      <Text color={C.text} fontSize={15} fontWeight="semibold" layout={{ marginTop: 10 }} numberOfLines={1} iosRenderer="core-text">
        {doc.title}
      </Text>
      <Text color={C.accent} fontSize={12} fontWeight="semibold" layout={{ marginTop: 3 }} numberOfLines={1} iosRenderer="core-text">
        {folderName}
      </Text>
      <Text color={C.muted} fontSize={12} layout={{ marginTop: 2 }} numberOfLines={1} iosRenderer="core-text">
        {`${formatSize(doc.size)} · ${formatDate(doc.addedAt)}`}
      </Text>
    </TapView>
  )
}

function DocGrid({ docs, folderNameOf, onOpen }: { docs: DocItem[]; folderNameOf: (id: string) => string; onOpen: (doc: DocItem) => void }) {
  const rows: Array<Array<DocItem>> = []
  for (let i = 0; i < docs.length; i += 2) rows.push(docs.slice(i, i + 2))
  return (
    <>
      {rows.map((row) => (
        <View key={row.map((d) => d.id).join('-')} layout={{ flexDirection: 'row' }}>
          {row.map((doc, i) => (
            <DocCard key={doc.id} doc={doc} folderName={folderNameOf(doc.folderId)} left={i === 0} onOpen={onOpen} />
          ))}
          {row.length === 1 ? <View layout={{ flex: 1, marginLeft: 7 }} /> : null}
        </View>
      ))}
    </>
  )
}

function FolderChip({ label, selected, onTap }: { label: string; selected: boolean; onTap: () => void }) {
  return (
    <TapView
      onTap={onTap}
      layout={{ paddingVertical: 8, paddingHorizontal: 14, marginRight: 8, borderWidth: 1, flexShrink: 0 }}
      style={{ background: selected ? C.accent : C.card, borderColor: selected ? C.accent : C.border, cornerRadius: 999 }}
    >
      <Text color={selected ? C.accentText : C.text} fontSize={13} fontWeight="semibold" numberOfLines={1} iosRenderer="core-text">
        {label}
      </Text>
    </TapView>
  )
}

function FolderCard({
  folder,
  count,
  sizeBytes,
  totalBytes,
  left,
  onOpen,
  onDelete,
}: {
  folder: DocFolder
  count: number
  sizeBytes: number
  totalBytes: number
  left: boolean
  onOpen: (id: string) => void
  onDelete?: (id: string) => void
}) {
  const [confirming, setConfirming] = useState(false)
  const color = folderColor(folder)
  const fraction = totalBytes > 0 ? sizeBytes / totalBytes : 0
  return (
    <View
      layout={{ flex: 1, padding: 16, marginBottom: 14, marginRight: left ? 7 : 0, marginLeft: left ? 0 : 7, borderWidth: 1 }}
      style={{ background: C.card, borderColor: C.border, cornerRadius: 20 }}
    >
      <View layout={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <TapView onTap={() => onOpen(folder.id)} layout={{ flex: 1 }}>
          <FolderTile color={color} />
        </TapView>
        {onDelete ? (
          <TapView onTap={() => setConfirming((v) => !v)} layout={{ paddingHorizontal: 6, paddingVertical: 2 }}>
            <Text color={C.muted} fontSize={20} fontWeight="bold" numberOfLines={1} iosRenderer="core-text">⋮</Text>
          </TapView>
        ) : null}
      </View>

      {confirming && onDelete ? (
        <View layout={{ marginTop: 10 }}>
          <Text color={C.text} fontSize={13} numberOfLines={2}>Delete “{folder.name}”? Docs move to Other.</Text>
          <View layout={{ flexDirection: 'row', marginTop: 8 }}>
            <TapView
              onTap={() => onDelete(folder.id)}
              layout={{ paddingVertical: 7, paddingHorizontal: 12, marginRight: 8, borderWidth: 1 }}
              style={{ background: C.cardAlt, borderColor: C.danger, cornerRadius: 10 }}
            >
              <Text color={C.danger} fontSize={13} fontWeight="bold" numberOfLines={1} iosRenderer="core-text">Delete</Text>
            </TapView>
            <TapView
              onTap={() => setConfirming(false)}
              layout={{ paddingVertical: 7, paddingHorizontal: 12, borderWidth: 1 }}
              style={{ background: C.cardAlt, borderColor: C.border, cornerRadius: 10 }}
            >
              <Text color={C.text} fontSize={13} fontWeight="semibold" numberOfLines={1} iosRenderer="core-text">Cancel</Text>
            </TapView>
          </View>
        </View>
      ) : (
        <TapView onTap={() => onOpen(folder.id)} layout={{ marginTop: 14 }}>
          <Text color={C.text} fontSize={19} fontWeight="bold" numberOfLines={1} iosRenderer="core-text">{folder.name}</Text>
          <Text color={C.muted} fontSize={13} layout={{ marginTop: 3 }} numberOfLines={1} iosRenderer="core-text">
            {`${count} ${count === 1 ? 'Item' : 'Items'}`}
          </Text>
          <StorageBar fraction={fraction} color={color} />
          <Text color={C.muted} fontSize={12} layout={{ marginTop: 8 }} numberOfLines={1} iosRenderer="core-text">
            {`Storage ${formatSize(sizeBytes)}`}
          </Text>
        </TapView>
      )}
    </View>
  )
}

function AddButtons({ folderId }: { folderId: string }) {
  const wallet = useWallet()
  return (
    <View layout={{ flexDirection: 'row', marginTop: 12 }}>
      <TapView
        onTap={() => wallet.addFromGallery(folderId)}
        layout={{ flex: 1, alignItems: 'center', paddingVertical: 14, marginRight: 8 }}
        style={{ background: C.accent, cornerRadius: 14 }}
      >
        <Text color={C.accentText} fontSize={15} fontWeight="bold" numberOfLines={1} iosRenderer="core-text">
          {wallet.busy ? 'Saving…' : '+  From gallery'}
        </Text>
      </TapView>
      <TapView
        onTap={() => wallet.addFromCamera(folderId)}
        layout={{ flex: 1, alignItems: 'center', paddingVertical: 14, marginLeft: 8, borderWidth: 1 }}
        style={{ background: C.card, borderColor: C.border, cornerRadius: 14 }}
      >
        <Text color={C.text} fontSize={15} fontWeight="semibold" numberOfLines={1} iosRenderer="core-text">Camera</Text>
      </TapView>
    </View>
  )
}

function EmptyState({ searching }: { searching: boolean }) {
  return (
    <View layout={{ alignItems: 'center', paddingTop: 56, paddingHorizontal: 24 }}>
      <Text color={C.text} fontSize={44} iosRenderer="core-text" numberOfLines={1}>🗂️</Text>
      <Text color={C.text} fontSize={18} fontWeight="semibold" layout={{ marginTop: 14 }} numberOfLines={1} iosRenderer="core-text">
        {searching ? 'No matches' : 'No documents yet'}
      </Text>
      <Text color={C.muted} fontSize={14} layout={{ marginTop: 6 }} numberOfLines={3}>
        {searching
          ? 'Try a different search.'
          : 'Pick photos or videos from your gallery and DocWallet keeps a private copy on this device.'}
      </Text>
    </View>
  )
}

// --- screens ------------------------------------------------------------------

function HomeScreen() {
  const wallet = useWallet()
  const navigation = useNavigation<WalletNavigation>()
  const insets = useSafeAreaInsets()
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [createNonce, setCreateNonce] = useState(0)
  const [folderDraft, setFolderDraft] = useState('')
  const [folderNotice, setFolderNotice] = useState<string | undefined>()

  const searching = query.trim().length > 0
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return wallet.docs.filter(
      (d) => d.title.toLowerCase().includes(q) || d.fileName.toLowerCase().includes(q),
    )
  }, [wallet.docs, query])

  const openDoc = (doc: DocItem) => navigation.push('Detail', { docId: doc.id })
  const openFolder = (folderId: string) => navigation.push('Folder', { folderId })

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

      <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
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

function FolderScreen({ route }: { route: { params: Routes['Folder'] } }) {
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

function DetailScreen({ route }: { route: { params: Routes['Detail'] } }) {
  const wallet = useWallet()
  const navigation = useNavigation<WalletNavigation>()
  const insets = useSafeAreaInsets()
  const doc = wallet.docs.find((d) => d.id === route.params.docId)
  const [draft, setDraft] = useState(doc?.title ?? '')

  if (!doc) {
    return (
      <View layout={{ flex: 1, paddingTop: insets.top + 12, paddingHorizontal: 16 }} style={{ background: C.bg }}>
        <TapView onTap={() => navigation.goBack()} layout={{ paddingVertical: 8 }}>
          <Text color={C.accent} fontSize={16} fontWeight="semibold" iosRenderer="core-text" numberOfLines={1}>‹  Back</Text>
        </TapView>
        <Text color={C.muted} fontSize={15} layout={{ marginTop: 24 }} numberOfLines={2}>This document is no longer in your wallet.</Text>
      </View>
    )
  }

  return (
    <View layout={{ flex: 1, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16, paddingHorizontal: 16 }} style={{ background: C.bg }}>
      <TapView onTap={() => navigation.goBack()} layout={{ paddingVertical: 8 }}>
        <Text color={C.accent} fontSize={16} fontWeight="semibold" iosRenderer="core-text" numberOfLines={1}>‹  Back</Text>
      </TapView>

      <View
        layout={{ height: 320, marginTop: 8, marginBottom: 16, borderWidth: 1, overflow: 'hidden' }}
        style={{ background: C.card, borderColor: C.border, cornerRadius: 20 }}
      >
        {doc.kind === 'image' ? (
          <Image image={loaderFor(doc)} recyclingKey={doc.uri} resizeMode="contain" layout={{ flex: 1 }} />
        ) : (
          <View layout={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <Text color={C.accent} fontSize={34} fontWeight="bold" iosRenderer="core-text" numberOfLines={1}>▶</Text>
            <Text color={C.muted} fontSize={14} layout={{ marginTop: 8 }} iosRenderer="core-text" numberOfLines={1}>Video document</Text>
          </View>
        )}
      </View>

      <Text color={C.muted} fontSize={12} fontWeight="semibold" iosRenderer="core-text" numberOfLines={1}>NAME</Text>
      <View
        layout={{ paddingHorizontal: 14, paddingVertical: 4, marginTop: 6, marginBottom: 8, borderWidth: 1 }}
        style={{ background: C.card, borderColor: C.border, cornerRadius: 14 }}
      >
        <TextInput key={doc.id} defaultValue={doc.title} placeholder="Document name" onTextChanged={(change) => setDraft(change.text)} />
      </View>
      <TapView
        onTap={() => wallet.renameDocById(doc.id, draft)}
        layout={{ alignItems: 'center', paddingVertical: 12, marginBottom: 16 }}
        style={{ background: C.accent, cornerRadius: 14 }}
      >
        <Text color={C.accentText} fontSize={15} fontWeight="bold" iosRenderer="core-text" numberOfLines={1}>Save name</Text>
      </TapView>

      <Text color={C.muted} fontSize={12} fontWeight="semibold" numberOfLines={1} iosRenderer="core-text">FOLDER</Text>
      <ScrollView layout={{ flex: 0, flexDirection: 'row', height: 38, marginTop: 8, marginBottom: 14 }} showsHorizontalScrollIndicator={false}>
        <ScrollViewContent layout={{ flexDirection: 'row', flexShrink: 0, paddingRight: 8 }}>
          {wallet.folders.map((f) => (
            <FolderChip key={f.id} label={f.name} selected={doc.folderId === f.id} onTap={() => wallet.moveDocById(doc.id, f.id)} />
          ))}
        </ScrollViewContent>
      </ScrollView>

      <Text color={C.muted} fontSize={13} numberOfLines={1} iosRenderer="core-text">
        {`${formatSize(doc.size)} · ${doc.width}×${doc.height} · ${doc.mimeType}`}
      </Text>
      <Text color={C.muted} fontSize={13} numberOfLines={1} iosRenderer="core-text">
        Added {formatDate(doc.addedAt)} · Stored privately in DocWallet
      </Text>
      <Text color={C.muted} fontSize={12} numberOfLines={1} layout={{ marginBottom: 20 }} iosRenderer="core-text">
        {doc.fileName}
      </Text>

      <TapView
        onTap={() => {
          wallet.deleteDoc(doc)
          navigation.goBack()
        }}
        layout={{ alignItems: 'center', paddingVertical: 12, borderWidth: 1 }}
        style={{ background: C.card, borderColor: C.danger, cornerRadius: 14 }}
      >
        <Text color={C.danger} fontSize={15} fontWeight="semibold" iosRenderer="core-text" numberOfLines={1}>Delete copy</Text>
      </TapView>
    </View>
  )
}

// --- root ---------------------------------------------------------------------

// TODO: performance (nitro-ui-performance skill):
// Doc thumbnails read each whole file as base64 through an ImageLoader. For a
// large library, store small thumbnails at import time (media-picker
// maxWidth/format jpeg) so grid cards never decode full-resolution photos.
export function App() {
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
            loaders.delete(doc.uri)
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
        setDocs(result.docs)git init

      },
    }),
    [loaded, docs, folders, busy, error, importAssets],
  )

  return (
    <WalletContext.Provider value={wallet}>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{ headerShown: false, androidBackTransition: scaleDownBackTransition }}
        >
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Folder" component={FolderScreen} />
          <Stack.Screen name="Detail" component={DetailScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </WalletContext.Provider>
  )
}

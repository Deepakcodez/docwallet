import { useState } from 'react'
import { Image, ScrollView, ScrollViewContent, Text, TextInput, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { formatDate, formatSize } from '../lib/store'
import { downloadDocument, shareDocument } from '../lib/share'
import { loaderFor } from '../lib/thumbs'
import { C } from '../theme'
import { useWallet } from '../wallet/WalletContext'
import type { Routes, WalletNavigation } from '../navigation/types'
import { FolderChip, TapView } from '../components/primitives'

/** One document: preview, rename, move to folder, delete the private copy. */
export function DetailScreen({ route }: { route: { params: Routes['Detail'] } }) {
  const wallet = useWallet()
  const navigation = useNavigation<WalletNavigation>()
  const insets = useSafeAreaInsets()
  const doc = wallet.docs.find((d) => d.id === route.params.docId)
  const [draft, setDraft] = useState(doc?.title ?? '')
  const [actionBusy, setActionBusy] = useState<string | undefined>()
  const [actionMessage, setActionMessage] = useState<string | undefined>()
  const [actionError, setActionError] = useState<string | undefined>()

  const runShare = async () => {
    if (!doc || actionBusy) return
    setActionBusy('share')
    setActionError(undefined)
    setActionMessage(undefined)
    try {
      const status = await shareDocument(doc)
      if (status === 'dismissed') setActionMessage('Share cancelled.')
      else if (status === 'cancelled') setActionMessage('Save cancelled.')
      // 'presented' (Android) / 'completed' (iOS): chooser already did its job.
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not share this document.')
    } finally {
      setActionBusy(undefined)
    }
  }

  const runDownload = async () => {
    if (!doc || actionBusy) return
    setActionBusy('download')
    setActionError(undefined)
    setActionMessage(undefined)
    try {
      const landed = await downloadDocument(doc)
      setActionMessage(landed === 'cancelled' ? 'Save cancelled.' : 'Saved to downloads (DocWallet folder).')
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not download this document.')
    } finally {
      setActionBusy(undefined)
    }
  }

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
        layout={{ alignItems: 'center', paddingVertical: 12, marginBottom: 12 }}
        style={{ background: C.accent, cornerRadius: 14 }}
      >
        <Text color={C.accentText} fontSize={15} fontWeight="bold" iosRenderer="core-text" numberOfLines={1}>Save name</Text>
      </TapView>

      <View layout={{ flexDirection: 'row', marginBottom: 6 }}>
        <TapView
          onTap={() => void runShare()}
          layout={{ flex: 1, alignItems: 'center', paddingVertical: 12, marginRight: 6, borderWidth: 1 }}
          style={{ background: C.card, borderColor: C.border, cornerRadius: 14 }}
        >
          <Text color={C.text} fontSize={15} fontWeight="semibold" iosRenderer="core-text" numberOfLines={1}>
            {actionBusy === 'share' ? 'Sharing…' : 'Share'}
          </Text>
        </TapView>
        <TapView
          onTap={() => void runDownload()}
          layout={{ flex: 1, alignItems: 'center', paddingVertical: 12, marginLeft: 6, borderWidth: 1 }}
          style={{ background: C.card, borderColor: C.border, cornerRadius: 14 }}
        >
          <Text color={C.text} fontSize={15} fontWeight="semibold" iosRenderer="core-text" numberOfLines={1}>
            {actionBusy === 'download' ? 'Saving…' : 'Download'}
          </Text>
        </TapView>
      </View>
      {actionError ? (
        <Text color={C.danger} fontSize={13} layout={{ marginBottom: 10 }} numberOfLines={3}>{actionError}</Text>
      ) : null}
      {actionMessage ? (
        <Text color={C.muted} fontSize={13} layout={{ marginBottom: 10 }} numberOfLines={2}>{actionMessage}</Text>
      ) : null}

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

import { useMemo, useRef } from 'react'
import { Image, TapGestureRecognizer, Text, View } from 'nitro-ui-renderer'
import { C } from '../theme'
import { useWallet } from '../wallet/WalletContext'
import folderIcon from '../assets/icons/folder.svg'

/** A tappable native view. The recognizer is created once; the callback is read through a ref so it never goes stale. */
export function TapView({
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

export function StorageBar({ fraction, color }: { fraction: number; color: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(fraction * 100)))
  return (
    <View layout={{ height: 6, marginTop: 12, overflow: 'hidden' }} style={{ background: C.track, cornerRadius: 3 }}>
      <View layout={{ height: 6, width: `${pct}%`, flexShrink: 0 }} style={{ background: color, cornerRadius: 3 }} />
    </View>
  )
}

export function FolderTile({ color, size = 52 }: { color: string; size?: number }) {
  return (
    <View
      layout={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}
      style={{ background: color, cornerRadius: 14 }}
    >
      <Image image={folderIcon} resizeMode="contain" layout={{ width: 30, height: 30 }} style={{ tintColor: '#ffffff' }} />
    </View>
  )
}

export function FolderChip({ label, selected, onTap }: { label: string; selected: boolean; onTap: () => void }) {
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

/** Gallery + camera import buttons. Imports land in `folderId`. */
export function AddButtons({ folderId }: { folderId: string }) {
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

export function EmptyState({ searching }: { searching: boolean }) {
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

import { useState } from 'react'
import { Text, View } from 'nitro-ui-renderer'
import { formatSize, type DocFolder } from '../lib/store'
import { C, folderColor } from '../theme'
import { FolderTile, StorageBar, TapView } from './primitives'

/** Large folder card for the home grid: coloured tile, name, item count, storage bar. */
export function FolderCard({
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

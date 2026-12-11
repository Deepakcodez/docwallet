import { Image, Text, View } from 'nitro-ui-renderer'
import { formatDate, formatSize, type DocItem } from '../lib/store'
import { loaderFor } from '../lib/thumbs'
import { C } from '../theme'
import { TapView } from './primitives'

export function DocCard({
  doc,
  folderName,
  left,
  onOpen,
}: {
  doc: DocItem
  folderName: string
  left: boolean
  onOpen: (doc: DocItem) => void
}) {
  return (
    <TapView
      onTap={() => onOpen(doc)}
      layout={{ flex: 1, padding: 10, marginBottom: 14, marginRight: left ? 7 : 0, marginLeft: left ? 0 : 7, borderWidth: 1 }}
      style={{ background: C.card, borderColor: C.border, cornerRadius: 18 }}
    >
      {/* overflow:'hidden' clips the image to this box (sets clipsToBounds natively). */}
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

function DocCardSkeleton({ left }: { left: boolean }) {
  return (
    <View
      layout={{ flex: 1, padding: 10, marginBottom: 14, marginRight: left ? 7 : 0, marginLeft: left ? 0 : 7, borderWidth: 1 }}
      style={{ background: C.card, borderColor: C.border, cornerRadius: 18 }}
    >
      <View layout={{ height: 118, overflow: 'hidden' }} style={{ background: C.cardAlt, cornerRadius: 12 }} />
      <View layout={{ height: 15, marginTop: 12, marginRight: 24, overflow: 'hidden' }} style={{ background: C.cardAlt, cornerRadius: 7 }} />
      <View layout={{ height: 12, marginTop: 8, marginRight: 48, overflow: 'hidden' }} style={{ background: C.cardAlt, cornerRadius: 6 }} />
      <View layout={{ height: 12, marginTop: 6, marginRight: 16, overflow: 'hidden' }} style={{ background: C.cardAlt, cornerRadius: 6 }} />
    </View>
  )
}

/**
 * Placeholder grid shown instantly when a folder opens, while the real
 * cards (and their full-file thumbnail decodes) mount a beat later.
 */
export function DocSkeletonGrid({ count }: { count: number }) {
  const shown = Math.min(Math.max(count, 2), 6)
  const rows: Array<Array<number>> = []
  for (let i = 0; i < shown; i += 2) rows.push([i, i + 1].filter((n) => n < shown))
  return (
    <>
      {rows.map((row) => (
        <View key={row.join('-')} layout={{ flexDirection: 'row' }}>
          {row.map((n, i) => (
            <DocCardSkeleton key={n} left={i === 0} />
          ))}
          {row.length === 1 ? <View layout={{ flex: 1, marginLeft: 7 }} /> : null}
        </View>
      ))}
    </>
  )
}

/** Documents as a 2-column grid of large cards. */
export function DocGrid({
  docs,
  folderNameOf,
  onOpen,
}: {
  docs: DocItem[]
  folderNameOf: (id: string) => string
  onOpen: (doc: DocItem) => void
}) {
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

import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { fileBadge, formatDate, formatSize, type DocItem } from '../lib/store';
import { C } from '../theme';
import { Tap } from './tap';

/** Large document card with a thumbnail, used in the 2-column grids. */
export function DocCard({
  doc,
  folderName,
  onPress,
}: {
  doc: DocItem;
  folderName: string;
  onPress: (doc: DocItem) => void;
}) {
  return (
    <Tap onPress={() => onPress(doc)} style={styles.card} accessibilityLabel={`Open ${doc.title}`}>
      <View style={styles.thumb}>
        {doc.kind === 'image' ? (
          <Image
            source={{ uri: doc.uri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            recyclingKey={doc.id}
            transition={120}
          />
        ) : doc.kind === 'video' ? (
          <View style={styles.video}>
            <Text style={styles.play}>▶</Text>
            <Text style={styles.videoLabel}>Video</Text>
          </View>
        ) : (
          <View style={styles.video}>
            <Text style={styles.fileBadge}>{fileBadge(doc.fileName)}</Text>
            <Text style={styles.videoLabel}>File</Text>
          </View>
        )}
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {doc.title}
      </Text>
      <Text style={styles.folder} numberOfLines={1}>
        {folderName}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {formatSize(doc.size)} · {formatDate(doc.addedAt)}
      </Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 10,
    borderRadius: 18,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  thumb: {
    height: 118,
    borderRadius: 12,
    backgroundColor: C.cardAlt,
    overflow: 'hidden',
  },
  video: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    color: C.accent,
    fontSize: 28,
    fontWeight: '700',
  },
  videoLabel: {
    color: C.muted,
    fontSize: 12,
    marginTop: 4,
  },
  fileBadge: {
    color: C.accent,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: C.text,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 10,
  },
  folder: {
    color: C.accent,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },
  meta: {
    color: C.muted,
    fontSize: 12,
    marginTop: 2,
  },
});

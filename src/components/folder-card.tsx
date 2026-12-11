import { Alert, StyleSheet, Text, View } from 'react-native';
import type { DocFolder } from '../lib/store';
import { C, folderColor } from '../theme';
import { FolderTile } from './folder-tile';
import { Tap } from './tap';

/** Large folder card for the home grid: coloured tile, name and item count. */
export function FolderCard({
  folder,
  count,
  onOpen,
  onDelete,
}: {
  folder: DocFolder;
  count: number;
  onOpen: (id: string) => void;
  onDelete?: (id: string) => void;
}) {
  const color = folderColor(folder);

  const confirmDelete = () => {
    if (!onDelete) return;
    Alert.alert(`Delete “${folder.name}”?`, 'Documents inside move to Other.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(folder.id) },
    ]);
  };

  return (
    <Tap
      onPress={() => onOpen(folder.id)}
      style={styles.card}
      accessibilityLabel={`Open ${folder.name}`}>
      <View style={styles.topRow}>
        <FolderTile color={color} />
        {onDelete ? (
          <Tap
            onPress={confirmDelete}
            hitSlop={12}
            style={styles.menuButton}
            accessibilityLabel={`Delete ${folder.name}`}>
            <Text style={styles.menu}>⋯</Text>
          </Tap>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {folder.name}
        </Text>
        <Text style={styles.count} numberOfLines={1}>
          {count} {count === 1 ? 'item' : 'items'}
        </Text>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 16,
    borderRadius: 22,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  menuButton: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  menu: {
    color: C.muted,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 24,
  },
  body: {
    marginTop: 14,
  },
  name: {
    color: C.text,
    fontSize: 18,
    fontWeight: '700',
  },
  count: {
    color: C.muted,
    fontSize: 13,
    marginTop: 3,
  },
});

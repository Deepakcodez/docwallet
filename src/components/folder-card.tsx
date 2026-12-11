import { MenuView } from '@expo/ui/community/menu';
import { Alert, StyleSheet, Text, View } from 'react-native';
import type { DocFolder } from '../lib/store';
import { C, folderColor } from '../theme';
import { FolderTile } from './folder-tile';
import { Tap } from './tap';

/** Large folder card for the home grid: coloured tile, name and item count. */
export function FolderCard({
  folder,
  count,
  shaded,
  onOpen,
  onDelete,
}: {
  folder: DocFolder;
  count: number;
  /** Slightly different surface, used for the virtual “All documents” card. */
  shaded?: boolean;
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
      style={[styles.card, shaded && styles.cardShaded]}
      accessibilityLabel={`Open ${folder.name}`}>
      <View style={styles.topRow}>
        <FolderTile color={color} />
        {onDelete ? (
          <MenuView
            colorScheme="dark"
            actions={[
              { id: 'open', title: 'Open folder' },
              { id: 'delete', title: 'Delete folder', attributes: { destructive: true } },
            ]}
            onPressAction={(event) => {
              const action = event.nativeEvent.event;
              if (action === 'open') onOpen(folder.id);
              if (action === 'delete') confirmDelete();
            }}>
            <View style={styles.menuButton} accessibilityLabel={`Options for ${folder.name}`}>
              <Text style={styles.menu}>⋯</Text>
            </View>
          </MenuView>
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
  cardShaded: {
    backgroundColor: C.cardAlt,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  menuButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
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

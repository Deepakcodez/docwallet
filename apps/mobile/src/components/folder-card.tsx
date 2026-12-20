import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { DocFolder } from '../lib/store';
import { C, folderColor } from '../theme';
import { ConfirmModal } from './confirm-modal';
import { FolderTile } from './folder-tile';
import { Icon } from './icon';
import { Menu } from './menu';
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
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <>
      <Tap
        onPress={() => onOpen(folder.id)}
        style={[styles.card, shaded && styles.cardShaded]}
        accessibilityLabel={`Open ${folder.name}`}>
        <View style={styles.topRow}>
          <FolderTile color={color} />
          {onDelete ? (
            <Menu
              triggerStyle={styles.menuButton}
              accessibilityLabel={`Options for ${folder.name}`}
              items={[
                { id: 'open', title: 'Open folder', icon: 'folder' },
                { id: 'delete', title: 'Delete folder', icon: 'bin', destructive: true },
              ]}
              onSelect={(action) => {
                if (action === 'open') onOpen(folder.id);
                if (action === 'delete') setConfirmingDelete(true);
              }}>
              <Icon name="menu" size={20} color={C.muted} />
            </Menu>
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

      {onDelete ? (
        <ConfirmModal
          open={confirmingDelete}
          title={`Delete “${folder.name}”?`}
          message="Documents inside move to Other."
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => {
            setConfirmingDelete(false);
            onDelete(folder.id);
          }}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 16,
    borderRadius: 22,
    experimental_backgroundImage: "linear-gradient(0deg, #3D3D3D  0%,  #2B2B2B 100%)",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderTopWidth: 1,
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

import { router, useLocalSearchParams } from 'expo-router';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddFab } from '@/components/add-fab';
import { DocCard } from '@/components/doc-card';
import { EmptyState } from '@/components/empty-state';
import { FolderTile } from '@/components/folder-tile';
import { Icon } from '@/components/icon';
import { Tap } from '@/components/tap';
import { pairRows } from '@/lib/pair-rows';
import { FALLBACK_FOLDER_ID } from '@/lib/store';
import { ALL, C, folderColor } from '@/theme';
import { useWallet } from '@/wallet/wallet-context';

/** Documents inside one folder (or every document for ALL). */
export default function FolderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const wallet = useWallet();
  const insets = useSafeAreaInsets();

  const isAll = id === ALL;
  const folder = wallet.folders.find((item) => item.id === id);
  const docs = isAll ? wallet.docs : wallet.docs.filter((doc) => doc.folderId === id);
  const stats = isAll
    ? { count: wallet.docs.length, size: wallet.totalSize }
    : wallet.statsOf(id);
  const docRows = pairRows(docs);

  const openDoc = (docId: string) => router.push({ pathname: '/doc/[id]', params: { id: docId } });

  const confirmDeleteFolder = () => {
    if (!folder) return;
    Alert.alert(`Delete “${folder.name}”?`, 'Documents inside move to Other.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          wallet.deleteFolderById(folder.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 , gap : 12}}>
        <Tap onPress={() => router.back()} style={{ height: 50, width: 50, borderRadius: 100 }}>
          <View style={{ padding: 8, backgroundColor: C.card, width: 50, height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 100 }}>
            <Icon name="back" size={20} color={C.text} />
          </View>
        </Tap>
        <Text style={styles.backText}>Documents</Text>

      </View>
      <View style={styles.header}>


        <View style={styles.titleRow}>
          <FolderTile color={isAll ? C.accent : folder ? folderColor(folder) : C.accent} />
          <View style={styles.titleBody}>
            <Text style={styles.title} numberOfLines={1}>
              {isAll ? 'All documents' : (folder?.name ?? 'Folder')}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {`${stats.count} ${stats.count === 1 ? 'item' : 'items'}`}
            </Text>
          </View>
        </View>

        {wallet.error ? (
          <Text style={styles.error} numberOfLines={3}>
            {wallet.error}
          </Text>
        ) : null}

        {!isAll && folder && folder.id !== FALLBACK_FOLDER_ID ? (
          <Tap onPress={confirmDeleteFolder} style={styles.deleteFolder}>
            <Icon name="bin" size={14} color={C.danger} />
            <Text style={styles.deleteFolderText}>Delete folder · documents move to Other</Text>
          </Tap>
        ) : null}
      </View>

      <FlatList
        data={docRows}
        keyExtractor={(row) => row.map((doc) => doc.id).join('-')}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 110 }]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item: row }) => (
          <View style={styles.column}>
            {row.map((doc) => (
              <DocCard
                key={doc.id}
                doc={doc}
                folderName={wallet.folderNameOf(doc.folderId)}
                onPress={(item) => openDoc(item.id)}
              />
            ))}
            {row.length === 1 ? <View style={styles.spacer} /> : null}
          </View>
        )}
        ListEmptyComponent={<EmptyState searching={false} />}
      />

      <AddFab folderId={isAll ? FALLBACK_FOLDER_ID : id} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
  },

  backText: {
    color: C.accent,
    fontSize: 26,
    fontWeight: '600',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  titleBody: {
    flex: 1,
    marginLeft: 14,
  },
  title: {
    color: C.text,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: C.muted,
    fontSize: 14,
    marginTop: 2,
  },
  error: {
    color: C.danger,
    fontSize: 13,
    marginTop: 10,
  },
  deleteFolder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  deleteFolderText: {
    color: C.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 4,
    gap: 12,
  },
  column: {
    flexDirection: 'row',
    gap: 12,
  },
  spacer: {
    flex: 1,
  },
});

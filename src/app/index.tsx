import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AddButtons } from '@/components/add-buttons';
import { DocCard } from '@/components/doc-card';
import { EmptyState } from '@/components/empty-state';
import { FolderCard } from '@/components/folder-card';
import { FolderTile } from '@/components/folder-tile';
import { Tap } from '@/components/tap';
import { pairRows } from '@/lib/pair-rows';
import { FALLBACK_FOLDER_ID, formatSize } from '@/lib/store';
import { ALL, C } from '@/theme';
import { useWallet } from '@/wallet/wallet-context';

/** “My documents”: search, create-folder, All Documents card and the folder grid. */
export default function HomeScreen() {
  const wallet = useWallet();
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState<string | undefined>();

  const searching = query.trim().length > 0;
  const searchResults = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return wallet.docs.filter(
      (doc) =>
        doc.title.toLowerCase().includes(needle) || doc.fileName.toLowerCase().includes(needle),
    );
  }, [wallet.docs, query]);

  const openFolder = (id: string) =>
    router.push({ pathname: '/folder/[id]', params: { id } });
  const openDoc = (id: string) => router.push({ pathname: '/doc/[id]', params: { id } });

  const rows = pairRows(wallet.folders);
  const resultRows = pairRows(searchResults);

  const submitFolder = () => {
    if (!wallet.createFolderByName(draft)) {
      setNotice('Enter a unique folder name.');
      return;
    }
    setDraft('');
    setNotice(undefined);
    setCreating(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>DocWallet</Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {`${wallet.docs.length} ${wallet.docs.length === 1 ? 'document' : 'documents'} · ${formatSize(
            wallet.totalSize,
          )} stored on this device`}
        </Text>

        <View style={styles.searchBox}>
          <Text style={styles.searchGlyph}>⌕</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search documents"
            placeholderTextColor={C.muted}
            style={styles.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query ? (
            <Tap onPress={() => setQuery('')} hitSlop={10}>
              <Text style={styles.clear}>×</Text>
            </Tap>
          ) : null}
        </View>

        {wallet.error ? (
          <Text style={styles.error} numberOfLines={3}>
            {wallet.error}
          </Text>
        ) : null}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {searching ? (
          searchResults.length === 0 ? (
            <EmptyState searching />
          ) : (
            <View style={styles.folderGrid}>
              {resultRows.map((row) => (
                <View key={row.map((doc) => doc.id).join('-')} style={styles.folderRow}>
                  {row.map((doc) => (
                    <DocCard
                      key={doc.id}
                      doc={doc}
                      folderName={wallet.folderNameOf(doc.folderId)}
                      onPress={(item) => openDoc(item.id)}
                    />
                  ))}
                  {row.length === 1 ? <View style={styles.folderSpacer} /> : null}
                </View>
              ))}
            </View>
          )
        ) : (
          <>
            <Tap onPress={() => openFolder(ALL)} style={styles.allCard}>
              <FolderTile color={C.accent} />
              <View style={styles.allBody}>
                <Text style={styles.allTitle}>All documents</Text>
                <Text style={styles.allMeta} numberOfLines={1}>
                  {`${wallet.docs.length} ${wallet.docs.length === 1 ? 'item' : 'items'}`}
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Tap>

            <AddButtons folderId={FALLBACK_FOLDER_ID} />

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Folders</Text>
              <Tap
                onPress={() => {
                  setCreating((value) => !value);
                  setNotice(undefined);
                }}>
                <Text style={styles.newFolder}>{creating ? 'Cancel' : '+ New folder'}</Text>
              </Tap>
            </View>

            {creating ? (
              <View style={styles.createRow}>
                <TextInput
                  value={draft}
                  onChangeText={(text) => {
                    setDraft(text);
                    setNotice(undefined);
                  }}
                  placeholder="Folder name"
                  placeholderTextColor={C.muted}
                  style={styles.createInput}
                  autoFocus
                  onSubmitEditing={submitFolder}
                  returnKeyType="done"
                />
                <Tap
                  onPress={submitFolder}
                  rippleColor="rgba(0, 0, 0, 0.18)"
                  style={styles.createButton}>
                  <Text style={styles.createButtonText}>Create</Text>
                </Tap>
              </View>
            ) : null}
            {notice ? (
              <Text style={styles.notice} numberOfLines={1}>
                {notice}
              </Text>
            ) : null}

            <View style={styles.folderGrid}>
              {rows.map((row) => (
                <View key={row.map((folder) => folder.id).join('-')} style={styles.folderRow}>
                  {row.map((folder) => {
                    const stats = wallet.statsOf(folder.id);
                    return (
                      <FolderCard
                        key={folder.id}
                        folder={folder}
                        count={stats.count}
                        onOpen={openFolder}
                        onDelete={
                          folder.id === FALLBACK_FOLDER_ID ? undefined : wallet.deleteFolderById
                        }
                      />
                    );
                  })}
                  {row.length === 1 ? <View style={styles.folderSpacer} /> : null}
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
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
    paddingTop: 8,
    paddingBottom: 4,
  },
  title: {
    color: C.text,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  subtitle: {
    color: C.muted,
    fontSize: 14,
    marginTop: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  searchGlyph: {
    color: C.muted,
    fontSize: 20,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    color: C.text,
    fontSize: 15,
  },
  clear: {
    color: C.muted,
    fontSize: 20,
    paddingLeft: 8,
  },
  error: {
    color: C.danger,
    fontSize: 13,
    marginTop: 10,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 48,
  },
  allCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    overflow: 'hidden',
  },
  allBody: {
    flex: 1,
    marginLeft: 14,
  },
  allTitle: {
    color: C.text,
    fontSize: 19,
    fontWeight: '700',
  },
  allMeta: {
    color: C.muted,
    fontSize: 13,
    marginTop: 3,
  },
  chevron: {
    color: C.muted,
    fontSize: 24,
    marginLeft: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: {
    color: C.text,
    fontSize: 18,
    fontWeight: '700',
  },
  newFolder: {
    color: C.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  createRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  createInput: {
    flex: 1,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    color: C.text,
    fontSize: 14,
  },
  createButton: {
    paddingHorizontal: 20,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: C.accent,
    overflow: 'hidden',
  },
  createButtonText: {
    color: C.accentText,
    fontSize: 14,
    fontWeight: '700',
  },
  notice: {
    color: C.danger,
    fontSize: 12,
    marginTop: -6,
    marginBottom: 10,
  },
  folderGrid: {
    gap: 12,
  },
  folderRow: {
    flexDirection: 'row',
    gap: 12,
  },
  folderSpacer: {
    flex: 1,
  },
});

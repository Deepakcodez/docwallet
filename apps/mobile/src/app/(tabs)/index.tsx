import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProgressiveBlurView } from '@sbaiahmed1/react-native-blur';

import { DocCard } from '@/components/doc-card';
import { EmptyState } from '@/components/empty-state';
import { FolderCard } from '@/components/folder-card';
import { Icon } from '@/components/icon';
import { Tap } from '@/components/tap';
import { pairRows } from '@/lib/pair-rows';
import { FALLBACK_FOLDER_ID } from '@/lib/store';
import { ALL, C } from '@/theme';
import { useWallet } from '@/wallet/wallet-context';

/** “My documents”: search, create-folder, All Documents card and the folder grid. */
export default function HomeScreen() {
  const wallet = useWallet();
  const insets = useSafeAreaInsets();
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

  // “All documents” is a virtual folder rendered as the first card, with a
  // slightly different surface shade instead of a separate full-width card.
  const allFolder = { id: ALL, name: 'All documents', builtIn: true, createdAt: -1 };
  // Family folders live in the Family tab; the home grid shows personal folders.
  const rows = pairRows([allFolder, ...wallet.folders.filter((folder) => !folder.members?.length)]);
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
      <View style={{
        height: 300,
        width: 300,
        backgroundColor: C.accent,
        position: "absolute",
        borderRadius: 100,
        top: "-10%",
        left: "6%",

        filter: "blur(150px)",
        opacity: 0.5,
      }}></View>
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
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Folders</Text>
              <Tap
                onPress={() => {
                  setCreating((value) => !value);
                  setNotice(undefined);
                }}
                style={{ backgroundColor: C.card, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text style={styles.newFolder}>{creating ? 'Cancel' : 'New folder'}</Text>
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
                    const isAll = folder.id === ALL;
                    const count = isAll ? wallet.docs.length : wallet.statsOf(folder.id).count;
                    return (
                      <FolderCard
                        key={folder.id}
                        folder={folder}
                        count={count}
                        shaded={isAll}
                        onOpen={openFolder}
                        onDelete={
                          isAll || folder.id === FALLBACK_FOLDER_ID
                            ? undefined
                            : wallet.deleteFolderById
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

      <ProgressiveBlurView
        blurType="dark"
        blurAmount={38}
        direction="blurredTopClearBottom"
        startOffset={0.0}
        style={[styles.header, { paddingTop: insets.top + 8 }]}
        pointerEvents="box-none">
        <View pointerEvents="box-none">
          <Text style={styles.title}>DocWallet</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {`${wallet.docs.length} ${wallet.docs.length === 1 ? 'document' : 'documents'} · stored on this device`}
          </Text>

          <View style={styles.searchBox}>
            <Icon name="search" size={18} color={C.muted} />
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
                <Icon name="add" size={14} color={C.muted} style={styles.clearIcon} />
              </Tap>
            ) : null}
          </View>

          {wallet.error ? (
            <Text style={styles.error} numberOfLines={3}>
              {wallet.error}
            </Text>
          ) : null}
        </View>
      </ProgressiveBlurView>

      {/* <AddFab folderId={FALLBACK_FOLDER_ID} /> */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 20,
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
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    color: C.text,
    fontSize: 15,

  },
  clearIcon: {
    transform: [{ rotate: '45deg' }],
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
    paddingTop: 158,
    paddingBottom: 120,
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
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderTopWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    color: C.text,
    fontSize: 14,
  },
  createButton: {
    paddingHorizontal: 20,
    justifyContent: 'center',
    paddingBottom: 1.5,
    borderRadius: 999,
    backgroundColor: C.accent,
    experimental_backgroundImage: `linear-gradient(0deg, ${C.accent} 0%, ${C.accentD} 100%)`,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderTopWidth: 1.5,
    borderColor: C.accent,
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

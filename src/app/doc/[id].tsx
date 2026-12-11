import { MenuView } from '@expo/ui/community/menu';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Tap } from '@/components/tap';
import { previewDocument, saveDocument, shareDocument } from '@/lib/export';
import { fileBadge, formatDate, formatSize } from '@/lib/store';
import { C } from '@/theme';
import { useWallet } from '@/wallet/wallet-context';

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** One document: preview, rename, move to folder, share/export, delete the private copy. */
export default function DocDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const wallet = useWallet();
  const doc = wallet.docs.find((item) => item.id === id);
  const [draft, setDraft] = useState(doc?.title ?? '');
  const [busyAction, setBusyAction] = useState<string | undefined>();
  const [message, setMessage] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();

  if (!doc) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.missing}>
          <Tap onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>‹  Back</Text>
          </Tap>
          <Text style={styles.missingText}>This document is no longer in your wallet.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const run = async (action: string, task: () => Promise<string | undefined>) => {
    if (busyAction) return;
    setBusyAction(action);
    setError(undefined);
    setMessage(undefined);
    try {
      const result = await task();
      if (result) setMessage(result);
    } catch (e) {
      setError(messageOf(e, 'Something went wrong.'));
    } finally {
      setBusyAction(undefined);
    }
  };

  const onShare = () =>
    run('share', async () => {
      await shareDocument(doc);
      return undefined;
    });

  const onSave = () =>
    run('save', async () => {
      const result = await saveDocument(doc);
      return result === 'cancelled' ? 'Save cancelled.' : 'Saved to the folder you picked.';
    });

  const onPreview = () =>
    run('preview', async () => {
      await previewDocument(doc);
      return undefined;
    });

  const onDelete = () => {
    Alert.alert(`Delete “${doc.title}”?`, 'The private copy on this device will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          wallet.deleteDoc(doc);
          router.back();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Tap onPress={() => router.back()} style={{ height: 50, width: 50, borderRadius: 100 }}>
            <View style={{ padding: 8, backgroundColor: C.card, width: 50, height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 100 }}>
              <Image
                source={require('../../../assets/images/back.png')}
                style={{ height: 20, width: 20 }}
                contentFit='contain'
              />
            </View>
          </Tap>

        </View>

        <Tap
          onPress={doc.kind === 'image' ? undefined : onPreview}
          disabled={doc.kind === 'image'}
          style={styles.preview}>
          {doc.kind === 'image' ? (
            <Image
              source={{ uri: doc.uri }}
              style={StyleSheet.absoluteFill}
              contentFit="contain"
              recyclingKey={doc.id}
            />
          ) : doc.kind === 'video' ? (
            <View style={styles.video}>
              <Text style={styles.play}>▶</Text>
              <Text style={styles.videoLabel}>Tap to play video</Text>
            </View>
          ) : (
            <View style={styles.video}>
              <Text style={styles.fileBadge}>{fileBadge(doc.fileName)}</Text>
              <Text style={styles.videoLabel}>Tap to preview file</Text>
            </View>
          )}
        </Tap>

        <Text style={styles.label}>NAME</Text>
        <TextInput
          key={doc.id}
          defaultValue={doc.title}
          onChangeText={setDraft}
          placeholder="Document name"
          placeholderTextColor={C.muted}
          style={styles.input}
        />
        <Tap
          onPress={() => wallet.renameDocById(doc.id, draft)}
          rippleColor="rgba(0, 0, 0, 0.18)"
          style={styles.primary}>
          <Text style={styles.primaryText}>Save name</Text>
        </Tap>

        <View style={styles.actions}>
          <Tap onPress={() => void onShare()} style={[styles.action, styles.actionLeft]}>
            <Text style={styles.actionText} numberOfLines={1}>
              {busyAction === 'share' ? 'Sharing…' : 'Share'}
            </Text>
          </Tap>
          <Tap onPress={() => void onSave()} style={[styles.action, styles.actionRight]}>
            <Text style={styles.actionText} numberOfLines={1}>
              {busyAction === 'save' ? 'Saving…' : 'Save a copy'}
            </Text>
          </Tap>
        </View>

        {
          error ? (
            <Text style={styles.error} numberOfLines={3}>
              {error}
            </Text>
          ) : null
        }
        {
          message ? (
            <Text style={styles.message} numberOfLines={2}>
              {message}
            </Text>
          ) : null
        }

        <Text style={styles.label}>FOLDER</Text>
        <MenuView
          colorScheme="dark"
          style={styles.moveToWrapper}
          actions={wallet.folders.map((folder) => ({
            id: folder.id,
            title: folder.name,
            state: folder.id === doc.folderId ? 'on' : 'off',
          }))}
          onPressAction={(event) => wallet.moveDocById(doc.id, event.nativeEvent.event)}>
          <View style={styles.moveTo}>
            <View style={styles.moveToIcon}>
              <Text style={styles.moveToIconText}>📁</Text>
            </View>
            <View style={styles.moveToBody}>
              <Text style={styles.moveToTitle}>Move to</Text>
              <Text style={styles.moveToValue} numberOfLines={1}>
                {wallet.folderNameOf(doc.folderId)}
              </Text>
            </View>
            <Text style={styles.moveToChevron}>›</Text>
          </View>
        </MenuView>

        <Text style={styles.meta} numberOfLines={1}>
          {doc.width > 0 && doc.height > 0
            ? `${formatSize(doc.size)} · ${doc.width}×${doc.height} · ${doc.mimeType}`
            : `${formatSize(doc.size)} · ${doc.mimeType}`}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          Added {formatDate(doc.addedAt)} · Stored privately in DocWallet
        </Text>
        <Text style={styles.fileName} numberOfLines={1}>
          {doc.fileName}
        </Text>

        <Tap onPress={onDelete} style={styles.delete}>
          <Text style={styles.deleteText}>Delete copy</Text>
        </Tap>
      </ScrollView >
    </SafeAreaView >
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  back: {
    paddingVertical: 8,
  },
  backText: {
    color: C.accent,
    fontSize: 16,
    fontWeight: '600',
  },
  preview: {
    height: 320,
    marginTop: 8,
    marginBottom: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    overflow: 'hidden',
  },
  video: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    color: C.accent,
    fontSize: 36,
    fontWeight: '700',
  },
  videoLabel: {
    color: C.muted,
    fontSize: 14,
    marginTop: 8,
  },
  fileBadge: {
    color: C.accent,
    fontSize: 42,
    fontWeight: '800',
    letterSpacing: 2,
  },
  label: {
    color: C.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  input: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    color: C.text,
    fontSize: 15,
    marginBottom: 10,
  },
  primary: {
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 999,
    backgroundColor: C.accent,
    marginBottom: 16,
    overflow: 'hidden',
  },
  primaryText: {
    color: C.accentText,
    fontSize: 15,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    overflow: 'hidden',
  },
  actionLeft: {},
  actionRight: {},
  actionText: {
    color: C.text,
    fontSize: 15,
    fontWeight: '600',
  },
  error: {
    color: C.danger,
    fontSize: 13,
    marginBottom: 10,
  },
  message: {
    color: C.muted,
    fontSize: 13,
    marginBottom: 10,
  },
  moveToWrapper: {
    alignSelf: 'stretch',
    marginBottom: 16,
  },
  moveTo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    overflow: 'hidden',
  },
  moveToIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.cardAlt,
  },
  moveToIconText: {
    fontSize: 17,
  },
  moveToBody: {
    flex: 1,
    marginLeft: 12,
  },
  moveToTitle: {
    color: C.text,
    fontSize: 15,
    fontWeight: '700',
  },
  moveToValue: {
    color: C.muted,
    fontSize: 12,
    marginTop: 2,
  },
  moveToChevron: {
    color: C.muted,
    fontSize: 22,
    marginLeft: 8,
  },
  meta: {
    color: C.muted,
    fontSize: 13,
    marginBottom: 2,
  },
  fileName: {
    color: C.muted,
    fontSize: 12,
    marginTop: 2,
    marginBottom: 24,
  },
  delete: {
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 999,
    backgroundColor: C.danger,
    overflow: 'hidden',
  },
  deleteText: {
    color: C.card,
    fontSize: 15,
    fontWeight: '600',
  },
  missing: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  missingText: {
    color: C.muted,
    fontSize: 15,
    marginTop: 24,
  },
});

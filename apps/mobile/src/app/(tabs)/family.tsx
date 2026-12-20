import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmModal } from '@/components/confirm-modal';
import { FolderTile } from '@/components/folder-tile';
import { Icon } from '@/components/icon';
import { Menu } from '@/components/menu';
import { Tap } from '@/components/tap';
import type { FamilyMemberInput } from '@/lib/store';
import { C, folderColor } from '@/theme';
import { useWallet } from '@/wallet/wallet-context';

/**
 * Family tab: create folders shared with family members and open them like
 * any other folder. Everything stays on this device; members are labels.
 */
export default function FamilyScreen() {
  const wallet = useWallet();
  const [creating, setCreating] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [members, setMembers] = useState<FamilyMemberInput[]>([]);
  const [memberName, setMemberName] = useState('');
  const [relation, setRelation] = useState('');
  const [notice, setNotice] = useState<string | undefined>();
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);

  const familyFolders = wallet.folders.filter(
    (folder) => folder.members && folder.members.length > 0,
  );

  const reset = () => {
    setFolderName('');
    setMembers([]);
    setMemberName('');
    setRelation('');
    setNotice(undefined);
  };

  const addMember = () => {
    const name = memberName.trim();
    if (!name) {
      setNotice('Enter a member name.');
      return;
    }
    if (members.some((member) => member.name.toLowerCase() === name.toLowerCase())) {
      setNotice('That member is already in the list.');
      return;
    }
    setMembers([...members, { name, relation: relation.trim() || undefined }]);
    setMemberName('');
    setRelation('');
    setNotice(undefined);
  };

  const removeMember = (index: number) => {
    setMembers(members.filter((_, memberIndex) => memberIndex !== index));
  };

  const create = () => {
    if (!folderName.trim()) {
      setNotice('Enter a folder name.');
      return;
    }
    if (members.length === 0) {
      setNotice('Add at least one family member.');
      return;
    }
    if (!wallet.createFamilyFolder(folderName, members)) {
      setNotice('Enter a unique folder name.');
      return;
    }
    reset();
    setCreating(false);
  };

  const openFolder = (id: string) =>
    router.push({ pathname: '/folder/[id]', params: { id } });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Family</Text>
        <Text style={styles.subtitle}>Folders shared with the people you trust</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Family folders</Text>
          <Tap
            onPress={() => {
              setCreating((value) => !value);
              setNotice(undefined);
            }}
            style={styles.newButton}>
            <Text style={styles.newButtonText}>{creating ? 'Cancel' : 'New folder'}</Text>
          </Tap>
        </View>

        {creating ? (
          <View style={styles.form}>
            <TextInput
              value={folderName}
              onChangeText={(text) => {
                setFolderName(text);
                setNotice(undefined);
              }}
              placeholder="Folder name (e.g. Shared documents)"
              placeholderTextColor={C.muted}
              style={styles.input}
              autoFocus
            />

            {members.length > 0 ? (
              <View style={styles.chips}>
                {members.map((member, index) => (
                  <Tap
                    key={member.name}
                    onPress={() => removeMember(index)}
                    style={styles.chip}>
                    <Text style={styles.chipText}>
                      {member.name}
                      {member.relation ? ` · ${member.relation}` : ''}
                    </Text>
                    <Icon name="add" size={11} color={C.text} style={styles.chipRemove} />
                  </Tap>
                ))}
              </View>
            ) : null}

            <View style={styles.memberRow}>
              <TextInput
                value={memberName}
                onChangeText={(text) => {
                  setMemberName(text);
                  setNotice(undefined);
                }}
                placeholder="Member name"
                placeholderTextColor={C.muted}
                style={[styles.input, styles.memberInput]}
                onSubmitEditing={addMember}
                returnKeyType="done"
              />
              <TextInput
                value={relation}
                onChangeText={setRelation}
                placeholder="Relation"
                placeholderTextColor={C.muted}
                style={[styles.input, styles.relationInput]}
                onSubmitEditing={addMember}
                returnKeyType="done"
              />
              <Tap onPress={addMember} style={styles.addButton}>
                <Text style={styles.addButtonText}>Add</Text>
              </Tap>
            </View>

            {notice ? <Text style={styles.notice}>{notice}</Text> : null}

            <Tap
              onPress={create}
              rippleColor="rgba(0, 0, 0, 0.18)"
              style={styles.primary}>
              <Text style={styles.primaryText}>Create family folder</Text>
            </Tap>
          </View>
        ) : null}

        {familyFolders.length === 0 ? (
          <View style={styles.empty}>
            <Icon name="family" size={42} color={C.muted} frame="square" />
            <Text style={styles.emptyTitle}>No family folders yet</Text>
            <Text style={styles.emptyBody}>
              Create a folder and add the family members it belongs to.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {familyFolders.map((folder) => {
              const count = wallet.statsOf(folder.id).count;
              const memberCount = folder.members?.length ?? 0;
              return (
                <Tap
                  key={folder.id}
                  onPress={() => openFolder(folder.id)}
                  style={styles.card}
                  accessibilityLabel={`Open ${folder.name}`}>
                  <View style={styles.cardTop}>
                    <FolderTile color={folderColor(folder)} />
                    <View style={styles.cardBody}>
                      <Text style={styles.cardName} numberOfLines={1}>
                        {folder.name}
                      </Text>
                      <Text style={styles.cardMeta} numberOfLines={1}>
                        {`${memberCount} ${memberCount === 1 ? 'member' : 'members'} · ${count} ${
                          count === 1 ? 'item' : 'items'
                        }`}
                      </Text>
                    </View>
                    <Menu
                      triggerStyle={styles.menuButton}
                      accessibilityLabel={`Options for ${folder.name}`}
                      items={[
                        { id: 'open', title: 'Open folder', icon: 'folder' },
                        { id: 'delete', title: 'Delete folder', icon: 'bin', destructive: true },
                      ]}
                      onSelect={(action) => {
                        if (action === 'open') openFolder(folder.id);
                        if (action === 'delete')
                          setPendingDelete({ id: folder.id, name: folder.name });
                      }}>
                      <Icon name="menu" size={20} color={C.muted} />
                    </Menu>
                  </View>
                  <View style={styles.chips}>
                    {folder.members?.map((member) => (
                      <View key={member.id} style={styles.chip}>
                        <Text style={styles.chipText}>
                          {member.name}
                          {member.relation ? ` · ${member.relation}` : ''}
                        </Text>
                      </View>
                    ))}
                  </View>
                </Tap>
              );
            })}
          </View>
        )}

        <Text style={styles.footnote}>
          Family folders stay on this device. Members are labels that organize who each folder
          belongs to; nothing is sent over the network.
        </Text>
      </ScrollView>

      <ConfirmModal
        open={pendingDelete !== null}
        title={pendingDelete ? `Delete “${pendingDelete.name}”?` : 'Delete folder?'}
        message="Documents inside move to Other."
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) wallet.deleteFolderById(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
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
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 120,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 12,
  },
  sectionTitle: {
    color: C.text,
    fontSize: 18,
    fontWeight: '700',
  },
  newButton: {
    backgroundColor: C.card,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newButtonText: {
    color: C.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  form: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    padding: 14,
    gap: 10,
    marginBottom: 16,
  },
  input: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bg,
    color: C.text,
    fontSize: 14,
  },
  memberRow: {
    flexDirection: 'row',
    gap: 8,
  },
  memberInput: {
    flex: 1,
  },
  relationInput: {
    width: 96,
  },
  addButton: {
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: C.cardAlt,
    overflow: 'hidden',
  },
  addButtonText: {
    color: C.text,
    fontSize: 14,
    fontWeight: '700',
  },
  notice: {
    color: C.danger,
    fontSize: 12,
  },
  primary: {
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 999,
    backgroundColor: C.accent,
    overflow: 'hidden',
  },
  primaryText: {
    color: C.accentText,
    fontSize: 15,
    fontWeight: '700',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  emptyTitle: {
    color: C.text,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 12,
  },
  emptyBody: {
    color: C.muted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  list: {
    gap: 12,
  },
  card: {
    padding: 16,
    borderRadius: 22,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardBody: {
    flex: 1,
  },
  cardName: {
    color: C.text,
    fontSize: 17,
    fontWeight: '700',
  },
  cardMeta: {
    color: C.muted,
    fontSize: 13,
    marginTop: 3,
  },
  menuButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: C.cardAlt,
    overflow: 'hidden',
  },
  chipText: {
    color: C.text,
    fontSize: 12,
    fontWeight: '600',
  },
  chipRemove: {
    transform: [{ rotate: '45deg' }],
  },
  footnote: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 24,
    textAlign: 'center',
  },
});

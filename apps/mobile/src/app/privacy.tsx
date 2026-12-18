import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Tap } from '@/components/tap';
import { C } from '@/theme';

const SECTIONS = [
  {
    title: 'Your documents stay on your device',
    body: 'DocWallet copies the documents you add into its private storage on this device. Nothing is uploaded to a server, and there is no account or cloud sync.',
  },
  {
    title: 'No tracking, no ads',
    body: 'The app does not collect analytics, advertising identifiers or usage data, and it does not share your files with anyone.',
  },
  {
    title: 'Permissions',
    body: 'Photo library and camera access are only used when you choose to add a document. Files you pick are read only for the import you requested.',
  },
  {
    title: 'The passcode lock',
    body: 'Your passcode is never stored in plain text: only a salted hash is kept in the operating system’s secure storage. It protects the app screen; the files themselves remain in the app’s private folder on this device.',
  },
  {
    title: 'Deleting data',
    body: 'Deleting a document removes its private copy. Uninstalling DocWallet removes the app’s stored files and the saved passcode from this device.',
  },
] as const;

/** Static privacy policy: local-first, no data collection. */
export default function PrivacyScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Tap onPress={() => router.back()} style={styles.backButton}>
          <View style={styles.backCircle}>
            <Icon name="back" size={20} color={C.text} />
          </View>
        </Tap>
        <Text style={styles.headerTitle}>Privacy policy</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>DocWallet is a private, offline document wallet.</Text>
        {SECTIONS.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.sectionBody}>{section.body}</Text>
          </View>
        ))}
        <Text style={styles.footer}>Last updated: December 2026</Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  backButton: {
    height: 50,
    width: 50,
    borderRadius: 100,
  },
  backCircle: {
    padding: 8,
    backgroundColor: C.card,
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 100,
  },
  headerTitle: {
    color: C.text,
    fontSize: 20,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 60,
  },
  intro: {
    color: C.text,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 8,
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    color: C.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  sectionBody: {
    color: C.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  footer: {
    color: C.muted,
    fontSize: 12,
    marginTop: 32,
  },
});

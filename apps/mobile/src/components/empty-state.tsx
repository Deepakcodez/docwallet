import { StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import { Icon } from './icon';

export function EmptyState({ searching }: { searching: boolean }) {
  return (
    <View style={styles.root}>
      <Icon name="folder" size={44} color={C.muted} frame="square" />
      <Text style={styles.title}>{searching ? 'No matches' : 'No documents yet'}</Text>
      <Text style={styles.body}>
        {searching
          ? 'Try a different search.'
          : 'Add photos, videos or any file from your device and DocWallet keeps a private copy on this device.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: 24,
  },
  title: {
    color: C.text,
    fontSize: 18,
    fontWeight: '600',
    marginTop: 14,
  },
  body: {
    color: C.muted,
    fontSize: 14,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 20,
  },
});

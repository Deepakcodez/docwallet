import { StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import { useWallet } from '../wallet/wallet-context';
import { Tap } from './tap';

/** Gallery, camera and file-explorer import buttons. Imports land in `folderId`. */
export function AddButtons({ folderId }: { folderId: string }) {
  const wallet = useWallet();
  return (
    <View style={styles.wrap}>
      <Tap
        onPress={() => wallet.addFromGallery(folderId)}
        disabled={wallet.busy}
        rippleColor="rgba(0, 0, 0, 0.18)"
        style={[styles.button, styles.primary]}>
        <Text style={styles.primaryText} numberOfLines={1}>
          {wallet.busy ? 'Saving…' : '+  From gallery'}
        </Text>
      </Tap>
      <View style={styles.row}>
        <Tap
          onPress={() => wallet.addFromCamera(folderId)}
          disabled={wallet.busy}
          style={[styles.button, styles.secondary]}>
          <Text style={styles.secondaryText} numberOfLines={1}>
            Camera
          </Text>
        </Tap>
        <Tap
          onPress={() => wallet.addFromFiles(folderId)}
          disabled={wallet.busy}
          style={[styles.button, styles.secondary]}>
          <Text style={styles.secondaryText} numberOfLines={1}>
            Browse files
          </Text>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 14,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 999,
    overflow: 'hidden',
  },
  primary: {
    backgroundColor: C.accent,
  },
  primaryText: {
    color: C.accentText,
    fontSize: 15,
    fontWeight: '700',
  },
  secondary: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  secondaryText: {
    color: C.text,
    fontSize: 15,
    fontWeight: '600',
  },
});

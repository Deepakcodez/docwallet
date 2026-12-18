import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { useWallet } from '../wallet/wallet-context';
import { Fab } from './fab';
import { Icon, type IconName } from './icon';
import { Sheet } from './sheet';
import { Tap } from './tap';

/**
 * Floating add button + a bottom sheet with the import sources. The FAB floats
 * above the screen content; the sheet is plain React Native inside the native
 * bottom sheet.
 */
export function AddFab({ folderId }: { folderId: string }) {
  const wallet = useWallet();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  const choose = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <>
      <View pointerEvents="box-none" style={[styles.anchor, { bottom: insets.bottom + 100 }]}>
        <Fab onPress={() => setOpen(true)} disabled={wallet.busy} />
      </View>

      <Sheet open={open} onClose={() => setOpen(false)}>
        <Text style={styles.title}>Add documents</Text>
        <Text style={styles.subtitle}>A private copy is saved on this device.</Text>

        <View style={styles.actions}>
          <SheetButton
            icon="image"
            label="Photo or video"
            onPress={() => choose(() => wallet.addFromGallery(folderId))}
          />
          <SheetButton
            icon="camera"
            label="Camera"
            onPress={() => choose(() => wallet.addFromCamera(folderId))}
          />
          <SheetButton
            icon="browse-folder"
            label="Browse files"
            onPress={() => choose(() => wallet.addFromFiles(folderId))}
          />
        </View>

        <Tap onPress={() => setOpen(false)} style={styles.cancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Tap>
      </Sheet>
    </>
  );
}

function SheetButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Tap onPress={onPress} style={styles.button} accessibilityLabel={label}>
      <Icon name={icon} size={18} color={C.text} />
      <Text style={styles.buttonText}>{label}</Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    right: 20,
  },
  title: {
    color: C.text,
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    color: C.muted,
    fontSize: 13,
    marginTop: 4,
  },
  actions: {
    gap: 10,
    marginTop: 16,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardAlt,
  },
  buttonText: {
    color: C.text,
    fontSize: 15,
    fontWeight: '600',
  },
  cancel: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 4,
  },
  cancelText: {
    color: C.muted,
    fontSize: 15,
    fontWeight: '600',
  },
});

import { BottomSheet, Button, Column, Text } from '@expo/ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { useWallet } from '../wallet/wallet-context';
import { Fab } from './fab';

/**
 * Floating add button + the platform's native modal bottom sheet with the
 * import sources. The FAB floats above the screen content; the sheet content
 * is made of native @expo/ui primitives.
 */
export function AddFab({ folderId }: { folderId: string }) {
  const wallet = useWallet();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);
  const choose = (action: () => void) => {
    close();
    action();
  };

  return (
    <>
      <View
        pointerEvents="box-none"
        style={[styles.anchor, { bottom: insets.bottom + 20 }]}>
        <Fab onPress={() => setOpen(true)} disabled={wallet.busy} />
      </View>

      <BottomSheet
        isPresented={open}
        onDismiss={close}
        containerColor={C.card}
        contentColor={C.text}
        contentPadding={{ top: 8, bottom: 16, left: 18, right: 18 }}>
        <Column spacing={10}>
          <Text textStyle={{ color: C.text, fontSize: 20, fontWeight: '800' }}>
            Add documents
          </Text>
          <Text textStyle={{ color: C.muted, fontSize: 13 }}>
            A private copy is saved on this device.
          </Text>
          <Button
            label="Photo or video"
            variant="outlined"
            onPress={() => choose(() => wallet.addFromGallery(folderId))}
          />
          <Button
            label="Camera"
            variant="outlined"
            onPress={() => choose(() => wallet.addFromCamera(folderId))}
          />
          <Button
            label="Browse files"
            variant="outlined"
            onPress={() => choose(() => wallet.addFromFiles(folderId))}
          />
          <Button label="Cancel" variant="text" onPress={close} />
        </Column>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    right: 20,
  },
});

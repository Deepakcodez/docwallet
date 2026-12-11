import { BottomSheet, Button, Column, Text } from '@expo/ui';
import { useState } from 'react';
import { StyleSheet, Text as RNText, View } from 'react-native';
import { C } from '../theme';
import { useWallet } from '../wallet/wallet-context';
import { Tap } from './tap';

/**
 * One “Add documents” pill that opens the platform's native modal bottom
 * sheet (Jetpack Compose on Android, SwiftUI on iOS) with the import sources.
 * The sheet content is made of native @expo/ui primitives.
 */
export function AddButtons({ folderId }: { folderId: string }) {
  const wallet = useWallet();
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);
  const choose = (action: () => void) => {
    close();
    action();
  };

  return (
    <View style={styles.wrap}>
      <Tap
        onPress={() => setOpen(true)}
        disabled={wallet.busy}
        rippleColor="rgba(0, 0, 0, 0.18)"
        style={styles.button}>
        <RNText style={styles.buttonText} numberOfLines={1}>
          {wallet.busy ? 'Saving…' : '+  Add documents'}
        </RNText>
      </Tap>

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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 14,
  },
  button: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: C.accent,
    overflow: 'hidden',
  },
  buttonText: {
    color: C.accentText,
    fontSize: 15,
    fontWeight: '700',
  },
});

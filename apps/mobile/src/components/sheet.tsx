import { ModalBottomSheet } from '@swmansion/react-native-bottom-sheet';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { Icon, type IconName } from './icon';
import { Tap } from './tap';

/**
 * Themed modal bottom sheet. The sheet is the native bottom sheet from
 * @swmansion/react-native-bottom-sheet; everything inside is plain React Native.
 * Controlled with `open`: index 0 is closed, index 1 is the content-sized detent.
 */
export function Sheet({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <ModalBottomSheet
      lazy
      index={open ? 1 : 0}
      onIndexChange={(index) => {
        if (index === 0) onClose();
      }}
      detents={[0, 'content']}
      scrimColor="rgba(0, 0, 0, 0.6)"
      surface={<View style={[StyleSheet.absoluteFill, { backgroundColor: C.card }]} />}
      surfaceStyle={styles.surface}>
      <View style={[styles.content, { paddingBottom: insets.bottom + 18 }]}>
        <View style={styles.handle} />
        {children}
      </View>
    </ModalBottomSheet>
  );
}

/** Tappable row inside a sheet, used for menus. */
export function SheetAction({
  label,
  icon,
  destructive,
  selected,
  onPress,
}: {
  label: string;
  icon?: IconName;
  destructive?: boolean;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Tap onPress={onPress} style={styles.action} accessibilityLabel={label}>
      {icon ? <Icon name={icon} size={18} color={destructive ? C.danger : C.text} /> : null}
      <Text
        style={[styles.actionLabel, destructive && styles.destructive, selected && styles.selected]}
        numberOfLines={1}>
        {label}
      </Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderCurve: 'continuous',
    boxShadow: '0 -4 16 rgba(0, 0, 0, 0.35)',
    elevation: 16,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.cardAlt,
    marginBottom: 14,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: 12,
  },
  actionLabel: {
    color: C.text,
    fontSize: 16,
    fontWeight: '600',
  },
  destructive: {
    color: C.danger,
  },
  selected: {
    color: C.accent,
    fontWeight: '700',
  },
});

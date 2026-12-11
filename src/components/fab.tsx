import { StyleSheet, Text } from 'react-native';
import { C } from '../theme';
import { Tap } from './tap';

/**
 * Circular floating action button for platforms without a native FAB
 * primitive (iOS/web). Android uses fab.android.tsx.
 */
export function Fab({
  onPress,
  disabled,
}: {
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      style={styles.fab}
      accessibilityLabel="Add documents">
      <Text style={styles.plus}>+</Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  fab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.accent,
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  plus: {
    color: C.accentText,
    fontSize: 30,
    fontWeight: '600',
    lineHeight: 34,
  },
});

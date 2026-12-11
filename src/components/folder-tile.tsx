import { StyleSheet, View } from 'react-native';

/** Rounded colour tile with a tiny white folder glyph (no icon package needed). */
export function FolderTile({ color, size = 52 }: { color: string; size?: number }) {
  const scale = size / 52;
  return (
    <View
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: 15 * scale, backgroundColor: color },
      ]}>
      <View
        style={[
          styles.tab,
          { width: 11 * scale, height: 5 * scale, top: 15 * scale, left: 13 * scale },
        ]}
      />
      <View
        style={[
          styles.body,
          { width: 26 * scale, height: 17 * scale, borderRadius: 4 * scale, marginTop: 3 * scale },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tab: {
    position: 'absolute',
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    opacity: 0.95,
  },
  body: {
    backgroundColor: '#ffffff',
    opacity: 0.95,
  },
});

import { StyleSheet, View } from 'react-native';
import { Icon } from './icon';

/** Rounded colour tile with a small white folder icon. */
export function FolderTile({ color, size = 52 }: { color: string; size?: number }) {
  const scale = size / 52;
  return (
    <View
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: 15 * scale, backgroundColor: color },
      ]}>
      <Icon name="folder" size={26 * scale} color="#ffffff" frame="square" />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

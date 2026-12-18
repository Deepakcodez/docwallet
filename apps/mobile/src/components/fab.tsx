import { LiquidGlassView } from '@sbaiahmed1/react-native-blur';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { C } from '../theme';
import { Icon } from './icon';
import { Tap } from './tap';

/**
 * Floating action button: a liquid glass circle with a plus icon that
 * squashes horizontally and stretches back with a spring when pressed.
 */
export function Fab({
  onPress,
  disabled,
}: {
  onPress: () => void;
  disabled?: boolean;
}) {
  const press = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleX: 1 + press.value * 0.05 },
      { scaleY: 1 - press.value * 0.08 },
    ],
  }));

  return (
    <Animated.View style={[styles.wrap, disabled && styles.disabled, animatedStyle]}>
      <Tap
        onPress={onPress}
        onPressIn={() => {
          press.value = withSpring(1, { damping: 20, stiffness: 500 });
        }}
        onPressOut={() => {
          // Mild overshoot keeps the glass stretchy without wobbling.
          press.value = withSpring(0, { damping: 12, stiffness: 300 });
        }}
        disabled={disabled}
        style={styles.tap}
        accessibilityLabel="Add documents">
        <LiquidGlassView
          glassType="regular"
          glassTintColor="#ffb84d59"
          glassOpacity={0.9}
          isInteractive={false}
          style={styles.glass}>
          <Icon name="add" size={26} color={C.text} frame="square" />
        </LiquidGlassView>
      </Tap>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 58,
    height: 58,
  },
  disabled: {
    opacity: 0.5,
  },
  tap: {
    flex: 1,
    borderRadius: 29,
    overflow: 'hidden',
  },
  glass: {
    flex: 1,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

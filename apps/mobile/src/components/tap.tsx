import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type TapProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  /** Android ripple colour. Defaults to a light ripple for dark surfaces. */
  rippleColor?: string;
};

/**
 * Pressable with a native Android ripple instead of an opacity change.
 * The wrapper always clips (`overflow: 'hidden'`) so the ripple never bleeds
 * outside rounded corners.
 */
export function Tap({ style, children, disabled, rippleColor, ...rest }: TapProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      android_ripple={
        Platform.OS === 'android'
          ? {
            color: rippleColor ?? 'rgba(255, 255, 255, 0.16)',
            borderless: false,
            foreground: true

          }
          : undefined
      }
      {...rest}
      style={
        ({ pressed }) => [
          { transform: [{ scale: pressed ? 0.98 : 1 }] },
          [styles.clip, style]
        ]
      }
    >
      {children}
    </Pressable >
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
});

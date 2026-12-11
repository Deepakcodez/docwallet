import { FloatingActionButton, Host, Text } from '@expo/ui/jetpack-compose';
import { C } from '../theme';

/** Material 3 floating action button, rendered by Jetpack Compose. */
export function Fab({
  onPress,
  disabled,
}: {
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Host matchContents>
      <FloatingActionButton
        onClick={disabled ? undefined : onPress}
        containerColor={disabled ? C.cardAlt : C.accent}>
        <FloatingActionButton.Icon>
          <Text color={C.bg} style={{ fontSize: 26, fontWeight: '700' }}>+</Text>
        </FloatingActionButton.Icon>
      </FloatingActionButton>
    </Host>
  );
}

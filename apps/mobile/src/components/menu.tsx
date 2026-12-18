import { useState, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import type { IconName } from './icon';
import { Sheet, SheetAction } from './sheet';
import { Tap } from './tap';

export type MenuItem = {
  id: string;
  title: string;
  icon?: IconName;
  destructive?: boolean;
  /** Shows a check mark, e.g. the folder a document is currently in. */
  selected?: boolean;
};

/**
 * Pressable trigger that opens a bottom sheet with a list of actions.
 * A plain-React-Native replacement for platform menu widgets.
 */
export function Menu({
  items,
  onSelect,
  children,
  triggerStyle,
  accessibilityLabel,
}: {
  items: MenuItem[];
  onSelect: (id: string) => void;
  children: ReactNode;
  triggerStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Tap
        onPress={() => setOpen(true)}
        style={triggerStyle}
        accessibilityLabel={accessibilityLabel}>
        {children}
      </Tap>
      <Sheet open={open} onClose={() => setOpen(false)}>
        {items.map((item) => (
          <SheetAction
            key={item.id}
            label={item.title}
            icon={item.icon}
            destructive={item.destructive}
            selected={item.selected}
            onPress={() => {
              setOpen(false);
              onSelect(item.id);
            }}
          />
        ))}
      </Sheet>
    </>
  );
}

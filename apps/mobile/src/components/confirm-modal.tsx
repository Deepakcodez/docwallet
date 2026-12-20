import { Modal, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import { Icon, type IconName } from './icon';
import { Tap } from './tap';

/**
 * Themed confirmation dialog, used before destructive actions such as
 * deleting a folder or a document. Controlled with `open`; the caller keeps
 * the state and performs the action in `onConfirm`.
 */
export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  destructive = true,
  icon = 'bin',
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button and icon; turn off for neutral confirmations. */
  destructive?: boolean;
  icon?: IconName;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <View style={[styles.iconWrap, !destructive && styles.iconWrapNeutral]}>
            <Icon name={icon} size={26} color={destructive ? C.danger : C.accent} />
          </View>

          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}

          <View style={styles.actions}>
            <Tap onPress={onCancel} style={[styles.button, styles.cancel]}>
              <Text style={styles.cancelText} numberOfLines={1}>
                {cancelLabel}
              </Text>
            </Tap>
            <Tap
              onPress={onConfirm}
              rippleColor={destructive ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.18)'}
              style={[styles.button, destructive ? styles.confirmDanger : styles.confirmNeutral]}>
              <Text
                style={[
                  styles.confirmText,
                  destructive ? styles.confirmTextDanger : styles.confirmTextNeutral,
                ]}
                numberOfLines={1}>
                {confirmLabel}
              </Text>
            </Tap>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 18,
    borderRadius: 24,
    borderCurve: 'continuous',
    borderTopWidth: 1,
    borderColor: C.border,
    experimental_backgroundImage: "linear-gradient(0deg, #1B1B1B  0%,   #2C2C2C 100%)",
    borderLeftWidth: 1,
    borderRightWidth: 1,
    boxShadow: '0 12 40 rgba(0, 0, 0, 0.5)',
    elevation: 24,
  },
  iconWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 89, 89, 0.14)',
    marginBottom: 14,
  },
  iconWrapNeutral: {
    backgroundColor: 'rgba(255, 184, 77, 0.14)',
  },
  title: {
    color: C.text,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  message: {
    color: C.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    alignSelf: 'stretch',
    marginTop: 22,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 999,
  },
  cancel: {
    backgroundColor: C.cardAlt,
  },
  cancelText: {
    color: C.text,
    fontSize: 15,
    fontWeight: '700',
  },
  confirmDanger: {
    experimental_backgroundImage: `linear-gradient(0deg, ${C.danger} 0%, ${C.dangerD} 100%)`,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderTopWidth: 2,
    borderColor: C.danger,
  },
  confirmNeutral: {
    backgroundColor: C.accent,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '800',
  },
  confirmTextDanger: {
    color: '#2A0808',
  },
  confirmTextNeutral: {
    color: C.accentText,
  },
});

import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/auth-context';
import { C } from '@/theme';
import { Tap } from './tap';

const PIN_LENGTH = 6;
/** Stable keys for the passcode dots (never the array index). */
const DOT_SLOTS = ['a', 'b', 'c', 'd', 'e', 'f'] as const;

const KEY_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', '⌫'],
] as const;

/**
 * Phone-style lock screen: app logo, passcode dots and a numeric keypad.
 * First launch creates a 6-digit passcode (entered twice); later launches
 * unlock with it.
 */
export function LockScreen() {
  const auth = useAuth();
  const insets = useSafeAreaInsets();

  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const creating = !auth.hasPassword;
  const confirming = creating && firstPin !== null;

  const submitPin = async (value: string) => {
    if (creating) {
      if (firstPin === null) {
        setFirstPin(value);
        setPin('');
        return;
      }
      if (firstPin !== value) {
        setError('Passcodes do not match. Try again.');
        setFirstPin(null);
        setPin('');
        return;
      }
      setBusy(true);
      try {
        await auth.createPassword(value);
      } catch {
        setError('Could not save the passcode on this device.');
        setFirstPin(null);
        setPin('');
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      if (!(await auth.unlock(value))) {
        setError('Incorrect passcode.');
        setPin('');
      }
    } catch {
      setError('Could not verify the passcode.');
      setPin('');
    } finally {
      setBusy(false);
    }
  };

  const pressKey = (key: string) => {
    if (busy) return;
    setError(undefined);
    if (key === '⌫') {
      setPin((value) => value.slice(0, -1));
      return;
    }
    if (!/^\d$/.test(key) || pin.length >= PIN_LENGTH) return;
    const next = pin + key;
    setPin(next);
    if (next.length === PIN_LENGTH) void submitPin(next);
  };

  const title = creating
    ? confirming
      ? 'Confirm passcode'
      : 'Create a passcode'
    : 'DocWallet';
  const subtitle = creating
    ? confirming
      ? 'Enter the same 6 digits again'
      : 'Choose a 6-digit passcode for this device'
    : 'Enter your passcode to open your wallet';

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 12 },
      ]}>
      <View style={styles.middle}>
        <Image
          source={require('../../assets/androi_icons/playstore-icon.png')}
          style={styles.logo}
          contentFit="cover"
        />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        <View style={styles.dots}>
          {DOT_SLOTS.slice(0, PIN_LENGTH).map((slot, index) => (
            <View
              key={slot}
              style={[
                styles.dot,
                index < pin.length && styles.dotFilled,
                error ? styles.dotError : null,
              ]}
            />
          ))}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <View style={styles.bottom}>
        <View style={styles.keypad}>
          {KEY_ROWS.map((row) => (
            <View key={row.join('-')} style={styles.keyRow}>
              {row.map((key) =>
                key ? (
                  <Tap
                    key={key}
                    onPress={() => pressKey(key)}
                    disabled={busy}
                    style={styles.key}>
                    <Text style={styles.keyText}>{key}</Text>
                  </Tap>
                ) : (
                  <View key="spacer" style={styles.key} />
                ),
              )}
            </View>
          ))}
        </View>

        {creating ? (
          <Text style={styles.footnote}>
            Remember this passcode: there is no account or cloud to reset it.
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
    paddingHorizontal: 24,
  },
  middle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: 24,
    marginBottom: 20,
  },
  title: {
    color: C.text,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: C.muted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 300,
  },
  dots: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 24,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: C.muted,
  },
  dotFilled: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  dotError: {
    borderColor: C.danger,
  },
  error: {
    color: C.danger,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 14,
    minHeight: 18,
  },
  bottom: {
    alignItems: 'center',
  },
  keypad: {
    gap: 10,
    width: '100%',
    maxWidth: 340,
  },
  keyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  key: {
    flex: 1,
    height: 64,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    color: C.text,
    fontSize: 28,
    fontWeight: '400',
  },
  footnote: {
    color: C.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 14,
    maxWidth: 320,
  },
});

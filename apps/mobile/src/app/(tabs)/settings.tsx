import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/auth-context';
import { Icon } from '@/components/icon';
import { Tap } from '@/components/tap';
import { C } from '@/theme';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
const PIN_LENGTH = 6;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Row({
  label,
  value,
  onPress,
}: {
  label: string;
  value?: string;
  onPress: () => void;
}) {
  return (
    <Tap onPress={onPress} style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowRight}>
        {value ? (
          <Text style={styles.rowValue} numberOfLines={1}>
            {value}
          </Text>
        ) : null}
        <Icon name="right" size={16} color={C.muted} />
      </View>
    </Tap>
  );
}

/** Settings: local passcode management, update check, privacy policy. */
export default function SettingsScreen() {
  const auth = useAuth();
  const [changing, setChanging] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [notice, setNotice] = useState<string | undefined>();
  const [updateStatus, setUpdateStatus] = useState<string | undefined>();

  const resetForm = () => {
    setCurrent('');
    setNext('');
    setConfirm('');
    setError(undefined);
  };

  const submitPassword = async () => {
    setError(undefined);
    setNotice(undefined);
    if (!new RegExp(`^\\d{${PIN_LENGTH}}$`).test(next)) {
      setError(`Use a ${PIN_LENGTH}-digit passcode.`);
      return;
    }
    if (next !== confirm) {
      setError('New passcodes do not match.');
      return;
    }
    try {
      const ok = await auth.changePassword(current, next);
      if (!ok) {
        setError('Current passcode is incorrect.');
        return;
      }
      resetForm();
      setChanging(false);
      setNotice('Passcode changed.');
    } catch {
      setError('Could not save the new passcode.');
    }
  };

  const checkForUpdates = () => {
    // No update server is configured for this local-first app, so the
    // installed build is the source of truth.
    setUpdateStatus(`DocWallet ${APP_VERSION} is the latest installed build.`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Section title="Security">
          <Row
            label="Change passcode"
            onPress={() => {
              setChanging((value) => !value);
              setNotice(undefined);
              resetForm();
            }}
          />
          {changing ? (
            <View style={styles.form}>
              <TextInput
                value={current}
                onChangeText={(text) => {
                  setCurrent(text);
                  setError(undefined);
                }}
                placeholder="Current passcode"
                placeholderTextColor={C.muted}
                style={styles.input}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={PIN_LENGTH}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TextInput
                value={next}
                onChangeText={(text) => {
                  setNext(text);
                  setError(undefined);
                }}
                placeholder="New 6-digit passcode"
                placeholderTextColor={C.muted}
                style={styles.input}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={PIN_LENGTH}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TextInput
                value={confirm}
                onChangeText={(text) => {
                  setConfirm(text);
                  setError(undefined);
                }}
                placeholder="Confirm new passcode"
                placeholderTextColor={C.muted}
                style={styles.input}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={PIN_LENGTH}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={submitPassword}
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Tap
                onPress={submitPassword}
                rippleColor="rgba(0, 0, 0, 0.18)"
                style={styles.primary}>
                <Text style={styles.primaryText}>Save passcode</Text>
              </Tap>
            </View>
          ) : null}
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
          <Row label="Lock now" onPress={auth.lock} />
        </Section>

        <Section title="About">
          <Row label="Check for updates" value={APP_VERSION} onPress={checkForUpdates} />
          {updateStatus ? <Text style={styles.status}>{updateStatus}</Text> : null}
          <Row label="Privacy policy" onPress={() => router.push('/privacy')} />
        </Section>

        <Text style={styles.footer}>DocWallet {APP_VERSION} · stored on this device</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  headerTitle: {
    color: C.text,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 120,
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    color: C.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionBody: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  rowLabel: {
    color: C.text,
    fontSize: 15,
    fontWeight: '600',
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 16,
    flexShrink: 1,
  },
  rowValue: {
    color: C.muted,
    fontSize: 13,
    flexShrink: 1,
  },
  form: {
    padding: 16,
    gap: 10,
  },
  input: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bg,
    color: C.text,
    fontSize: 15,
  },
  error: {
    color: C.danger,
    fontSize: 13,
  },
  primary: {
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: 999,
    experimental_backgroundImage: `linear-gradient(0deg, ${C.accent} 0%, ${C.accentD} 100%)`,
    paddingBottom: 16,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderTopWidth: 3,
    borderColor: C.accent,
    overflow: 'hidden',
  },
  primaryText: {
    color: C.accentText,
    fontSize: 15,
    fontWeight: '700',
  },
  notice: {
    color: C.success,
    fontSize: 13,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  status: {
    color: C.muted,
    fontSize: 13,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  footer: {
    color: C.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 32,
  },
});

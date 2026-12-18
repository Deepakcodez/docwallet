import { BottomSheetProvider } from '@swmansion/react-native-bottom-sheet';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthProvider } from '@/auth/auth-provider';
import { useAuth } from '@/auth/auth-context';
import { LockScreen } from '@/components/lock-screen';
import { C } from '@/theme';
import { WalletProvider } from '@/wallet/wallet-provider';

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: C.accent,
    background: C.bg,
    card: C.bg,
    text: C.text,
    border: C.border,
  },
};

function RootNavigator() {
  const auth = useAuth();

  if (!auth.ready) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator color={C.accent} />
        <StatusBar style="light" />
      </View>
    );
  }

  if (!auth.unlocked) {
    return (
      <>
        <LockScreen />
        <StatusBar style="light" />
      </>
    );
  }

  return (
    <WalletProvider>
      <ThemeProvider value={navigationTheme}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: C.bg },
          }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="folder/[id]" />
          <Stack.Screen name="doc/[id]" />
          <Stack.Screen name="pdf/[id]" />
          <Stack.Screen name="privacy" />
        </Stack>
        <StatusBar style="light" />
      </ThemeProvider>
    </WalletProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <BottomSheetProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </BottomSheetProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bg,
  },
});

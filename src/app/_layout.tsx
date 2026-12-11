import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Onboarding } from '@/components/onboarding';
import { C } from '@/theme';
import { useWallet } from '@/wallet/wallet-context';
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
  const wallet = useWallet();

  if (!wallet.onboarded) {
    return (
      <>
        <Onboarding onDone={wallet.completeOnboarding} />
        <StatusBar style="light" />
      </>
    );
  }

  return (
    <ThemeProvider value={navigationTheme}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: C.bg },
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="folder/[id]" />
        <Stack.Screen name="doc/[id]" />
      </Stack>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <WalletProvider>
      <RootNavigator />
    </WalletProvider>
  );
}

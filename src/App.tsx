import { Appearance } from 'nitro-ui-renderer'
import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { WalletProvider } from './wallet/WalletProvider'
import { scaleDownBackTransition } from './navigation/transition'
import type { Routes } from './navigation/types'
import { HomeScreen } from './screens/HomeScreen'
import { FolderScreen } from './screens/FolderScreen'
import { DetailScreen } from './screens/DetailScreen'

// DocWallet is a dark-theme app regardless of the system appearance.
try {
  Appearance.setColorScheme('dark')
} catch {
  // No window yet on iOS; the fixed dark palette below still applies.
}

const Stack = createStackNavigator<Routes>()

/**
 * Root: wallet state on top, then a native stack (Home → Folder → Detail).
 * Back — in-app ‹, Android system back, and the predictive-back edge swipe —
 * pops with `scaleDownBackTransition` (scale-down, no fade).
 *
 * TODO: performance (nitro-ui-performance skill): doc thumbnails read each
 * whole file as base64 through an ImageLoader (lib/thumbs.ts). For a large
 * library, store small thumbnails at import time (media-picker
 * maxWidth/format jpeg) so grid cards never decode full-resolution photos.
 */
export function App() {
  return (
    <WalletProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{ headerShown: false, androidBackTransition: scaleDownBackTransition }}
        >
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Folder" component={FolderScreen} />
          <Stack.Screen name="Detail" component={DetailScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </WalletProvider>
  )
}

import type { StackNavigationProp } from 'nitro-ui-navigation'

/**
 * Only Home and Detail are stack routes. The folder view is a normal
 * (non-stack) view inside Home: opening it switches state instantly, with
 * no native push transition. Detail is pushed on top of Home from either
 * the folder grid or search results.
 */
export type Routes = {
  Home: undefined
  Detail: { docId: string }
}

export type WalletNavigation = StackNavigationProp<Routes>

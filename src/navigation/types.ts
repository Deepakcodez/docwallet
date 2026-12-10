import type { StackNavigationProp } from 'nitro-ui-navigation'

export type Routes = {
  Home: undefined
  Folder: { folderId: string }
  Detail: { docId: string }
}

export type WalletNavigation = StackNavigationProp<Routes>

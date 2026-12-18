import { createContext, useContext } from 'react';

export interface Auth {
  /** False while the stored credential is being read at startup. */
  ready: boolean;
  /** True once a password exists on this device. */
  hasPassword: boolean;
  /** True after a correct password (or right after creating one). */
  unlocked: boolean;
  /** Returns false when the password is wrong. */
  unlock: (password: string) => Promise<boolean>;
  createPassword: (password: string) => Promise<void>;
  /** Returns false when `current` is wrong; otherwise stores `next`. */
  changePassword: (current: string, next: string) => Promise<boolean>;
  lock: () => void;
}

export const AuthContext = createContext<Auth | undefined>(undefined);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('DocWallet screens must render inside AuthProvider');
  return auth;
}

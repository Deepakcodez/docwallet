import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { readCredential, savePassword, verifyPassword } from '../lib/auth';
import { AuthContext, type Auth } from './auth-context';

/**
 * Owns the local password lock. The app always starts locked: the stored
 * credential is read from the OS secure store, and the UI only renders after
 * a correct password (or after creating the first one).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [hasPassword, setHasPassword] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    readCredential()
      .then((credential) => {
        if (cancelled) return;
        setHasPassword(credential !== null);
        setReady(true);
      })
      .catch(() => {
        // Without secure storage we cannot verify anything: show the lock
        // screen so the user can at least set a password for this session.
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const unlock = useCallback(async (password: string) => {
    const ok = await verifyPassword(password);
    if (ok) setUnlocked(true);
    return ok;
  }, []);

  const createPassword = useCallback(async (password: string) => {
    await savePassword(password);
    setHasPassword(true);
    setUnlocked(true);
  }, []);

  const changePassword = useCallback(async (current: string, next: string) => {
    if (!(await verifyPassword(current))) return false;
    await savePassword(next);
    return true;
  }, []);

  const lock = useCallback(() => setUnlocked(false), []);

  const auth = useMemo<Auth>(
    () => ({ ready, hasPassword, unlocked, unlock, createPassword, changePassword, lock }),
    [ready, hasPassword, unlocked, unlock, createPassword, changePassword, lock],
  );

  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

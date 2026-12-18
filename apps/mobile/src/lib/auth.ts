import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/** Secure-store key holding the salted password hash (never the password itself). */
const AUTH_KEY = 'docwallet.auth.v1';

interface StoredCredential {
  salt: string;
  hash: string;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);
}

/** Reads the saved credential, or null when no password has been set yet. */
export async function readCredential(): Promise<StoredCredential | null> {
  if (!(await SecureStore.isAvailableAsync())) return null;
  const raw = await SecureStore.getItemAsync(AUTH_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredCredential>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return { salt: parsed.salt, hash: parsed.hash };
    }
  } catch {
    // Corrupted entry: treat it as "no password" so the user can set a new one.
  }
  return null;
}

/** Hashes and stores a new password with a fresh random salt. */
export async function savePassword(password: string): Promise<void> {
  const salt = Crypto.randomUUID();
  const hash = await hashPassword(password, salt);
  await SecureStore.setItemAsync(AUTH_KEY, JSON.stringify({ salt, hash }));
}

/** True when the password matches the stored credential. */
export async function verifyPassword(password: string): Promise<boolean> {
  const credential = await readCredential();
  if (!credential) return false;
  const hash = await hashPassword(password, credential.salt);
  return hash === credential.hash;
}

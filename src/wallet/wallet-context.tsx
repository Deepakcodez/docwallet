import { createContext, useContext } from 'react';
import type { DocFolder, DocItem } from '../lib/store';

export interface Wallet {
  onboarded: boolean;
  docs: DocItem[];
  folders: DocFolder[];
  busy: boolean;
  error?: string;
  totalSize: number;
  folderNameOf: (id: string) => string;
  statsOf: (id: string) => { count: number; size: number };
  addFromGallery: (folderId: string) => void;
  addFromCamera: (folderId: string) => void;
  addFromFiles: (folderId: string) => void;
  deleteDoc: (doc: DocItem) => void;
  renameDocById: (id: string, title: string) => void;
  moveDocById: (id: string, folderId: string) => void;
  createFolderByName: (name: string) => boolean;
  deleteFolderById: (id: string) => void;
  completeOnboarding: () => void;
}

export const WalletContext = createContext<Wallet | undefined>(undefined);

export function useWallet(): Wallet {
  const wallet = useContext(WalletContext);
  if (!wallet) throw new Error('DocWallet screens must render inside WalletProvider');
  return wallet;
}

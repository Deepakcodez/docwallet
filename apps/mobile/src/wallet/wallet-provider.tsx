import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  FALLBACK_FOLDER_ID,
  createFolder,
  createFamilyFolder as buildFamilyFolder,
  deleteDocFile,
  deleteFolder,
  importAsset,
  loadWallet,
  reconcileDocs,
  saveWallet,
  type DocItem,
  type DocKind,
  type FamilyMemberInput,
  type ImportAsset,
  type WalletData,
} from '../lib/store';
import { WalletContext, type Wallet } from './wallet-context';

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Gallery/camera asset → the shared import shape. */
function fromImagePicker(asset: ImagePicker.ImagePickerAsset): ImportAsset {
  const kind: DocKind = asset.type === 'video' ? 'video' : 'image';
  return {
    uri: asset.uri,
    fileName: asset.fileName,
    mimeType: asset.mimeType,
    size: asset.fileSize,
    width: asset.width,
    height: asset.height,
    kind,
  };
}

/** File-explorer pick → the shared import shape. Images/videos keep thumbnails. */
function fromFile(file: File): ImportAsset {
  const mimeType = file.type ?? '';
  const kind: DocKind = mimeType.startsWith('image/')
    ? 'image'
    : mimeType.startsWith('video/')
      ? 'video'
      : 'file';
  return {
    uri: file.uri,
    fileName: file.name,
    mimeType: mimeType || undefined,
    size: file.size,
    kind,
  };
}

/**
 * Owns all wallet state (documents and folders) and shares it with every
 * screen. The index is a small JSON file, loaded synchronously at startup
 * and rewritten on every change.
 */
export function WalletProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WalletData>(() => {
    const loaded = loadWallet();
    const docs = reconcileDocs(loaded.docs);
    if (docs.length === loaded.docs.length) return loaded;
    const next = { ...loaded, docs };
    saveWallet(next);
    return next;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  // Latest data for async actions. The only writer is `update` below, which
  // keeps the ref and state in sync without touching refs during render.
  const dataRef = useRef(data);

  const update = useCallback((next: WalletData) => {
    dataRef.current = next;
    setData(next);
    saveWallet(next);
  }, []);

  const importAssets = useCallback(
    async (assets: ImportAsset[], folderId: string) => {
      if (assets.length === 0) return;
      setBusy(true);
      setError(undefined);
      try {
        let current = dataRef.current;
        for (const asset of assets) {
          const doc = await importAsset(asset, folderId);
          current = { ...current, docs: [doc, ...current.docs] };
          update(current);
        }
      } catch (e) {
        setError(messageOf(e, 'Could not save the selected document.'));
      } finally {
        setBusy(false);
      }
    },
    [update],
  );

  // Adopt a pick that finished while the OS had ended the app (Android).
  useEffect(() => {
    let cancelled = false;
    ImagePicker.getPendingResultAsync()
      .then((pending) => {
        if (cancelled || !pending || 'code' in pending || pending.canceled) return;
        void importAssets(pending.assets.map(fromImagePicker), FALLBACK_FOLDER_ID);
      })
      .catch(() => {
        // Pending picks are best-effort; a normal launch has none.
      });
    return () => {
      cancelled = true;
    };
  }, [importAssets]);

  const addFromGallery = useCallback(
    (folderId: string) => {
      void (async () => {
        setError(undefined);
        try {
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images', 'videos'],
            allowsMultipleSelection: true,
            selectionLimit: 0,
            orderedSelection: true,
            quality: 1,
          });
          if (!result.canceled) await importAssets(result.assets.map(fromImagePicker), folderId);
        } catch (e) {
          setError(messageOf(e, 'Gallery picker failed.'));
        }
      })();
    },
    [importAssets],
  );

  const addFromCamera = useCallback(
    (folderId: string) => {
      void (async () => {
        setError(undefined);
        try {
          const permission = await ImagePicker.requestCameraPermissionsAsync();
          if (!permission.granted) {
            setError('Camera permission is required to scan documents.');
            return;
          }
          const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
          if (!result.canceled) await importAssets(result.assets.map(fromImagePicker), folderId);
        } catch (e) {
          setError(messageOf(e, 'Camera capture failed.'));
        }
      })();
    },
    [importAssets],
  );

  const addFromFiles = useCallback(
    (folderId: string) => {
      void (async () => {
        setError(undefined);
        try {
          const result = await File.pickFileAsync({ multipleFiles: true });
          if (result.canceled || result.result.length === 0) return;
          await importAssets(result.result.map(fromFile), folderId);
        } catch (e) {
          setError(messageOf(e, 'File picker failed.'));
        }
      })();
    },
    [importAssets],
  );

  const deleteDoc = useCallback(
    (doc: DocItem) => {
      const current = dataRef.current;
      update({ ...current, docs: current.docs.filter((item) => item.id !== doc.id) });
      deleteDocFile(doc.uri);
    },
    [update],
  );

  const renameDocById = useCallback(
    (id: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const current = dataRef.current;
      update({
        ...current,
        docs: current.docs.map((doc) => (doc.id === id ? { ...doc, title: trimmed } : doc)),
      });
    },
    [update],
  );

  const moveDocById = useCallback(
    (id: string, folderId: string) => {
      const current = dataRef.current;
      update({
        ...current,
        docs: current.docs.map((doc) => (doc.id === id ? { ...doc, folderId } : doc)),
      });
    },
    [update],
  );

  const createFolderByName = useCallback(
    (name: string): boolean => {
      const current = dataRef.current;
      const folders = createFolder(name, current.folders);
      if (!folders) return false;
      update({ ...current, folders });
      return true;
    },
    [update],
  );

  const deleteFolderById = useCallback(
    (id: string) => {
      const current = dataRef.current;
      const result = deleteFolder(id, current.folders, current.docs);
      if (!result) return;
      update({ ...current, folders: result.folders, docs: result.docs });
    },
    [update],
  );

  const createFamilyFolder = useCallback(
    (name: string, members: FamilyMemberInput[]): boolean => {
      const current = dataRef.current;
      const folders = buildFamilyFolder(name, members, current.folders);
      if (!folders) return false;
      update({ ...current, folders });
      return true;
    },
    [update],
  );

  const wallet = useMemo<Wallet>(
    () => ({
      docs: data.docs,
      folders: data.folders,
      busy,
      error,
      totalSize: data.docs.reduce((sum, doc) => sum + doc.size, 0),
      folderNameOf: (id) => data.folders.find((folder) => folder.id === id)?.name ?? 'Other',
      statsOf: (id) => {
        const inFolder = data.docs.filter((doc) => doc.folderId === id);
        return { count: inFolder.length, size: inFolder.reduce((sum, doc) => sum + doc.size, 0) };
      },
      addFromGallery,
      addFromCamera,
      addFromFiles,
      deleteDoc,
      renameDocById,
      moveDocById,
      createFolderByName,
      createFamilyFolder,
      deleteFolderById,
    }),
    [
      data,
      busy,
      error,
      addFromGallery,
      addFromCamera,
      addFromFiles,
      deleteDoc,
      renameDocById,
      moveDocById,
      createFolderByName,
      createFamilyFolder,
      deleteFolderById,
    ],
  );

  return <WalletContext.Provider value={wallet}>{children}</WalletContext.Provider>;
}

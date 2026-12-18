import { Directory, File, Paths } from 'expo-file-system';

export type DocKind = 'image' | 'video' | 'file';

/** Minimal shape shared by gallery, camera and file-explorer imports. */
export interface ImportAsset {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  size?: number;
  width?: number;
  height?: number;
  kind: DocKind;
}

export interface DocItem {
  id: string;
  /** Display name; editable, independent of the stored file name. */
  title: string;
  /** file:// URI of the private copy in the app's documents folder. */
  uri: string;
  fileName: string;
  mimeType: string;
  kind: DocKind;
  size: number;
  width: number;
  height: number;
  addedAt: number;
  /** Folder id; documents imported before folders existed land in 'other'. */
  folderId: string;
}

export interface DocFolder {
  id: string;
  name: string;
  builtIn: boolean;
  createdAt: number;
  /** People the folder is shared with, when it is a family folder. */
  members?: FamilyMember[];
}

export interface FamilyMember {
  id: string;
  name: string;
  /** Optional label such as “Partner”, “Son”, “Mother”. */
  relation?: string;
}

/** Shape used by the Family screen when creating a folder. */
export interface FamilyMemberInput {
  name: string;
  relation?: string;
}

/** Everything DocWallet persists: the folder/document index. */
export interface WalletData {
  folders: DocFolder[];
  docs: DocItem[];
}

/** Fallback folder for imports and documents whose folder was deleted. */
export const FALLBACK_FOLDER_ID = 'other';

const WALLET_DIR = 'docwallet';
const INDEX_FILE = 'index.json';

const BUILT_IN_FOLDERS: readonly { id: string; name: string }[] = [
  { id: 'id-cards', name: 'ID Cards' },
  { id: 'travel', name: 'Passport & Travel' },
  { id: 'education', name: 'Education' },
  { id: 'bills', name: 'Bills & Receipts' },
  { id: 'health', name: 'Health' },
  { id: 'finance', name: 'Finance' },
  { id: 'personal', name: 'Personal' },
  { id: FALLBACK_FOLDER_ID, name: 'Other' },
];

/** Private folder where document copies live (survives cache clears). */
export function walletDirectory(): Directory {
  const dir = new Directory(Paths.document, WALLET_DIR);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

function indexFile(): File {
  return new File(walletDirectory(), INDEX_FILE);
}

export function seedFolders(): DocFolder[] {
  return BUILT_IN_FOLDERS.map((folder, index) => ({
    ...folder,
    builtIn: true,
    createdAt: index,
  }));
}

function normalizeDoc(doc: DocItem & { folderId?: string }): DocItem {
  const kind: DocKind = doc.kind === 'video' ? 'video' : doc.kind === 'file' ? 'file' : 'image';
  return {
    ...doc,
    folderId: doc.folderId ?? FALLBACK_FOLDER_ID,
    kind,
    width: doc.width ?? 0,
    height: doc.height ?? 0,
  };
}

/** Keeps only well-formed family members from older or hand-edited indexes. */
function normalizeFolder(folder: DocFolder): DocFolder {
  const members = Array.isArray(folder.members)
    ? folder.members
        .filter((member) => member && typeof member.name === 'string' && member.name.trim())
        .map((member, index) => ({
          id: typeof member.id === 'string' && member.id ? member.id : `member-${index}`,
          name: member.name.trim(),
          relation:
            typeof member.relation === 'string' && member.relation.trim()
              ? member.relation.trim()
              : undefined,
        }))
    : [];
  return { ...folder, members: members.length > 0 ? members : undefined };
}

/**
 * Loads the wallet index synchronously from a JSON file in the app's
 * documents directory. First launch seeds the prebuilt folders.
 */
export function loadWallet(): WalletData {
  const file = indexFile();
  if (!file.exists) {
    const fresh: WalletData = { folders: seedFolders(), docs: [] };
    saveWallet(fresh);
    return fresh;
  }
  try {
    const parsed = JSON.parse(file.textSync()) as Partial<WalletData>;
    const folders = (
      Array.isArray(parsed.folders) && parsed.folders.length > 0 ? parsed.folders : seedFolders()
    ).map(normalizeFolder);
    const docs = Array.isArray(parsed.docs) ? parsed.docs.map(normalizeDoc) : [];
    return { folders, docs };
  } catch {
    return { folders: seedFolders(), docs: [] };
  }
}

/** Writes the whole index atomically enough for a small JSON file. */
export function saveWallet(data: WalletData): void {
  const file = indexFile();
  if (!file.exists) file.create({ intermediates: true });
  file.writeSync(JSON.stringify(data));
}

/** Drops index entries whose private copy no longer exists (e.g. after a restore). */
export function reconcileDocs(docs: DocItem[]): DocItem[] {
  return docs.filter((doc) => {
    try {
      return new File(doc.uri).exists;
    } catch {
      return false;
    }
  });
}

export function deleteDocFile(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // The index entry is already gone; an orphaned file is harmless.
  }
}

const MIME_TO_EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'application/pdf': 'pdf',
  'application/json': 'json',
  'application/zip': 'zip',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/wav': 'wav',
};

const EXTENSION_TO_MIME: Record<string, string> = Object.fromEntries(
  Object.entries(MIME_TO_EXTENSION).map(([mime, extension]) => [extension, mime]),
);

function extensionFor(asset: ImportAsset): string {
  const fromName = asset.fileName?.match(/\.([A-Za-z0-9]+)$/)?.[1];
  if (fromName) return fromName.toLowerCase();
  const fromUri = asset.uri.match(/\.([A-Za-z0-9]+)(?:[?#]|$)/)?.[1];
  if (fromUri) return fromUri.toLowerCase();
  return MIME_TO_EXTENSION[asset.mimeType ?? ''] ?? 'bin';
}

function mimeFor(extension: string, kind: DocKind): string {
  const known = EXTENSION_TO_MIME[extension];
  if (known) return known;
  if (kind === 'video') return 'video/mp4';
  if (kind === 'image') return 'image/jpeg';
  return 'application/octet-stream';
}

function titleFrom(asset: ImportAsset): string {
  const base = asset.fileName?.replace(/\.[^.]+$/, '').trim();
  return base || 'Untitled document';
}

/** Short uppercase badge for non-media files, e.g. PDF. */
export function fileBadge(fileName: string): string {
  const extension = fileName.match(/\.([A-Za-z0-9]+)$/)?.[1];
  return extension ? extension.toUpperCase() : 'FILE';
}

/**
 * Copies a picked gallery/camera file from the picker's cache into
 * DocWallet's private folder so it survives gallery deletions and cache
 * clears. Returns the new index entry.
 */
export async function importAsset(asset: ImportAsset, folderId: string): Promise<DocItem> {
  const dir = walletDirectory();
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const extension = extensionFor(asset);
  const fileName = `${stamp}.${extension}`;
  const destination = new File(dir, fileName);
  await new File(asset.uri).copy(destination, { overwrite: true });
  return {
    id: stamp,
    title: titleFrom(asset),
    uri: destination.uri,
    fileName,
    mimeType: asset.mimeType ?? mimeFor(extension, asset.kind),
    kind: asset.kind,
    size: asset.size ?? destination.size,
    width: asset.width ?? 0,
    height: asset.height ?? 0,
    addedAt: Date.now(),
    folderId,
  };
}

export function createFolder(name: string, folders: DocFolder[]): DocFolder[] | undefined {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (!trimmed) return undefined;
  if (folders.some((folder) => folder.name.toLowerCase() === trimmed.toLowerCase())) return undefined;
  return [
    ...folders,
    {
      id: `folder-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
      name: trimmed,
      builtIn: false,
      createdAt: Date.now(),
    },
  ];
}

/**
 * Creates a folder shared with family members. Returns undefined when the
 * name is empty/duplicated or no member has a name.
 */
export function createFamilyFolder(
  name: string,
  members: FamilyMemberInput[],
  folders: DocFolder[],
): DocFolder[] | undefined {
  const cleaned = members
    .map((member) => ({
      name: member.name.trim(),
      relation: member.relation?.trim() || undefined,
    }))
    .filter((member) => member.name.length > 0);
  if (cleaned.length === 0) return undefined;

  const created = createFolder(name, folders);
  if (!created) return undefined;

  const folderId = created[created.length - 1]?.id;
  const stamp = Date.now();
  const familyMembers: FamilyMember[] = cleaned.map((member, index) => ({
    id: `member-${stamp}-${index}-${Math.floor(Math.random() * 1e6)}`,
    name: member.name,
    relation: member.relation,
  }));

  return created.map((folder) =>
    folder.id === folderId ? { ...folder, members: familyMembers } : folder,
  );
}

/** Deletes a folder; its documents move to the fallback folder. 'Other' cannot be deleted. */
export function deleteFolder(
  id: string,
  folders: DocFolder[],
  docs: DocItem[],
): { folders: DocFolder[]; docs: DocItem[] } | undefined {
  if (id === FALLBACK_FOLDER_ID) return undefined;
  return {
    folders: folders.filter((folder) => folder.id !== id),
    docs: docs.map((doc) => (doc.folderId === id ? { ...doc, folderId: FALLBACK_FOLDER_ID } : doc)),
  };
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(ms: number): string {
  const date = new Date(ms);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

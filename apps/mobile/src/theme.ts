/**
 * DocWallet is a dark-theme app regardless of the system appearance.
 * One palette keeps every screen consistent.
 */
export const C = {
  bg: '#000000',
  card: '#2B2B2B',
  cardAlt: '#3D3D3D',
  border: '#4E4E4E',
  track: '#1f2937',
  text: '#f3f6fa',
  muted: '#8b97a8',
  accent: '#ffb84d',
  accentD: '#FF9F0F',
  accentText: '#241703',
  danger: '#FF5959',
  dangerD: '#FF2121',
  success: '#34d399',
} as const;

/** Pseudo-folder id meaning “every document”. */
export const ALL = 'all';

const FOLDER_COLORS: Record<string, string> = {
  'id-cards': '#6d5df6',
  travel: '#f97316',
  education: '#f5a623',
  bills: '#3b82f6',
  health: '#22c55e',
  finance: '#14b8a6',
  personal: '#ec4899',
  other: '#64748b',
};

const CUSTOM_COLORS = [
  '#6d5df6',
  '#f97316',
  '#f5a623',
  '#3b82f6',
  '#22c55e',
  '#14b8a6',
  '#ec4899',
];

/** Stable colour per folder: known categories have fixed colours, custom ones hash. */
export function folderColor(folder: { id: string; name: string }): string {
  if (folder.id === ALL) return C.accent;
  const known = FOLDER_COLORS[folder.id];
  if (known) return known;
  let hash = 0;
  for (const ch of folder.name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return CUSTOM_COLORS[hash % CUSTOM_COLORS.length] ?? CUSTOM_COLORS[0];
}

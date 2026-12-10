import type { DocFolder } from './lib/store'

/** DocWallet is a dark-theme app regardless of the system appearance. */
export const C = {
  bg: '#000000',
  card: '#151b26',
  cardAlt: '#1c2433',
  border: '#263144',
  track: '#232c3d',
  text: '#f2f5f9',
  muted: '#8a96a8',
  accent: '#ffb84d',
  accentText: '#231703',
  danger: '#ff6b6b',
} as const

/** Pseudo-folder id meaning “every document”. */
export const ALL = 'all'

const FOLDER_COLORS: Record<string, string> = {
  'id-cards': '#6d5df6',
  travel: '#f97316',
  education: '#f5a623',
  bills: '#3b82f6',
  health: '#22c55e',
  finance: '#14b8a6',
  personal: '#ec4899',
  other: '#64748b',
}
const CUSTOM_COLORS = ['#6d5df6', '#f97316', '#f5a623', '#3b82f6', '#22c55e', '#14b8a6', '#ec4899']

export function folderColor(folder: DocFolder): string {
  const known = FOLDER_COLORS[folder.id]
  if (known) return known
  let hash = 0
  for (const ch of folder.name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return CUSTOM_COLORS[hash % CUSTOM_COLORS.length] ?? CUSTOM_COLORS[0]
}

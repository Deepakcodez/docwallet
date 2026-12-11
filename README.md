# DocWallet

A private document keeper for Android and iOS, built with Expo and React Native.
Import photos, videos, PDFs or any other file from the gallery, the camera or the
system file explorer — DocWallet stores a **private copy on the device**.

- **Local only** — no accounts, no cloud, no uploads.
- **One place for everything** — documents are grouped in folders
  (ID Cards, Passport & Travel, Education, Bills & Receipts, Health, Finance,
  Personal, Other) and custom folders can be created.
- **Survives the gallery** — copies live in the app's documents directory, so
  deleting the original from the gallery or clearing the cache does not lose them.
- **Any file type** — images and videos get thumbnails; other files get a type
  badge and open in the platform viewer.
- **Search, rename, move, share, export and delete** from the document screen.
- **First-run onboarding** explains that everything stays on the device.

## Data location

The index (folders, documents, onboarding flag) is a small JSON file, and the
document copies sit next to it, all inside the app's private documents
directory:

```
<app documents>/docwallet/index.json
<app documents>/docwallet/<id>.<ext>
```

Nothing is written outside the sandbox except when the user explicitly shares
or exports a document.

## Packages

Kept intentionally small:

| Package | Purpose |
| --- | --- |
| `expo`, `expo-router`, `expo-constants`, `expo-linking`, `expo-status-bar`, `expo-system-ui` | App runtime and file-based navigation |
| `expo-file-system` | Private storage **and** the system file picker (`File.pickFileAsync`) |
| `expo-image` | Memory-efficient thumbnails and previews |
| `expo-image-picker` | Gallery and camera imports |
| `expo-sharing` | System share sheet |
| `@expo/ui` | Native modal bottom sheet and native folder menu |
| `react-native-safe-area-context`, `react-native-screens` | Navigation essentials |

No MMKV, no AsyncStorage, no document-picker package, no icon or animation
libraries: the index is JSON on the file system and the UI uses plain React
Native components.

## Project structure

```
src/
├── app/                  # Expo Router routes
│   ├── _layout.tsx        # wallet provider + onboarding gate + stack
│   ├── index.tsx         # home: search, folders, import
│   ├── folder/[id].tsx   # documents in a folder (or all)
│   └── doc/[id].tsx      # preview, rename, move, share, save, delete
├── components/           # onboarding, cards, buttons, empty state
├── lib/
│   ├── store.ts          # JSON index + private file copies
│   ├── export.ts         # share, save-a-copy, native preview
│   └── pair-rows.ts      # 2-column grid helper
├── wallet/               # shared wallet state
└── theme.ts              # dark palette + folder colours
```

## Run

```sh
bun install
bun run typecheck
bun run lint

bun run android   # requires a device/emulator or EAS build
bun run ios       # macOS only
bun run start     # dev server
```

`android/` and `ios/` are generated (Continuous Native Generation) and ignored
by git. After changing `app.json` plugins or native dependencies, regenerate
with `npx expo prebuild --clean` (or `bunx expo prebuild --clean`).

## Notes

- Uninstalling the app removes every stored copy, so export important documents.
- Deleting a folder never deletes documents: they move to **Other**.
- Deleting a document deletes its private copy.

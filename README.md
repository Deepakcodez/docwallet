# DocWallet

A document keeper app built with [NitroUI](https://nitro-ui.com) (SDK 0.6.0).
Pick photos/videos from your gallery (or capture with the camera) and DocWallet
stores a **private copy on the device** — it survives gallery deletions and
cache clears. Dark theme throughout.

## Features

- **My Documents home** — large folder cards (coloured tile, item count,
  storage bar), an **All Documents** card, search, and **+ Create New folder**
- **Prebuilt folders** — ID Cards, Passport & Travel, Education, Bills &
  Receipts, Health, Finance, Personal, Other (seeded on first launch; any
  folder except *Other* can be deleted — its documents move to Other)
- **Documents in a grid** — inside a folder, documents show as large cards
  with thumbnails; tap to preview, rename, move to another folder, or delete
- **Import from gallery or camera** — multi-select, original files preserved
- **Local only** — no accounts, no cloud, no uploads

## Where the data lives

| What | Android | iOS |
| --- | --- | --- |
| Document copies | `/data/data/com.example.docwallet/files/docwallet/` | `<AppContainer>/Documents/docwallet/` |
| Index (names, sizes, folders) | MMKV in `files/mmkv/` | MMKV in the app sandbox |

The picker first copies your selection to the app cache; DocWallet then copies
it into its own `docwallet/` folder and indexes it. Files are app-private
(`0600`) and do not appear in Gallery/Files apps.

## Packages

| Package | Purpose |
| --- | --- |
| `nitro-ui-renderer`, `nitro-ui-core`, `nitro-ui-glass`, `nitro-ui-navigation` | NitroUI SDK 0.6.0 UI, gestures, native stack navigation |
| `nitro-ui-media-picker` | System photo picker + camera (`pickMedia`, `captureMedia`); results are `file://` copies in cache. Native setup applied with `bunx nitro-ui-media-picker setup` |
| `nitro-ui-file-system` | Copy/list/delete files in the app's Documents directory (`Paths.document`) |
| `nitro-mmkv` | Official NitroUI local storage for the document/folder index |

### Navigation & back transition

Screens live on a real native stack (`createStackNavigator`). Back — the
in-app `‹`, Android system Back, and the Android 14+ predictive-back edge
swipe — uses a custom interpolator (`src/navigation/transition.ts`): the
outgoing screen **scales down to 88% with rounded corners over the previous
screen, both fully opaque**. The SDK default (`defaultBackTransition`) was
avoided because it fades the outgoing screen out and dims the incoming one,
which reads as a fade-in instead of the Android scale-down.

## Run

```sh
bun install
bun run typecheck

# Android (physical device/emulator must be attached, or use --device <serial>)
bun run android -- --device <adb serial>
# or build only:
bun run nitro-ui android --build-only

# iOS (macOS + Xcode)
bun run ios

# Dev server
bun run start
```

After changing dependencies or native setup, run `bun run nitro-ui prepare`
and rebuild the native app. SDK upgrades: `bun run nitro-ui upgrade --json`.

## Notes

- **Thumbnails** currently decode each stored file at view size through an
  `ImageLoader`. For very large libraries, generate small thumbnails at import
  time (media-picker `maxWidth`/`format: 'jpeg'`) — see the TODO in
  `src/App.tsx`.
- Deleting a folder never deletes documents — they move to **Other**.
  Deleting a document deletes its private copy too.
- Uninstalling the app removes all stored copies.

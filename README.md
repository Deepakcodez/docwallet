# DocWallet Monorepo

A **pnpm + Turborepo** monorepo containing the DocWallet mobile app and web app.

## Workspace Structure

```text
docwallet/
├── apps/
│   ├── mobile/          # @repo/mobile — Expo (React Native) mobile app
│   └── web/             # web — Astro website
├── packages/
│   └── typescript-config/ # @repo/typescript-config — Shared TypeScript configs
├── biome.json           # Root Biome linter & formatter config
├── package.json         # Root scripts & devDependencies
├── pnpm-workspace.yaml  # Declares apps/* and packages/* as workspace packages
└── turbo.json           # Turborepo task pipeline & caching config
```

---

## Common Commands

Run these from the repository root:

| Command | What it does |
| --- | --- |
| `pnpm install` | Install dependencies for all apps and packages |
| `pnpm run dev` | Start dev servers (`web` and `@repo/mobile`) |
| `pnpm run build` | Build apps (`web`) via Turborepo |
| `pnpm run lint` | Run Biome linting across apps (`@repo/mobile` and `web`) |
| `pnpm run check-types` | Type-check all apps (`@repo/mobile` and `web`) |
| `pnpm run format` | Format `.ts`, `.tsx`, and `.md` files with Prettier |

### Target a Single App (`--filter`)

You can run any Turborepo task for just one app using `--filter`:

```sh
pnpm exec turbo run dev --filter=web
pnpm exec turbo run dev --filter=@repo/mobile
pnpm exec turbo run build --filter=web
pnpm exec turbo run check-types --filter=@repo/mobile
```

---

## What Was Fixed & Removed

During the monorepo audit, the following issues were fixed and unnecessary files were removed:

### Fixed

1. **Removed nested Git repository in `apps/mobile`**
   - `apps/mobile/.git` was present inside the monorepo, causing Git to treat `apps/mobile` as an unlinked submodule (`160000` gitlink) instead of tracking its source files.
   - Removed `apps/mobile/.git` and cleared the gitlink (`git rm --cached apps/mobile`) so `apps/mobile` files are tracked normally in this monorepo.
2. **Fixed `turbo.json` build outputs**
   - Replaced leftover Next.js outputs (`.next/**`) with `dist/**`, which matches Astro's build output in `apps/web` and eliminates the `no output files found` cache warning.
3. **Aligned package scripts with Turborepo tasks**
   - In `apps/mobile/package.json`:
     - Removed the duplicate typo `"privte": true` (kept `"private": true`).
     - Renamed `"typecheck"` to `"check-types"` so `pnpm run check-types` at the root actually type-checks the mobile app.
     - Added `"dev": "expo start"` (alongside `"start"`) so `pnpm run dev` works across the whole repo.
   - In `apps/web/package.json`:
     - Added `"check-types": "tsc --noEmit"` so `pnpm run check-types` checks the web app too.

4. **Replaced ESLint with Biome**
   - Installed `@biomejs/biome` at the root and added [biome.json](./biome.json).
   - Updated `lint` scripts in `apps/mobile/package.json` and `apps/web/package.json` to `biome lint .`.
   - Added `$TURBO_ROOT$/biome.json` to `lint.inputs` in `turbo.json` so Biome config changes invalidate Turborepo's lint cache.

### Removed (Not Required)

- **`packages/ui/`** — Unused `create-turbo` starter React DOM component library (`button.tsx`, `card.tsx`, `code.tsx`) that neither `apps/mobile` nor `apps/web` used.
- **`packages/eslint-config/` & `apps/mobile/eslint.config.js`** — Replaced by root [biome.json](./biome.json); removed `eslint` and `eslint-config-expo` from `apps/mobile`.
- **`packages/typescript-config/nextjs.json`** — Leftover Next.js TypeScript config from the starter template.
- **`apps/mobile/bun.lock`** — Unused Bun lockfile; this monorepo uses `pnpm` (`pnpm-lock.yaml` at the root).
- **`apps/mobile/window.xml`** — Accidental Android UI Automator XML dump (`com.motorola.launcher3`).
- Updated `pnpm-lock.yaml` via `pnpm install` after removing unused packages.

---

## Monorepo Guide (How This Works)

### 1. What is a Monorepo?

A **monorepo** stores multiple related projects (like your mobile app and website) and shared libraries in a single Git repository, instead of separate repos.

Benefits:
- **One place to install & run**: `pnpm install` at the root installs dependencies for everything.
- **Shared tooling & code**: Share ESLint, TypeScript configs, or utility packages across apps without publishing to npm.
- **Atomic changes**: Update a shared package and all apps using it in a single commit.

### 2. Two Tools Working Together: `pnpm` + `Turborepo`

- **`pnpm` (Workspaces / Package Manager)**
  - Configured in `pnpm-workspace.yaml`:
    ```yaml
    packages:
      - "apps/*"
      - "packages/*"
    ```
  - `pnpm` links local packages together (`"workspace:*"`) and maintains a **single** `pnpm-lock.yaml` at the root.
- **`Turborepo` (Task Runner & Cache)**
  - Configured in `turbo.json`.
  - When you run `pnpm run check-types` (`turbo run check-types`), Turborepo looks for a `"check-types"` script in every workspace package's `package.json` and runs them **in parallel** (respecting dependencies).
  - **Caching**: If files in `apps/web` haven't changed since your last `pnpm run build`, Turborepo restores `dist/` from `.turbo/` cache in milliseconds instead of rebuilding.

### 3. Understanding `turbo.json`

```json
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$", ".env*"],
      "outputs": ["dist/**"]
    },
    "lint": {
      "dependsOn": ["^lint"]
    },
    "check-types": {
      "dependsOn": ["^check-types"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

- **`dependsOn: ["^build"]`**: The `^` means "run `build` in my workspace dependencies *first*, before running `build` on me."
- **`inputs`**: Files Turborepo hashes to decide if a task can hit cache (`$TURBO_DEFAULT$` = all Git-tracked files in that package).
- **`outputs`**: Folders/files Turborepo saves into cache and restores on cache hits (e.g. `dist/**`).
- **`cache: false` & `persistent: true`** (for `dev`): Dev servers stay running and should never be cached.

### 4. Rules of Thumb for Keeping It Clean

1. **One `.git` at the root**: Never clone another repo inside `apps/` with its own `.git` folder—remove `.git` from the imported folder so the root repo tracks its files.
2. **One lockfile at the root**: Only keep `pnpm-lock.yaml` at the root. Don't commit `package-lock.json`, `yarn.lock`, or `bun.lock` inside `apps/*`.
3. **Consistent script names**: If `turbo.json` defines `build`, `lint`, `check-types`, and `dev`, use those exact script names in each app's `package.json` so root commands work everywhere.
4. **Install dependencies in the right place**:
   - App-specific package: `pnpm --filter @repo/mobile add <pkg>` or `pnpm --filter web add <pkg>`
   - Root dev tool (like Prettier or Turbo): `pnpm add -Dw <pkg>`

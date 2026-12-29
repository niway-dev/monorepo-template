# Development Rules

<!-- >>> scripts/customize.ts -->

This is a **multi-pattern** monorepo template (DDD + Hexagonal Architecture, TypeScript, Bun,
Turborepo). It ships four interchangeable web patterns, a backend-only service pattern and a
local-first desktop pattern, plus optional mobile, docs and desktop add-ons; `bun run customize`
strips it down to the one you pick.

## Template Customization

Before starting development, customize a fresh clone:

- `bun run customize` — choose pattern, add-ons (mobile, docs, desktop, Convex) and project name;
  `--help` lists the flags for a run without questions. Deletes itself after completion.
- `bun run rename <name>` — only the rename.

Always recommend `bun run customize` on a fresh clone. Do NOT do manual file-by-file customization.

What stays is derived from the workspace graph: declare every workspace dependency in
`package.json`, and wrap a rule about one app in a marked block like the ones in this file. See
`docs/features/customize.md`.

<!-- <<< -->

## Knowledge lives in the hub, not here

Reusable, product-agnostic knowledge is **not** duplicated in this file — it lives in the
[general-knowledge hub](https://github.com/csdev19/general-knowledge). Key topics (don't re-document
them here):

- **Feature workflow** — [MVP first, then refactor](https://github.com/csdev19/general-knowledge/blob/main/conventions/mvp-first-then-refactor.md).
- **Architecture & the dependency rule** — [architecture/](https://github.com/csdev19/general-knowledge/blob/main/architecture/README.md)
  (`domain <- application <- infra-*`; `infra-*` naming convention; import rules).

<!-- >>> apps/web-elysia apps/web-hono -->

- **Client-Server proxy (Elysia/Hono patterns)** — the web app proxies `/api/auth/*` and `/api/v1/*`
  to the API Worker via Cloudflare Service Bindings (same-origin cookies on Workers). See
  [api/](https://github.com/csdev19/general-knowledge/blob/main/api/README.md) and the
  [elysia](https://github.com/csdev19/general-knowledge/blob/main/stacks/fullstack-elysia-eden.md) /
  [hono](https://github.com/csdev19/general-knowledge/blob/main/stacks/fullstack-hono-orpc.md) recipes.

<!-- <<< -->

<!-- >>> apps/server-hono apps/server-elysia -->

- **Cross-origin callers of the API (every caller, when the project has no web app)** — no proxy sits
  in front of them, so CORS becomes the real access boundary. The allowlist (`CORS_ORIGIN`), Better Auth's
  `trustedOrigins`, and `sameSite: "none"` cookies must all agree. See
  [service-only-hono](https://github.com/csdev19/general-knowledge/blob/main/stacks/service-only-hono.md)
  and [centralized auth service](https://github.com/csdev19/general-knowledge/blob/main/api/centralized-auth-service.md).

<!-- <<< -->

<!-- >>> packages/convex-api packages/convex-auth-api -->

- **Convex (realtime pattern)** — [convex/](https://github.com/csdev19/general-knowledge/blob/main/convex/README.md)
  (client connection, Better Auth hosted in Convex, pinned SDK versions).

<!-- <<< -->

<!-- >>> apps/server-hono apps/server-elysia apps/fullstack-fn-only apps/fullstack-fn-and-convex -->

- **Cloudflare Wrangler & env config** — [monorepos/wrangler-env-config.md](https://github.com/csdev19/general-knowledge/blob/main/monorepos/wrangler-env-config.md).

<!-- <<< -->

## Package Import Rules

- `domain` never imports from `application` or `infra-*`
- `application` never imports from `infra-*` (uses domain interfaces)
- `infra-*` never imports from `application`

<!-- >>> apps/mobile -->

- `apps/mobile/` only imports `@monorepo-template/domain`

<!-- <<< -->

<!-- >>> apps/mobile-convex -->

- `apps/mobile-convex/` only imports `@monorepo-template/convex-auth-api`

<!-- <<< -->

<!-- >>> apps/desktop-electron -->

- `apps/desktop-electron/` is another adapter of `ITodoRepository` and runs the same `application`
  use cases a server does. The main process implements the port over on-device SQLite. The renderer
  never touches Node; everything crosses the preload bridge.

<!-- <<< -->

<!-- >>> apps/desktop-tauri -->

- `apps/desktop-tauri/` is another adapter of `ITodoRepository` and runs the same `application` use
  cases a server does, in the webview over `TauriTodoRepository`. Its every method is one typed Rust
  command; the Rust core owns SQLite and the webview never sends SQL. See
  `docs/adr/0002-desktop-tauri-alongside-electron.md`.

<!-- <<< -->

## Project-specific rules

- **Skill Configuration:** Skills in `.claude/skills/` may have a **Configuration** table with paths
  (e.g. `DOCS_BASE`). If a skill's configured path no longer matches the actual project path, update
  the skill's Configuration table directly so future sessions don't re-discover it.

<!-- >>> apps/server-hono apps/server-elysia apps/fullstack-fn-only apps/fullstack-fn-and-convex -->

- **Env / Varlock (sharp gotcha):** every Cloudflare app owns a committed `.env.schema`, read by
  Varlock (`docs/adr/0005-varlock-for-environment-config.md`). Varlock, not Wrangler, reads the
  dotenv files: `.env`, then `.env.local` (the later one wins), next to each app's
  `wrangler.jsonc`; `process.env` beats both. NEVER create a `.dev.vars` file (Varlock refuses to
  run when one exists) and NEVER add a `vars` / `[vars]` / `[env.*]` block to `wrangler.jsonc`: it
  would drift from the schema. Deploy with `varlock-wrangler deploy` (the `deploy` scripts do); a
  bare `wrangler deploy` ships a Worker without `__VARLOCK_ENV` and the first `ENV` read throws.
  Vite apps use `varlockCloudflareVitePlugin` instead of `cloudflare()` (never both); client code
  reads `ENV.X` (not `import.meta.env`) so `@public` values are inlined. Wrangler is pinned in the
  root catalog; keep `compatibility_date` current and identical across all `wrangler.jsonc`, and run
  `bunx varlock-wrangler types` in that app after editing one (the servers wrap it as
  `cf:gen-types`, the web apps as `wrangler:types`). Full rules in the hub link above.
- **`src/env.generated.ts` is generated and committed (sharp gotcha):** after editing an app's
  `.env.schema`, run `bun run env:generate` in that app and commit the result. Never edit it by
  hand. `bun run env:check` (part of `verify`) regenerates every app's file and fails when it
  differs; it needs no dotenv file or secret. oxlint and oxfmt skip these files on purpose.

<!-- <<< -->

<!-- >>> apps/desktop-electron -->

- **Desktop workspace deps are devDependencies, on purpose:** `externalizeDepsPlugin` externalizes
  exactly what `dependencies` lists, and electron-builder packages exactly that. The
  `@monorepo-template/*` packages export raw TypeScript with no `dist`, so externalizing them would
  make Node `require` a `.ts` file at runtime. Keeping them in `devDependencies` bundles them into
  `out/` and keeps the source out of the shipped asar. Full reasoning in
  `docs/adr/0001-desktop-app.md`. (Electron only — the Tauri renderer is a plain Vite bundle.)

<!-- <<< -->

<!-- >>> apps/desktop-electron -->

- **No lifecycle scripts — `bun install` never downloads or compiles (sharp gotcha):** there is no
  `postinstall` anywhere, by the hub rule in `desktop/native-dependencies.md`. `electron@44.x` ships
  no `postinstall` of its own, so the ~200 MB binary is fetched explicitly by
  `apps/desktop-electron`'s `electron:install` (idempotent), which `dev`, `start`, `package:*` and
  the release workflow call first. Without it, `electron-vite dev` fails with
  `Error: Electron uninstall`. Tests, type-check and `build` need no binary. The app has no native
  modules (`node:sqlite`); adding one means an explicit `rebuild:native` script, never a
  `postinstall` (`docs/adr/0003-desktop-ci-pipelines.md`).

<!-- <<< -->

- **`bun run verify` is the one definition of green:** lint, format check, package builds,
  type-check, tests. The Lefthook pre-push runs it. No workflow runs on pull requests; the
  validation ones are `workflow_dispatch`, for rehearsing a risky change in a clean environment.
  Change the checks in `verify`, never in one caller.

<!-- >>> apps/desktop-electron apps/desktop-tauri -->

- **A desktop release verifies first:** the release workflow runs the same commands in a Linux
  `verify` job that the macOS job `needs:`.

<!-- <<< -->

<!-- >>> apps/desktop-tauri -->

- **The pre-push hook also checks Rust:** a push that touches the Tauri app's Rust core or the i18n
  catalogs runs that app's `verify:rust`.
- **Tauri bindings are generated and committed:** `apps/desktop-tauri/src/bindings.ts` comes from
  the Rust command signatures (tauri-specta). After changing a command, run `bun run bindings` in
  that app and commit the result; `ci-desktop-tauri.yml` fails on a stale file. The tauri-specta
  crates are release candidates pinned with `=` — bump all three together.

<!-- <<< -->

<!-- >>> apps/desktop-electron apps/desktop-tauri -->

- **Desktop renderers need one React (sharp gotcha):** workspace packages (e.g. `i18n` via
  `use-intl`) can resolve a different React copy than the app. A desktop app dedupes
  `react`/`react-dom` in its Vite and Vitest configs; without it the window renders blank with
  `dispatcher.useContext` on null.

<!-- <<< -->

<!-- >>> packages/convex-api packages/convex-auth-api -->

- **Convex file names are camelCase only (sharp gotcha):** every file and directory under `convex/`
  (except `_generated/`) is bundled and must match `[A-Za-z0-9_.]`. A hyphen (`employee-events.ts`,
  `_lib/my-helper.ts`) passes tsc, lint, and Vitest but fails the first `convex dev` push with
  `InvalidConfig: Invalid module path`. `packages/*/tests/modulePaths.test.ts` enforces it in
  `bun run verify`. Reasoning in the hub: [convex/](https://github.com/csdev19/general-knowledge/blob/main/convex/README.md).

<!-- <<< -->

<!-- >>> packages/web-ui -->

- **StyleX: every app's PostCSS `include` must cover web-ui (sharp gotcha):** each web app's
  `postcss.config.cjs` lists `../../packages/web-ui/src/{components,lib}/**/*.{ts,tsx}` and
  `../../packages/tokens/stylex/*.stylex.ts`. Drop `lib` and the constants that registry components
  read are never compiled: their rules point at undefined variables and components render
  unstyled, while build and type-check stay green. `packages/web-ui/src/stylex-css.test.tsx` checks
  every app's compiled stylesheet for this.
- **web-ui ships source, so import by package name:** its files import each other as
  `@monorepo-template/web-ui/...`, and `@/*` in an app means that app only. An alias shared by both
  resolves a token import to the wrong file.
- **Global CSS goes inside `@layer` (sharp gotcha):** the StyleX PostCSS plugin writes its rules
  into CSS layers, and unlayered CSS beats every layer. A plain global rule (`a { color: inherit }`,
  `* { border-color }`) silently overrides component styles. Put base rules in the `reset` layer of
  `packages/web-ui/src/styles.css`, which is declared before StyleX's layers.
- **Override web-ui components with `style`, never a `stylex.props` spread:** spreading
  `{...stylex.props(x)}` onto a component replaces its own classes, and TypeScript accepts it. A
  component sets `paddingBlock`/`paddingInline`, so `padding` on it does nothing.
- **Add web-ui components from the `@niway` registry:** `bunx shadcn@4.24.1 add @niway/<name>` in
  `packages/web-ui`, export it from `src/index.ts`, and restore the `catalog:` versions the CLI
  replaced. If it asks to overwrite a file, answer no and merge by hand; run it in a terminal,
  because without one it exits 0 and creates nothing. The copied files are excluded from `oxfmt`
  so that unchanged ones do not prompt: keep them that way. Never `--overwrite` `@niway/theme` or
  a theme: those files hold brand values. See `docs/features/stylex-web-ui.md`.

<!-- <<< -->

## Common Commands

- `bun run dev` — Start every app

<!-- >>> packages/infra-db -->

- `bun run db:push` — Push Drizzle schema to DB (run from monorepo root, NOT from `packages/infra-db/`). The `db:*` scripts wrap `varlock run --filter=DATABASE_URL` on the app whose schema declares it, so DATABASE_URL resolves exactly as the app does (dotenv files, then `.env.local`, then process env) and no other variable is validated
- `bun run db:studio` — Open Drizzle Studio to inspect DB

<!-- <<< -->

<!-- >>> scripts/env-pull.ts -->

- `bun run env:pull [--app=apps/<name>]` — generate that app's local dotenv file from Infisical `dev` (set `workspaceId` in `.infisical.json` first; refuses `--env=prod`; never writes the `.env.local` file)

<!-- <<< -->

---
name: extending-the-template
description: Use when adding, renaming or removing an app or package in this monorepo template — a new pattern, an optional add-on (like mobile, docs or a desktop runtime), a shared package, or a workflow for one of them. Also use when changing which patterns keep an existing app or package.
---

# Extending the template

## Overview

This repo is a template: `bun run customize` deletes what a generated project does not need, so
every app or package has consequences in the customizer, its tests, CI and docs, not only in its
own folder. It also links to the general-knowledge hub instead of carrying reusable knowledge, so
part of the work usually lands there.

Decisions this procedure applies: [customize](../../../docs/features/customize.md) (how the
customizer decides what stays), [ADR 0001](../../../docs/adr/0001-desktop-app.md) and
[ADR 0002](../../../docs/adr/0002-desktop-tauri-alongside-electron.md) (how an add-on is wired),
[ADR 0003](../../../docs/adr/0003-desktop-ci-pipelines.md) (where checks run).

## Step 1 — the workspace itself

- **Names:** apps are unscoped (`"name": "<folder>"`); packages are `@monorepo-template/<folder>`.
  Shared versions come from the root catalog (`"catalog:"`); workspace deps are `"workspace:*"`.
- **Declare every workspace dependency in `package.json`**, also the ones only a config file uses
  (`packages/config` in a `tsconfig.json`, `packages/tokens` in a PostCSS glob). The customizer
  follows manifests: an undeclared package gets deleted under the app.
- **React apps consuming workspace packages:** `resolve.dedupe: ["react", "react-dom"]` in the
  Vite and Vitest configs.
- **No lifecycle scripts.** No `postinstall`; a binary or native rebuild gets an explicit script
  that the paths needing it call.
- **Scripts:** `build`, `check-types` and `test` exist, so the root `verify` covers the app.
  A non-TypeScript toolchain gets its own `verify:<x>` script (see `apps/desktop-tauri`).
- **Generated output** (`dist/`, `target/`, generated code): in `.gitignore`, and in the
  `ignorePatterns` of `.oxlintrc.json` and `.oxfmtrc.json`.

## Step 2 — root wiring

- `package.json`: `dev:<app>` / `test:<app>` (plus e.g. `bundle:<app>`), and any new catalog entry.
- `lefthook.yml`: a `verify:<x>` job goes in `pre-push` with a `glob` on the app's own sources,
  between `# >>> apps/<app> (why)` and `# <<<`, so the customizer can remove it.

## Step 3 — the customizer (`scripts/customize.ts`)

It derives packages, scripts, catalog entries, workflows and marked blocks from the workspace graph,
so most changes need nothing here.

| The thing is                                | What to edit                                                                                                            |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| a package                                   | a line in `PACKAGE_PURPOSE` (it feeds the generated architecture doc)                                                   |
| an app of a pattern                         | `PATTERNS`: its folder in `apps`, after the Workers it binds to. A new pattern also gets an alias and a line in `HELP`  |
| an optional add-on on its own               | the `keepDocs` shape: a flag in `parseArgs` and `HELP`, a prompt, a boolean in `Choices`, and its folder in `makePlan`  |
| one of a set of mutually exclusive variants | a table like `DESKTOP_APPS`                                                                                             |
| a package kept although no app imports it   | the pattern's `extraPackages`                                                                                           |
| a file only the template needs              | `TEMPLATE_ONLY`                                                                                                         |
| a new variable in an `.env.schema`          | `placeholder`, when a generic string does not pass its validation; `build.env` in `turbo.json` (a test checks this one) |

## Step 4 — the customizer's tests

- `scripts/customize.test.ts`: add the app to `ALL_APPS`, and cases that keep and drop it. The
  expectations are hardcoded on purpose — an independent oracle, never derived from `PATTERNS`.
- `.github/workflows/customizer-test.yml`: when the new app or package has its own `build` or
  `check-types`, add one matrix entry that keeps it — otherwise no dispatch ever builds it
  through a real customization.

## Step 5 — workflows (ADR 0003)

- Nothing triggers on `pull_request`. A CI workflow for the app is `workflow_dispatch` only.
- A release workflow triggers on a `<app>-v*.*.*` tag. Its first job runs on Linux: the
  tag/version check and `bun run verify` (plus the app's `verify:<x>`). Every build, sign or
  publish job has `needs: verify`.
- Build on Linux whenever the toolchain can cross-compile; a macOS runner costs ~10x, Windows
  ~1.7x. Use them only for what must be built or signed there.
- Cache keys hash inputs (`bun.lock`, `Cargo.lock`), never `github.sha`. Tag jobs restore
  caches and never save them.
- The header names the tier and the condition that would move it.

## Step 6 — docs

- The app's own `README.md`.
- Root `README.md`: the patterns table, the repository tree, the scripts list, and — for a new
  stack — a row in the stack-recipe table linking its hub recipe.
- `CLAUDE.md`: import rules and any sharp gotcha, inside a `<!-- >>> apps/<app> -->` /
  `<!-- <<< -->` block with a blank line on each side.
- `.claude/skills/customize-template/SKILL.md`: its patterns table and add-ons.
- When the change introduces a choice a later reader will ask "why" about, a bullet in the
  `## Decisions` of the feature doc that owns it (`docs/features/<slug>.md`): the reason, what was
  rejected and what would reopen it. `docs/adr/` is history; do not add to it.
- Everything in English.

## Step 7 — the hub

Reusable, product-agnostic knowledge goes to general-knowledge, not into this repo's docs; this
repo links it. That covers:

- a new kind of app — one with no recipe in the hub's `stacks/README.md` table (check the
  table, not memory): a recipe there, and a row in this repo's stack-recipe table linking it;
- any lesson the work produced that other projects will hit.

**REQUIRED SUB-SKILL:** use `cs-update-knowledge-hub` for every hub change, and before renaming
or moving any hub page this repo links to.

## Step 8 — verify

```bash
bun run verify                          # lint, format, package builds, types, tests
actionlint .github/workflows/*.yml
```

Then run the customizer for real on a copy of the tracked files, for each pattern and add-on
combination the change touches (`bun run customize --pattern <p> [flags] --name my-app`),
and run the app itself (`bun run dev:<app>`).

## Common mistakes

| Mistake                                                       | Fix                                                                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------- |
| A config file uses a package the manifest does not declare    | Declare it (Step 1)                                                 |
| Add-on dropped, its scripts or hook job left behind           | Name the app's folder or package in the script; mark the hook block |
| Test expectations computed from `PATTERNS`                    | Hardcode them                                                       |
| Release matrix on macOS/Windows for a cross-compilable binary | Build on Linux                                                      |
| A `pull_request` trigger "just for this app"                  | `workflow_dispatch`; the pre-push runs `verify`                     |
| Reusable lesson written into this repo's docs                 | Hub page via `cs-update-knowledge-hub`, linked from here            |

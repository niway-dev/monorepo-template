---
title: Customize
description: How `bun run customize` turns a clone of this template into a project with one pattern.
lastVerified: 2026-12-28
paths:
  - scripts/customize.ts
  - scripts/customize-graph.ts
  - scripts/rename.ts
  - .github/workflows/customizer-test.yml
---

# Customize

## What it does

`bun run customize` keeps one architecture pattern plus the add-ons you ask for (mobile, docs,
Convex, one desktop app), deletes the rest, renames the project, and proves the result works: it
installs, formats, runs `bun run verify` and builds every kept app. `bun run customize --help`
lists the flags. Exit codes: 0 ok, 1 a step or check failed, 2 refused with nothing changed.

## How it works

1. A pattern names only its **apps**, in deploy order (`PATTERNS` in `scripts/customize.ts`).
2. `reachable` follows `workspace:` dependencies from those apps. What it reaches stays; every
   other app and package is deleted.
3. The rest is derived from what stayed:
   - root scripts that filter, enter or run something deleted are removed;
   - the catalog keeps exactly the entries some manifest uses;
   - a committed workflow is removed when it enters a deleted folder or runs a deleted script;
   - `pr-validation.yml` and `deploy-production.yml` are generated from each app's `.env.schema`;
   - marked blocks in `CLAUDE.md`, `.claude/ai-context.md` and `lefthook.yml` are removed when none
     of the paths they name is left.
4. The rename runs last and covers every spelling of the name (`my-app`, `My App`, `my_app`…).

A marked block opens with the paths it is about and stays while any of them exists:

```md
<!-- >>> apps/mobile -->

- A rule that only matters with the mobile app.

<!-- <<< -->
```

YAML uses `# >>> apps/x (why)` and `# <<<`.

## Decisions

- **Derive what stays from the workspace graph.** Hand-written `remove` lists went stale: when the
  web apps started to depend on `packages/tokens`, the list kept deleting it, and the four web
  patterns could not install. _Rejected:_ fixing the lists and adding a test, because each new
  dependency would still need the same edit twice. _Reopen when:_ a pattern needs to drop something
  its own apps depend on.
- **Keep the customizer in the repository and delete it after use.** The template stays one clone
  and one command. _Rejected for now:_ a published CLI, which would let a project remember its
  template version and choices, at the price of a package to release. _Reopen when:_ existing
  projects must receive template improvements.
- **Refuse to run when git cannot undo it.** It deletes most of the tree, so it needs a repository
  with a commit, a clean tree (`--allow-dirty` skips this one) and no git-ignored dotenv file in the
  folders it deletes. _Rejected:_ a confirmation prompt only, because agents and CI never see it.
  _Reopen when:_ customizing writes to a new folder instead of in place.
- **A source edit that finds nothing to replace stops the run.** The old version printed a warning
  and handed over a project that still trusted Expo's origins. _Rejected:_ warnings. _Reopen when:_
  the edits grow beyond the Expo ones; then move that code behind marked blocks.
- **Verification builds use placeholder values, and their output is deleted.** Varlock refuses to
  build without its variables and inlines the public ones, so a leftover `dist/` could be deployed
  pointing at a placeholder URL. _Rejected:_ skipping the app builds, which hid real failures.
  _Reopen when:_ Varlock can build without values.
- **Worker names start with the project's name.** Two projects in one Cloudflare account used to
  share `web-hono`, so the second deploy replaced the first. _Rejected:_ asking for a Worker name.
  _Reopen when:_ projects deploy to separate accounts.

## Gotchas

- The structural tests (`bun test ./scripts`, part of `verify`) hardcode what each pattern keeps, so
  a wrong graph fails them. They do not install anything: run the customizer for real, or dispatch
  `customizer-test.yml`, after changing it.
- `packages/i18n` is an extra root of the backend-only pattern: nothing imports it there yet.
- With `--docs`, the documentation site still describes every pattern. Editing it is manual.
- `docs/adr` and `docs/specs` stay in the generated project and may describe apps it lacks.

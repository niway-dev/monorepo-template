---
name: customize-template
description: Customize a fresh clone of this monorepo template. Knows the patterns, the add-ons, the command and what to check afterwards. Use when the user wants to strip down the template to only what they need, or asks which pattern to choose.
---

# Customize the template

Run the script. Never delete apps or packages by hand: it derives what must stay from the
workspace graph, and a hand edit misses the scripts, catalog, workflows and docs that go with it.

## 1. Choose

| Pattern (`--pattern`)           | Apps kept                             | Choose it when                              |
| ------------------------------- | ------------------------------------- | ------------------------------------------- |
| `hono` (client-server Hono)     | `web-hono` + `server-hono`            | web app and API deployed apart; oRPC client |
| `elysia` (client-server Elysia) | `web-elysia` + `server-elysia`        | same, with Elysia and Eden Treaty           |
| `backend` (backend only)        | `server-hono`                         | other repositories consume the service      |
| `fn` (fullstack serverFn)       | `fullstack-fn-only`                   | one web app, no separate API                |
| `convex` (fullstack + Convex)   | `fullstack-fn-and-convex`             | realtime data                               |
| `desktop` (local-first desktop) | `desktop-electron` or `desktop-tauri` | no server; data stays on the device         |

Add-ons, all off by default: `--mobile` (Expo; not with `backend` or `desktop`), `--docs`,
`--convex`, `--desktop[=electron|tauri]`.

If the user has not said which pattern, add-ons or project name they want, ask before running.

## 2. Run

The tree must be a git repository with everything committed.

```bash
bun run customize --pattern hono --name my-app --dry-run   # what stays and what goes
bun run customize --pattern hono --name my-app             # do it
```

A person in a terminal can run `bun run customize` alone and answer the questions. It ends by
installing, formatting, running `bun run verify` and building every kept app, then deletes itself.

- **Exit 2:** it refused and changed nothing. The message says why.
- **Exit 1:** a step or a check failed. Report the output. When a step failed, the message says how to
  go back.

## 3. Afterwards

- Fill in `.env.local` next to each kept app's `.env.schema`.
- With `--docs`, edit `apps/documentation`: its pages describe every pattern.
- Point the `origin` remote at the new repository, and commit.

To rename without choosing a pattern: `bun run rename my-app`.

How it works and why: [docs/features/customize.md](../../../docs/features/customize.md).

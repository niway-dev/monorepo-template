# Tasks: replace infra-env with Varlock

Spec: docs/specs/2026-12-03-varlock-env-design.md (criteria VL-1..VL-8).

## Done

- Catalog pins (varlock 1.25.0, @varlock/cloudflare-integration 1.6.4), `env = false` in bunfig.toml.
- packages/infra-env deleted; app package.json files switched to varlock deps and varlock-wrangler scripts.
- `.env.schema` in the six apps; `.env.example` removed; app .gitignore files allow `.env.schema`.
- oxfmt/oxlint ignore `**/env.generated.ts` (the file itself stays committed).
- server-hono `src/env.generated.ts` generated (`varlock codegen` works with no values).

## Left

1. Generate `src/env.generated.ts` for the other five apps; rewrite env modules as re-exports.
2. Wire Vite plugin (4 apps) and `init` import (2 servers); server-hono integration test scripts.
3. `env:check` staleness gate in scripts/ with a test, wired into root `verify`.
4. scripts/customize.ts: remove infra-env pruning and references; update tests.
5. Docs (CLAUDE.md, README, .claude/architecture.md, customize skill and command, docs site).
6. Run `bun run verify`; VL-5/VL-6 checks with dummy values.

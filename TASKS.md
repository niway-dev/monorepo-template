# Tasks: replace infra-env with Varlock

Spec: docs/specs/2026-12-03-varlock-env-design.md (criteria VL-1..VL-8).

## Done

- Catalog pins (varlock 1.25.0, @varlock/cloudflare-integration 1.6.4), Bun's own dotenv loading off.
- packages/infra-env deleted; per-app schemas, committed generated files, one-line env re-exports
  (client modules read `ENV.X` explicitly so the Vite plugin can inline it).
- Vite plugin in 4 apps, `init` import and varlock-wrangler scripts in 2 servers; server-hono
  integration scripts run through `varlock run`.
- `bun run env:check` (scripts/env-check.ts + test) in `verify`; oxfmt/oxlint ignore generated files.
- Dummy-value checks: `varlock load` ok/missing, 4 Vite builds, sentinel grep of client bundle.

## Left

1. scripts/customize.ts: remove infra-env pruning and references; update tests.
2. Docs (CLAUDE.md, README, .claude/architecture.md, customize skill and command, docs site).
3. CI workflow envs (pr-validation builds need BETTER_AUTH_URL for fullstack-fn-only).
4. Run `bun run verify` and record the exit code.

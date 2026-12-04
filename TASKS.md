# Tasks: replace infra-env with Varlock

Spec: docs/specs/2026-12-03-varlock-env-design.md (criteria VL-1..VL-8).

## Done

- Varlock pinned in the catalog, per-app schemas and committed generated types, integrations wired,
  `env:check` gate in `verify`, customizer and docs updated, `bun run verify` exits 0.

## Left (follow-ups, not part of this unit)

1. `.github/workflows/deploy-production.yml` and its generator in scripts/customize.ts still deploy
   with `cloudflare/wrangler-action` and `wrangler secret put`. That skips `varlock-wrangler`, so a
   deployed Worker has no `__VARLOCK_ENV`. Switch those steps to `bun run deploy` with the schema
   variables in the step environment.
2. `worker-configuration.d.ts` files were not regenerated (see the PR notes).
3. Run the server-hono integration tests against a real database (`bun run test:integration`).

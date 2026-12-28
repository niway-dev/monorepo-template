/// <reference types="@types/bun" />
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  pruneMarkedBlocks,
  reachable,
  readEnvSchema,
  readWorkspaces,
  staleScripts,
  unusedCatalogEntries,
  type Workspace,
} from "./customize-graph";

const ws = (dir: string, name: string, deps: Record<string, string> = {}): Workspace => ({
  dir,
  name,
  deps,
});

const REPO = [
  ws("apps/web", "web", { "@x/ui": "workspace:*", react: "19.0.0" }),
  ws("apps/api", "api", { "@x/domain": "workspace:*", hono: "catalog:" }),
  ws("packages/ui", "@x/ui", { "@x/tokens": "workspace:*" }),
  ws("packages/tokens", "@x/tokens"),
  ws("packages/domain", "@x/domain", { zod: "catalog:" }),
];

describe("reachable", () => {
  test("follows workspace dependencies transitively and leaves the rest out", () => {
    expect([...reachable(REPO, ["apps/web"])].sort()).toEqual([
      "apps/web",
      "packages/tokens",
      "packages/ui",
    ]);
  });

  test("fails on a workspace dependency that does not exist", () => {
    const broken = [ws("apps/web", "web", { "@x/gone": "workspace:*" })];
    expect(() => reachable(broken, ["apps/web"])).toThrow("@x/gone");
  });

  test("fails on a root that is not a workspace", () => {
    expect(() => reachable(REPO, ["apps/typo"])).toThrow("apps/typo");
  });
});

describe("staleScripts", () => {
  const removed = [ws("apps/web", "web"), ws("packages/ui", "@x/ui")];
  const stale = (command: string, exists = true) =>
    staleScripts({ s: command }, removed, () => exists).length === 1;

  test("drops a script that filters or enters a removed workspace", () => {
    expect(stale("turbo run dev -F web")).toBe(true);
    expect(stale("turbo run test --filter=@x/ui")).toBe(true);
    expect(stale("turbo run test --filter='@x/ui'")).toBe(true);
    expect(stale("bun run --cwd apps/web bundle")).toBe(true);
  });

  test("keeps scripts that name survivors, even with a similar name", () => {
    expect(stale("turbo run dev -F web-admin")).toBe(false);
    expect(stale("bun run --cwd apps/web-admin bundle")).toBe(false);
    expect(stale("turbo run build --filter='@x/*'")).toBe(false);
  });

  test("does not mistake another tool's --filter value for a workspace", () => {
    expect(stale("varlock run --path apps/api/ --filter=DATABASE_URL -- turbo run x")).toBe(false);
  });

  test("drops a script whose file is gone", () => {
    expect(stale("bun scripts/gone.ts", false)).toBe(true);
    expect(stale("bun scripts/here.ts", true)).toBe(false);
  });
});

test("unusedCatalogEntries lists only what no manifest references", () => {
  const catalog = { zod: "4", hono: "4", vite: "7" };
  expect(unusedCatalogEntries(catalog, [{ zod: "catalog:" }, { vite: "7.0.0" }])).toEqual([
    "hono",
    "vite",
  ]);
});

test("readEnvSchema reads names, visibility and type, and ignores the header", () => {
  const schema = `# Items marked @public are inlined.
# @defaultSensitive=true @defaultRequired=true
# ---

# Postgres connection string.
DATABASE_URL=

# Example: https://a.example.com
# @public @type=url
VITE_URL=
SECRET=
`;
  expect(readEnvSchema(schema)).toEqual([
    { name: "DATABASE_URL", isPublic: false, type: null },
    { name: "VITE_URL", isPublic: true, type: "url" },
    { name: "SECRET", isPublic: false, type: null },
  ]);
});

describe("pruneMarkedBlocks", () => {
  const text = [
    "a",
    "<!-- >>> apps/web apps/api -->",
    "either",
    "<!-- <<< -->",
    "    # >>> apps/web (customize.ts removes this block with the app)",
    "    web only",
    "    # <<<",
    "z",
  ].join("\n");

  test("keeps a block when any of its paths survives, and strips the markers", () => {
    expect(pruneMarkedBlocks(text, (p) => p === "apps/api")).toBe("a\neither\nz");
  });

  test("leaves no double blank line where a Markdown marker stood", () => {
    const md = "a\n\n<!-- >>> scripts/x.ts -->\n\nb\n\n<!-- <<< -->\n\nc";
    expect(pruneMarkedBlocks(md, () => true)).toBe("a\n\nb\n\nc");
    expect(pruneMarkedBlocks(md, () => false)).toBe("a\n\nc");
  });

  test("fails on an unclosed block instead of eating the rest of the file", () => {
    expect(() => pruneMarkedBlocks("# >>> apps/web\nx", () => false)).toThrow("apps/web");
  });
});

// The customizer deletes what no manifest reaches, so a package that only a config file names
// (a tsconfig `extends`, a PostCSS glob, a CSS `@import`) must be declared too.
test("every package a config file points at is declared in that workspace's manifest", () => {
  const root = path.resolve(import.meta.dir, "..");
  const workspaces = readWorkspaces(root);
  const patterns = ["tsconfig*.json", "*.{ts,js,cjs,mjs}", "src/**/*.css"];
  const configFiles = (dir: string) =>
    patterns
      .flatMap((p) => [...new Bun.Glob(p).scanSync({ cwd: path.join(root, dir) })])
      // The mobile one names packages to forbid importing them.
      .filter((f) => f !== "eslint.config.js");
  expect(configFiles("apps/web-hono")).toEqual(
    expect.arrayContaining(["tsconfig.json", "stylex.options.cjs"]),
  );
  const undeclared = workspaces.flatMap(({ dir, deps }) =>
    configFiles(dir).flatMap((f) => {
      const text = readFileSync(path.join(root, dir, f), "utf8");
      const byPath = [...text.matchAll(/\.\.\/(?:packages\/)?([\w-]+)\//g)].map(
        ([, name]) => `packages/${name}`,
      );
      return workspaces
        .filter((w) => byPath.includes(w.dir) || text.includes(`"${w.name}/`))
        .filter((used) => used.dir !== dir && !deps[used.name])
        .map((used) => `${dir}/${f}: ${used.name}`);
    }),
  );
  expect(undeclared).toEqual([]);
});

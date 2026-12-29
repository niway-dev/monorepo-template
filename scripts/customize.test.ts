/// <reference types="@types/bun" />
/**
 * Structural tests for the customizer.
 *
 * For each pattern we copy the current working tree into a temp dir, run the
 * customizer non-interactively with `--skip-verify` (so no install/build — this
 * stays fast), and assert the mechanical promises hold:
 *
 *   - the customizer exits 0,
 *   - exactly the expected app directories survive,
 *   - no `@monorepo-template` scope leaks past the rename,
 *   - exactly the expected packages survive, and every `workspace:` and `catalog:` reference of
 *     what survives still resolves,
 *   - scripts, workflows, hooks and agent docs name only things that exist,
 *   - no spelling of the template's name leaks past the rename.
 *
 * The expectations here are an INDEPENDENT oracle (hardcoded), not derived from
 * the customizer's own PATTERNS map, so a wrong edit to that map fails a test.
 *
 * The heavier "does the result actually build?" check runs per-pattern in the
 * `customizer-test.yml` workflow, which runs the customizer for real.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { readEnvSchema } from "./customize-graph";

const ROOT = path.resolve(import.meta.dir, "..");
const SCOPE = "@monorepo-template";

// Every top-level app the pristine template ships. Anything not "kept" by a
// case must be gone after customization.
const ALL_APPS = [
  "apps/web-elysia",
  "apps/server-elysia",
  "apps/web-hono",
  "apps/server-hono",
  "apps/fullstack-fn-only",
  "apps/fullstack-fn-and-convex",
  "apps/mobile",
  "apps/mobile-convex",
  "apps/documentation",
  "apps/desktop-electron",
  "apps/desktop-tauri",
];

type DesktopRuntime = "electron" | "tauri";

// What each desktop app owns outside its own directory. Hardcoded on purpose:
// this is the independent oracle, not the customizer's DESKTOP_APPS map.
const DESKTOP: Record<DesktopRuntime, { app: string; scripts: string[]; workflows: string[] }> = {
  electron: {
    app: "apps/desktop-electron",
    scripts: ["dev:desktop-electron", "test:desktop-electron"],
    workflows: [
      ".github/workflows/ci-desktop-electron.yml",
      ".github/workflows/release-desktop-electron.yml",
    ],
  },
  tauri: {
    app: "apps/desktop-tauri",
    scripts: ["dev:desktop-tauri", "test:desktop-tauri", "bundle:desktop-tauri"],
    workflows: [
      ".github/workflows/ci-desktop-tauri.yml",
      ".github/workflows/release-desktop-tauri.yml",
    ],
  },
};

interface Case {
  pattern: string;
  mobile: boolean;
  docs: boolean;
  /** The desktop runtime to keep, or `null` for none. */
  desktop: DesktopRuntime | null;
  /** Keep the Convex package in a pattern that does not use it. */
  convex?: boolean;
  /** App dirs expected to survive (independent of the customizer's own config). */
  keep: string[];
  /** Exactly the packages expected to survive, sorted. */
  packages: string;
  /** The app dir the generated CI should build. */
  ciApp: string;
}

const CASES: Case[] = [
  {
    pattern: "client-server-hono",
    mobile: true,
    docs: true,
    desktop: null,
    keep: ["apps/web-hono", "apps/server-hono", "apps/mobile", "apps/documentation"],
    packages: "application config domain infra-auth infra-cloudflare infra-db tokens web-ui",
    ciApp: "apps/web-hono",
  },
  {
    pattern: "client-server-elysia",
    mobile: false,
    docs: false,
    desktop: null,
    keep: ["apps/web-elysia", "apps/server-elysia"],
    packages: "application config domain infra-auth infra-cloudflare infra-db tokens web-ui",
    ciApp: "apps/web-elysia",
  },
  {
    pattern: "server-only-hono",
    mobile: false,
    docs: false,
    desktop: null,
    keep: ["apps/server-hono"],
    packages: "application config domain i18n infra-auth infra-db",
    ciApp: "apps/server-hono",
  },
  {
    pattern: "fullstack-fn-only",
    mobile: true,
    docs: false,
    desktop: null,
    keep: ["apps/fullstack-fn-only", "apps/mobile"],
    packages: "application config domain infra-auth infra-db tokens web-ui",
    ciApp: "apps/fullstack-fn-only",
  },
  {
    pattern: "fullstack-fn-and-convex",
    mobile: true,
    docs: false,
    desktop: null,
    // This pattern pairs with mobile-convex, not the plain mobile app.
    keep: ["apps/fullstack-fn-and-convex", "apps/mobile-convex"],
    packages:
      "application config convex-api convex-auth-api domain infra-auth infra-db tokens web-ui",
    ciApp: "apps/fullstack-fn-and-convex",
  },
  {
    // The desktop app as an optional add-on to a web pattern: it must coexist
    // with the web/server apps and rescue the i18n + tokens packages.
    pattern: "client-server-hono",
    mobile: false,
    docs: false,
    desktop: "electron",
    keep: ["apps/web-hono", "apps/server-hono", "apps/desktop-electron"],
    packages: "application config domain i18n infra-auth infra-cloudflare infra-db tokens web-ui",
    ciApp: "apps/web-hono",
  },
  {
    pattern: "client-server-hono",
    mobile: false,
    docs: false,
    desktop: "tauri",
    keep: ["apps/web-hono", "apps/server-hono", "apps/desktop-tauri"],
    packages: "application config domain i18n infra-auth infra-cloudflare infra-db tokens web-ui",
    ciApp: "apps/web-hono",
  },
  {
    // Backend-only drops the frontend catalog (vite, the React plugin); a kept
    // desktop app still needs those entries.
    pattern: "server-only-hono",
    mobile: false,
    docs: false,
    desktop: "tauri",
    keep: ["apps/server-hono", "apps/desktop-tauri"],
    packages: "application config domain i18n infra-auth infra-db tokens",
    ciApp: "apps/server-hono",
  },
  {
    // The desktop-only pattern: no server, no web client, no infra-*.
    pattern: "desktop-local-first",
    mobile: false,
    docs: false,
    desktop: "electron",
    keep: ["apps/desktop-electron"],
    packages: "application domain i18n tokens",
    ciApp: "apps/desktop-electron",
  },
  {
    pattern: "desktop-local-first",
    mobile: false,
    docs: false,
    desktop: "tauri",
    keep: ["apps/desktop-tauri"],
    packages: "application domain i18n tokens",
    ciApp: "apps/desktop-tauri",
  },
  {
    pattern: "fullstack-fn-and-convex",
    mobile: false,
    docs: false,
    desktop: null,
    keep: ["apps/fullstack-fn-and-convex"],
    packages: "application config convex-api domain infra-auth infra-db tokens web-ui",
    ciApp: "apps/fullstack-fn-and-convex",
  },
  {
    // Convex as an add-on: its package needs the catalog entries and scripts its own
    // pattern would keep.
    pattern: "client-server-elysia",
    mobile: true,
    docs: false,
    desktop: null,
    convex: true,
    keep: ["apps/web-elysia", "apps/server-elysia", "apps/mobile"],
    packages:
      "application config convex-api domain infra-auth infra-cloudflare infra-db tokens web-ui",
    ciApp: "apps/web-elysia",
  },
];

const tmpDirs: string[] = [];

afterAll(() => {
  for (const dir of tmpDirs) rmSync(dir, { recursive: true, force: true });
});

// A git hook exports GIT_DIR and friends, and every git command below would then act on the
// real repository instead of the temp one.
const ENV = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
) as Record<string, string>;

function git(cwd: string, ...args: string[]): string {
  const proc = Bun.spawnSync(["git", ...args], { cwd, env: ENV, stdout: "pipe", stderr: "pipe" });
  if (proc.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${proc.stderr}`);
  return proc.stdout.toString();
}

function tempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "customize-test-"));
  tmpDirs.push(dir);
  return dir;
}

/** A committed snapshot of the working tree; each test clones it. */
let snapshot = "";

beforeAll(() => {
  snapshot = tempDir();
  // Untracked files count too, so a new file does not have to be staged to be tested.
  const files = git(ROOT, "ls-files", "--cached", "--others", "--exclude-standard");
  for (const rel of new Set(files.trim().split("\n"))) {
    const src = path.join(ROOT, rel);
    if (!existsSync(src)) continue; // deleted-but-tracked file mid-edit
    const dest = path.join(snapshot, rel);
    mkdirSync(path.dirname(dest), { recursive: true });
    cpSync(src, dest);
  }
  git(snapshot, "init", "-q");
  // The commit below would start `git maintenance` in the background, which repacks the objects
  // while the first test is cloning them ("unable to read tree").
  git(snapshot, "config", "maintenance.auto", "false");
  git(snapshot, "add", "-A");
  const identity = ["-c", "user.name=test", "-c", "user.email=test@example.com"];
  git(snapshot, ...identity, "-c", "core.hooksPath=/dev/null", "commit", "-qm", "snapshot");
});

/** A clean clone of the snapshot, like the one a new project starts from. */
function materialize(): string {
  const dir = tempDir();
  git(dir, "clone", "-q", snapshot, ".");
  return dir;
}

function customize(dir: string, args: string[], env: Record<string, string> = {}) {
  const proc = Bun.spawnSync([process.execPath, "scripts/customize.ts", ...args], {
    cwd: dir,
    env: { ...ENV, ...env },
    stdin: "ignore",
    stdout: "pipe",
    stderr: "pipe",
    timeout: 30_000,
  });
  return { exitCode: proc.exitCode, output: `${proc.stdout}${proc.stderr}` };
}

type Manifest = {
  name: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

function readManifest(dir: string, rel: string): Manifest {
  return JSON.parse(readFileSync(path.join(dir, rel, "package.json"), "utf-8"));
}

function allDeps(manifest: Manifest): Record<string, string> {
  return { ...manifest.dependencies, ...manifest.devDependencies };
}

/** Every surviving `apps/*` and `packages/*` folder. */
function workspaceDirs(dir: string): string[] {
  return ["apps", "packages"].flatMap((parent) =>
    existsSync(path.join(dir, parent))
      ? readdirSync(path.join(dir, parent)).map((name) => `${parent}/${name}`)
      : [],
  );
}

/** All file contents in `dir`, excluding installer/VCS noise. */
function allFiles(dir: string): string[] {
  const out: string[] = [];
  // bun.lock is tracked but the rename step leaves it alone (it is regenerated by
  // `bun install`, which --skip-verify skips), so it still holds the old scope.
  const skip = new Set([
    "node_modules",
    ".git",
    ".turbo",
    "dist",
    ".output",
    "bun.lock",
    "bun.lockb",
  ]);
  const walk = (d: string) => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue;
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else out.push(full);
    }
  };
  walk(dir);
  return out;
}

describe("customizer produces a clean project per pattern", () => {
  for (const c of CASES) {
    const extras = [
      c.mobile && "+mobile",
      c.docs && "+docs",
      c.desktop && `+${c.desktop}`,
      c.convex && "+convex",
    ];
    test([c.pattern, ...extras.filter(Boolean)].join(" "), () => {
      const dir = materialize();

      const args = [
        "--pattern",
        c.pattern,
        c.mobile ? "--mobile" : "--no-mobile",
        c.docs ? "--docs" : "--no-docs",
        c.desktop ? `--desktop=${c.desktop}` : "--no-desktop",
        ...(c.convex ? ["--convex"] : []),
        "--name",
        "test-scope",
        "--yes",
        "--skip-verify",
      ];
      const result = customize(dir, args);

      // 1. Exit 0.
      expect(result.exitCode, result.output).toBe(0);

      // 2. Exactly the expected apps survive.
      for (const app of c.keep) {
        expect(existsSync(path.join(dir, app)), `expected ${app} to be kept`).toBe(true);
      }
      for (const app of ALL_APPS) {
        if (c.keep.includes(app)) continue;
        expect(existsSync(path.join(dir, app)), `expected ${app} to be removed`).toBe(false);
      }

      // 3. No leftover @monorepo-template scope anywhere.
      const offenders = allFiles(dir).filter((f) => {
        try {
          return readFileSync(f, "utf-8").includes(SCOPE);
        } catch {
          return false;
        }
      });
      expect(offenders.map((f) => path.relative(dir, f))).toEqual([]);

      // 4. Root package.json renamed to the new scope.
      const rootPkg = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf-8"));
      expect(rootPkg.name).toBe("test-scope");

      // 5. Generated CI builds this pattern's app.
      const ci = readFileSync(path.join(dir, ".github/workflows/pr-validation.yml"), "utf-8");
      expect(ci).toContain(`working-directory: ${c.ciApp}`);

      // 6. The regenerated architecture doc references no deleted app. Match the
      // path as a whole token so "apps/mobile" does not flag "apps/mobile-convex".
      const arch = readFileSync(path.join(dir, ".claude/architecture.md"), "utf-8");
      for (const app of ALL_APPS) {
        if (c.keep.includes(app)) continue;
        const asToken = new RegExp(`${app.replace("/", "\\/")}(?![\\w-])`);
        expect(asToken.test(arch), `architecture.md still references ${app}`).toBe(false);
      }

      // 7. Dropping mobile must also strip @better-auth/expo from a kept server
      // app — its catalog entry is gone, so a leftover reference breaks install.
      if (!c.mobile) {
        const serverApp = c.keep.find((a) => a.startsWith("apps/server"));
        if (serverApp) {
          for (const rel of ["package.json", "src/lib/auth.ts"]) {
            const contents = readFileSync(path.join(dir, serverApp, rel), "utf-8");
            expect(
              contents,
              `${serverApp}/${rel} still references @better-auth/expo`,
            ).not.toContain("@better-auth/expo");
          }
        }
      }

      // 8. `test:web` filters the web-ui package, so it must survive iff web-ui
      // does — the backend-only pattern drops both.
      const keepsWebUi = existsSync(path.join(dir, "packages/web-ui"));
      expect(Boolean(rootPkg.scripts?.["test:web"]), "test:web vs web-ui presence").toBe(
        keepsWebUi,
      );

      // 8b. A kept feature doc names only paths the project has, and the tokens
      // README links only to files that survived.
      const featureDocs = path.join(dir, "docs/features");
      for (const doc of existsSync(featureDocs) ? readdirSync(featureDocs) : []) {
        const [, frontmatter = ""] = readFileSync(path.join(featureDocs, doc), "utf-8").split(
          "---",
        );
        for (const [, rel = ""] of frontmatter.matchAll(/^ {2}- (.+)$/gm)) {
          expect(existsSync(path.join(dir, rel)), `${doc} names ${rel}`).toBe(true);
        }
      }
      const tokensReadme = path.join(dir, "packages/tokens/README.md");
      if (existsSync(tokensReadme)) {
        for (const [, link = ""] of readFileSync(tokensReadme, "utf-8").matchAll(
          /\]\((\.[^)#]+)[^)]*\)/g,
        )) {
          expect(existsSync(path.join(path.dirname(tokensReadme), link)), link).toBe(true);
        }
      }

      // 9. The integration scripts target the Hono API app, so they survive iff
      // apps/server-hono does.
      const keepsServerHono = existsSync(path.join(dir, "apps/server-hono"));
      expect(
        Boolean(rootPkg.scripts?.["test:integration"]),
        "test:integration vs server-hono presence",
      ).toBe(keepsServerHono);

      // 9b. The db scripts resolve DATABASE_URL through Varlock from the kept
      // data app, exactly as the app does (dotenv files, then process env). The
      // desktop-only pattern has no infra-db, so it has no db scripts at all.
      const dbApp = c.keep.find((a) => /^apps\/(server|fullstack)-/.test(a));
      for (const key of ["db:push", "db:studio", "db:generate", "db:migrate"]) {
        const script = rootPkg.scripts?.[key];
        if (c.pattern === "desktop-local-first") {
          expect(script, `${key} on desktop`).toBeUndefined();
          continue;
        }
        expect(script, key).toStartWith(`varlock run --path ${dbApp}/ `);
        expect(script, `${key} still uses dotenvx`).not.toContain("dotenvx");
      }
      expect(
        Boolean(rootPkg.devDependencies?.varlock),
        "root varlock devDependency vs desktop-only",
      ).toBe(c.pattern !== "desktop-local-first");

      // 10. Exactly the expected packages survive: nothing a kept app needs is gone, and
      // nothing unused is left.
      expect(readdirSync(path.join(dir, "packages")).sort().join(" ")).toBe(c.packages);

      // 10b. Every workspace and catalog reference resolves, and no catalog entry is unused.
      const manifests = [".", ...workspaceDirs(dir)].map((rel) => readManifest(dir, rel));
      const names = new Set(manifests.map((m) => m.name));
      const usedCatalog = new Set<string>();
      for (const manifest of manifests) {
        for (const [name, version] of Object.entries(allDeps(manifest))) {
          if (version.startsWith("workspace:")) {
            expect(names.has(name), `${manifest.name} -> ${name}`).toBe(true);
          }
          if (version.startsWith("catalog:")) usedCatalog.add(name);
        }
      }
      expect(Object.keys(rootPkg.workspaces.catalog).sort()).toEqual([...usedCatalog].sort());

      // 10c. Every root script names workspaces, folders and files that exist.
      for (const [key, command] of Object.entries(rootPkg.scripts as Record<string, string>)) {
        // Varlock has a --filter too, for variables.
        const turbo = command.split("turbo run").slice(1).join(" ");
        for (const [, target] of turbo.matchAll(
          /(?<=\s)(?:-F\s+|--filter[=\s])'?([^\s'*]+)(?=[\s']|$)/g,
        )) {
          expect(names.has(target!), `script ${key} filters ${target}`).toBe(true);
        }
        for (const [file] of command.matchAll(/(?:scripts|apps|packages)\/[\w./-]+/g)) {
          expect(existsSync(path.join(dir, file)), `script ${key} uses ${file}`).toBe(true);
        }
      }

      // 10d. The files that steer people, agents and CI name only paths that exist.
      const guides = [
        "CLAUDE.md",
        "README.md",
        "lefthook.yml",
        "bunfig.toml",
        ".claude/ai-context.md",
        ".claude/architecture.md",
        ".claude/skills/feature-docs/SKILL.md",
        ...readdirSync(path.join(dir, ".github/workflows")).map((f) => `.github/workflows/${f}`),
      ];
      const deadPaths = guides.flatMap((guide) => {
        const text = readFileSync(path.join(dir, guide), "utf-8");
        return [
          ...text.matchAll(
            /(?<![\w/.-])(?:apps|packages|docs|scripts)\/[\w./-]*\w(?![\w*<{-]|\/[*<{])/g,
          ),
        ]
          .map(([ref]) => ref)
          .filter(
            (ref) => !existsSync(path.join(dir, ref)) && !/\/(dist|out|release|target)\b/.test(ref),
          )
          .map((ref) => `${guide}: ${ref}`);
      });
      expect(deadPaths).toEqual([]);

      // 10e. The template's machinery is gone: the customizer, its tests and its workflow.
      const machinery = [
        ...readdirSync(path.join(dir, "scripts")),
        ...readdirSync(path.join(dir, ".github/workflows")),
      ];
      expect(machinery.filter((f) => /customiz|rename/.test(f))).toEqual([]);
      expect(existsSync(path.join(dir, ".github/workflows/pr-integration.yml"))).toBe(
        c.keep.includes("apps/server-hono"),
      );

      // 10f. No other spelling of the template's name survives in code or config.
      const spellings = /Monorepo Template|monorepo_template|monorepotemplate/i;
      const misnamed = allFiles(dir).filter((f) => spellings.test(readFileSync(f, "utf-8")));
      expect(misnamed.map((f) => path.relative(dir, f))).toEqual([]);

      // 10g. Worker names carry the project's name, so two projects in one Cloudflare
      // account do not overwrite each other, and a service binding names a Worker that exists.
      const workers = c.keep
        .filter((a) => existsSync(path.join(dir, a, "wrangler.jsonc")))
        .map((a) => readFileSync(path.join(dir, a, "wrangler.jsonc"), "utf-8"));
      const workerNames = workers.map((w) => /"name": "([^"]+)"/.exec(w)![1]!);
      for (const name of workerNames) expect(name).toStartWith("test-scope-");
      for (const worker of workers) {
        const service = /"service": "([^"]+)"/.exec(worker)?.[1];
        if (service) expect(workerNames).toContain(service);
      }

      // 10k. Removing marked blocks leaves no heading without content, and no rule about the
      // Rust core in a project without Tauri.
      for (const guide of ["CLAUDE.md", "README.md", ".claude/ai-context.md"]) {
        const text = readFileSync(path.join(dir, guide), "utf-8");
        const lines = text
          .replace(/^```[\s\S]*?^```/gm, "code")
          .split("\n")
          .filter(Boolean);
        const level = (line = "# end") => /^#+(?= )/.exec(line)?.[0].length ?? Infinity;
        const empty = lines.filter(
          (l, i) => level(l) < Infinity && level(lines[i + 1]) <= level(l),
        );
        expect(empty, guide).toEqual([]);
        if (c.desktop !== "tauri") expect(text, guide).not.toContain("verify:rust");
      }

      // 10h. Workflows are valid: GitHub rejects an env value that is not a scalar, and a
      // Worker with a service binding cannot deploy before the Worker it binds to.
      for (const file of readdirSync(path.join(dir, ".github/workflows"))) {
        const workflow = Bun.YAML.parse(
          readFileSync(path.join(dir, ".github/workflows", file), "utf-8"),
        ) as { jobs: Record<string, { steps?: { env?: object; "working-directory"?: string }[] }> };
        for (const step of Object.values(workflow.jobs).flatMap((job) => job.steps ?? [])) {
          for (const [key, value] of Object.entries(step.env ?? {})) {
            expect(typeof value, `${file} env ${key}`).not.toBe("object");
          }
        }
      }
      if (c.pattern.startsWith("client-server")) {
        const deploy = readFileSync(
          path.join(dir, ".github/workflows/deploy-production.yml"),
          "utf-8",
        );
        const deployOf = (app: string) => deploy.indexOf(`Deploy ${app} `);
        expect(deployOf(c.keep[1]!)).toBeGreaterThan(-1);
        expect(deployOf(c.keep[1]!)).toBeLessThan(deployOf(c.keep[0]!));
      }

      // 10i. With no Expo client left, no server keeps trusting Expo's origins.
      if (!c.mobile) {
        const server = c.keep.find((a) => a.startsWith("apps/server"));
        if (server) {
          for (const rel of ["src/index.ts", "src/lib/auth.ts"]) {
            expect(readFileSync(path.join(dir, server, rel), "utf-8"), rel).not.toContain("exp://");
          }
        }
      }

      // 10j. Every `bun run <script>` the guides teach exists in some manifest, and nothing
      // reads secrets from Infisical when no app declares variables.
      const scriptNames = new Set(
        allFiles(dir)
          .filter((f) => path.basename(f) === "package.json")
          .flatMap((f) => Object.keys(JSON.parse(readFileSync(f, "utf-8")).scripts ?? {})),
      );
      for (const guide of ["CLAUDE.md", "README.md", ".claude/ai-context.md"]) {
        const text = readFileSync(path.join(dir, guide), "utf-8");
        for (const [, name] of text.matchAll(/bun run ([a-z][\w:-]*)/g)) {
          expect(scriptNames.has(name!), `${guide}: bun run ${name}`).toBe(true);
        }
      }
      const readsEnv = c.keep.some((app) => existsSync(path.join(dir, app, ".env.schema")));
      for (const file of ["scripts/env-pull.ts", "scripts/env-pull.test.ts", ".infisical.json"]) {
        expect(existsSync(path.join(dir, file)), file).toBe(readsEnv);
      }

      for (const runtime of Object.keys(DESKTOP) as DesktopRuntime[]) {
        const kept = c.desktop === runtime;
        const { scripts, workflows } = DESKTOP[runtime];

        // 11. Each desktop app's scripts filter that app; a leftover filter
        // matching nothing makes turbo fail.
        for (const script of scripts) {
          expect(Boolean(rootPkg.scripts?.[script]), `${script} vs ${runtime} presence`).toBe(kept);
        }

        // 12. The desktop workflows are committed files, not generated ones, so
        // they have to be deleted by hand when their app goes.
        for (const workflow of workflows) {
          expect(existsSync(path.join(dir, workflow)), `${workflow} vs ${runtime} presence`).toBe(
            kept,
          );
        }
      }

      // 12g. Template-maintenance skills go with the customizer they describe.
      for (const skill of ["customize-template", "extending-the-template"]) {
        expect(existsSync(path.join(dir, ".claude/skills", skill)), `${skill} skill`).toBe(false);
      }

      // 12a. No lifecycle scripts: `bun install` must not download or compile
      // anything (hub: desktop/native-dependencies.md).
      expect(rootPkg.scripts?.postinstall, "root postinstall").toBeUndefined();

      // 12c. The Tauri pre-push job survives exactly when the app does — otherwise
      // every push would run a script that no longer exists.
      const hooks = readFileSync(path.join(dir, "lefthook.yml"), "utf-8");
      expect(hooks.includes("verify:rust"), "lefthook verify-rust vs tauri").toBe(
        c.desktop === "tauri",
      );
      expect(hooks, "pre-push runs verify").toContain("bun run verify");

      // 12d. No cache key is minted per commit (hub: actions-cache-lifecycle.md), and
      // the generated PR check restores the install and turbo caches.
      const workflowsDir = path.join(dir, ".github/workflows");
      for (const file of readdirSync(workflowsDir)) {
        const body = readFileSync(path.join(workflowsDir, file), "utf-8");
        expect(/key:.*github\.sha/.test(body), `${file} keys a cache on github.sha`).toBe(false);
      }
      expect(ci, "pr-validation caches bun").toContain("~/.bun/install/cache");
      expect(ci, "pr-validation caches turbo").toContain("path: .turbo");

      // 12f. Nothing runs on pull requests (hub: release-gated-verification.md) — the
      // pre-push `verify` is the gate for a single-owner repository.
      for (const file of readdirSync(workflowsDir)) {
        const body = readFileSync(path.join(workflowsDir, file), "utf-8");
        expect(/^\s+pull_request:/m.test(body), `${file} runs on pull_request`).toBe(false);
      }

      // 12e. Every kept release workflow is gated by a verify job (hub R1).
      for (const file of readdirSync(workflowsDir)) {
        if (!file.startsWith("release-")) continue;
        const body = readFileSync(path.join(workflowsDir, file), "utf-8");
        expect(body, `${file} has no needs: verify`).toContain("needs: verify");
      }

      // 12b. A kept desktop app keeps every catalog entry it references, even
      // when the pattern would otherwise drop it (backend-only drops vite).
      if (c.desktop) {
        const appPkg = JSON.parse(
          readFileSync(path.join(dir, DESKTOP[c.desktop].app, "package.json"), "utf-8"),
        );
        const deps = { ...appPkg.dependencies, ...appPkg.devDependencies } as Record<
          string,
          string
        >;
        for (const [name, version] of Object.entries(deps)) {
          if (!version.startsWith("catalog:")) continue;
          expect(rootPkg.workspaces.catalog[name], `catalog entry ${name}`).toBeDefined();
        }
      }

      // 13. A pattern with nothing to deploy to a Worker must not ship a
      // Cloudflare deploy workflow.
      const deployPath = path.join(dir, ".github/workflows/deploy-production.yml");
      expect(existsSync(deployPath), "deploy-production.yml vs deployable pattern").toBe(
        c.pattern !== "desktop-local-first",
      );

      // 13b. Deploys go through `varlock-wrangler deploy` (the app's `deploy` script),
      // the only path that uploads the __VARLOCK_ENV secret. wrangler-action's
      // `secrets:` list would skip it, so the Worker would have no resolved env.
      if (c.pattern !== "desktop-local-first") {
        const deploy = readFileSync(deployPath, "utf-8");
        expect(deploy, "deploy workflow vs wrangler-action").not.toContain("wrangler-action");
        const deployRuns = deploy.split("run: bun run deploy").length - 1;
        const deployedApps = c.keep.filter((a) => existsSync(path.join(dir, a, "wrangler.jsonc")));
        expect(deployRuns, "bun run deploy steps").toBe(deployedApps.length);
        for (const app of deployedApps) {
          const pkg = JSON.parse(readFileSync(path.join(dir, app, "package.json"), "utf-8"));
          expect(pkg.scripts.deploy, `${app} deploy script`).toBe("varlock-wrangler deploy");
          expect(pkg.devDependencies?.wrangler, `${app} wrangler devDependency`).toBeDefined();
          expect(deploy, `${app} deploy step`).toContain(`working-directory: ${app}`);
        }
      }

      // 14. The Zod env package is gone from the template, so no pattern may
      // recreate it or reference it, and no generated text may point at the old
      // example files the schemas replaced.
      expect(existsSync(path.join(dir, "packages/infra-env")), "packages/infra-env").toBe(false);
      // The ADR and spec that record the removal name it, so they are exempt, as is
      // this file (it holds the needle) and the TASKS.md work log.
      const infraEnvRefs = allFiles(dir).filter((f) => {
        const rel = path.relative(dir, f);
        if (rel.startsWith("docs/adr/") || rel.startsWith("docs/specs/")) return false;
        if (rel === "scripts/customize.test.ts" || rel === "TASKS.md") return false;
        try {
          return readFileSync(f, "utf-8").includes("infra-env");
        } catch {
          return false;
        }
      });
      expect(infraEnvRefs.map((f) => path.relative(dir, f))).toEqual([]);
      const readme = readFileSync(path.join(dir, "README.md"), "utf-8");
      expect(readme, "README still tells the user to copy .env.example").not.toContain(
        ".env.example ->",
      );

      // 15. A kept Cloudflare app keeps its Varlock schema and generated types,
      // and every `catalog:` dependency of a kept app still resolves (a Varlock
      // entry removed while an app needs it breaks `bun install`).
      for (const app of c.keep) {
        const pkgPath = path.join(dir, app, "package.json");
        if (!existsSync(pkgPath)) continue;
        const appPkg = JSON.parse(readFileSync(pkgPath, "utf-8"));
        const usesVarlock = Boolean(appPkg.dependencies?.varlock);
        if (usesVarlock) {
          expect(existsSync(path.join(dir, app, ".env.schema")), `${app} .env.schema`).toBe(true);
          expect(
            existsSync(path.join(dir, app, "src/env.generated.ts")),
            `${app} src/env.generated.ts`,
          ).toBe(true);
        }
        const appDeps = { ...appPkg.dependencies, ...appPkg.devDependencies } as Record<
          string,
          string
        >;
        for (const [name, version] of Object.entries(appDeps)) {
          if (!version.startsWith("catalog:")) continue;
          expect(rootPkg.workspaces.catalog[name], `${app} catalog entry ${name}`).toBeDefined();
        }
      }
      // The desktop-only pattern has no Cloudflare app, so Varlock leaves the catalog.
      if (c.pattern === "desktop-local-first") {
        expect(rootPkg.workspaces.catalog.varlock, "varlock catalog entry").toBeUndefined();
        expect(
          rootPkg.workspaces.catalog["@varlock/cloudflare-integration"],
          "cloudflare-integration catalog entry",
        ).toBeUndefined();
      }
    }, 60_000);
  }
});

describe("the customizer refuses unsafe or unclear runs", () => {
  const ok = ["--pattern", "hono", "--name", "test-scope", "--skip-verify"];

  test.each([
    [["--pattern"], "--pattern"],
    [["--pattern", "hono", "--name"], "--name"],
    [["--pattern", "hono", "--name", "--skip-verify"], "--name"],
    [["--pattern", "nope"], "nope"],
    [["--pattern", "hono", "--name", "My App"], "My App"],
    // Would give the root package the same name as apps/server-hono.
    [["--pattern", "hono", "--name", "server-hono"], "server-hono"],
    // A flag without a pattern used to be ignored, silently.
    [["--name", "test-scope"], "--pattern"],
    // No terminal: the prompts used to loop forever.
    [[], "--pattern"],
  ])("%j exits 2", (args, mention) => {
    const dir = materialize();
    const result = customize(dir, args);
    expect(result.exitCode, result.output.slice(-500)).toBe(2);
    expect(result.output).toContain(mention);
    expect(git(dir, "status", "--porcelain")).toBe("");
  });

  test("uncommitted work is not touched", () => {
    const dir = materialize();
    writeFileSync(path.join(dir, "apps/web-elysia/new.ts"), "export {};\n");
    const result = customize(dir, ok);
    expect(result.exitCode).toBe(2);
    expect(result.output).toContain("--allow-dirty");
    expect(existsSync(path.join(dir, "apps/web-elysia/new.ts"))).toBe(true);
    expect(customize(dir, [...ok, "--allow-dirty"]).exitCode).toBe(0);
  });

  test("a git-ignored .env in an app about to be deleted is not lost", () => {
    const dir = materialize();
    writeFileSync(path.join(dir, "apps/web-elysia/.env.local"), "A=1\n");
    const result = customize(dir, ok);
    expect(result.exitCode).toBe(2);
    expect(result.output).toContain("apps/web-elysia/.env.local");
    expect(existsSync(path.join(dir, "apps/web-elysia/.env.local"))).toBe(true);
  });

  test("a folder without git has no way back, so it is refused", () => {
    const dir = materialize();
    rmSync(path.join(dir, ".git"), { recursive: true });
    const result = customize(dir, ok);
    expect(result.exitCode).toBe(2);
    expect(existsSync(path.join(dir, "apps/web-elysia"))).toBe(true);
  });

  test("--dry-run changes nothing", () => {
    const dir = materialize();
    const result = customize(dir, [...ok, "--dry-run"]);
    expect(result.exitCode).toBe(0);
    expect(result.output).toContain("packages/i18n");
    expect(git(dir, "status", "--porcelain")).toBe("");
  });

  test("a failed install stops the run and is reported as such", () => {
    const dir = materialize();
    const bin = tempDir();
    writeFileSync(path.join(bin, "bun"), '#!/bin/sh\necho "fake bun $*"\nexit 1\n');
    chmodSync(path.join(bin, "bun"), 0o755);
    const result = customize(dir, ["--pattern", "hono", "--name", "test-scope"], {
      PATH: `${bin}:${process.env.PATH}`,
    });
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("fake bun install");
    expect(result.output).not.toContain("fake bun run");
  });
});

test("the template's own validation workflow runs `verify` and sets only declared variables", () => {
  const workflow = Bun.YAML.parse(
    readFileSync(path.join(ROOT, ".github/workflows/pr-validation.yml"), "utf-8"),
  ) as {
    jobs: {
      validate: { steps: { run?: string; env?: object; "working-directory"?: string }[] };
    };
  };
  const { steps } = workflow.jobs.validate;
  expect(steps.map((step) => step.run)).toContain("bun run verify");
  for (const { "working-directory": app, env } of steps) {
    if (!app) continue;
    const schema = path.join(ROOT, app, ".env.schema");
    const items = existsSync(schema) ? readEnvSchema(readFileSync(schema, "utf-8")) : [];
    const declared = new Set(items.map((item) => item.name));
    expect(
      Object.keys(env ?? {}).filter((key) => !declared.has(key)),
      app,
    ).toEqual([]);
  }
});

describe("the standalone rename", () => {
  const rename = (dir: string, args: string[], env: Record<string, string> = {}) => {
    const proc = Bun.spawnSync([process.execPath, "scripts/rename.ts", ...args], {
      cwd: dir,
      env: { ...ENV, ...env },
      stdout: "pipe",
      stderr: "pipe",
    });
    return { exitCode: proc.exitCode, output: `${proc.stdout}${proc.stderr}` };
  };

  test("refuses the name of an existing workspace before it changes a file", () => {
    const dir = materialize();
    const result = rename(dir, ["server-hono", "--skip-install"]);
    expect(result.exitCode, result.output.slice(-500)).toBe(2);
    expect(git(dir, "status", "--porcelain")).toBe("");
  });

  // A shorter or longer name moves line breaks, and `verify` checks the format.
  test("formats after it installs", () => {
    const dir = materialize();
    const bin = tempDir();
    writeFileSync(path.join(bin, "bun"), '#!/bin/sh\necho "fake bun $*"\n');
    chmodSync(path.join(bin, "bun"), 0o755);
    const result = rename(dir, ["my-app"], { PATH: `${bin}:${process.env.PATH}` });
    expect(result.exitCode, result.output.slice(-500)).toBe(0);
    expect(result.output).toMatch(/fake bun install[\s\S]*fake bun run format/);
  });
});

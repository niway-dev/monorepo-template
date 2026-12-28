#!/usr/bin/env bun
/// <reference types="@types/bun" />
/**
 * Turns a fresh clone of the template into a project with one architecture pattern.
 *
 * Usage: bun run customize          (asks)
 *        bun run customize --help   (flags, for CI and agents)
 *
 * A pattern only names its apps. Which packages, scripts, catalog entries, workflows and
 * paragraphs survive is derived from the workspace graph (customize-graph.ts), so adding a
 * dependency to an app needs no change here. Decisions: docs/features/customize.md.
 */

import {
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import {
  type EnvItem,
  manifestDeps,
  pruneMarkedBlocks,
  reachable,
  readEnvSchema,
  readWorkspaces,
  staleScripts,
  unusedCatalogEntries,
  type Workspace,
} from "./customize-graph";
import { projectNameError, renameProject } from "./rename";

const ROOT = path.resolve(import.meta.dir, "..");
const TEMPLATE_NAME = "monorepo-template";
const TEMPLATE_REPO = "niway-dev/monorepo-template";
const TEMPLATE_LINK = `[${TEMPLATE_REPO}](https://github.com/${TEMPLATE_REPO})`;

// ---------------------------------------------------------------------------
// Patterns
// ---------------------------------------------------------------------------

interface PatternConfig {
  /** What the generated docs call the project. */
  label: string;
  /** What the interactive prompt shows. */
  prompt: string;
  /**
   * The apps, in deploy order: a Worker comes after the Workers its service bindings name.
   * Empty for the desktop pattern, whose only app is the runtime the user picks.
   */
  apps: string[];
  /** The Expo app that talks to this pattern's backend; `null` when there is none. */
  mobileApp: string | null;
  /** Packages worth keeping although no app imports them yet. */
  extraPackages?: string[];
}

const PATTERNS = {
  "client-server-elysia": {
    label: "client-server Elysia",
    prompt: "Client-server Elysia -- web app (apps/web-elysia) + Elysia API (apps/server-elysia)",
    apps: ["apps/server-elysia", "apps/web-elysia"],
    mobileApp: "apps/mobile",
  },
  "client-server-hono": {
    label: "client-server Hono + oRPC",
    prompt: "Client-server Hono + oRPC -- web app (apps/web-hono) + Hono API (apps/server-hono)",
    apps: ["apps/server-hono", "apps/web-hono"],
    mobileApp: "apps/mobile",
  },
  "server-only-hono": {
    label: "backend-only Hono + oRPC",
    prompt: "Backend only -- Hono + oRPC API (apps/server-hono), no client",
    apps: ["apps/server-hono"],
    mobileApp: null,
    // A headless service still localizes transactional email and push copy.
    extraPackages: ["packages/i18n"],
  },
  "fullstack-fn-only": {
    label: "fullstack TanStack Start",
    prompt: "Fullstack serverFn only -- one app using TanStack Start server functions",
    apps: ["apps/fullstack-fn-only"],
    mobileApp: "apps/mobile",
  },
  "fullstack-fn-and-convex": {
    label: "fullstack TanStack Start + Convex",
    prompt: "Fullstack serverFn + Convex -- TanStack Start with a Convex realtime backend",
    apps: ["apps/fullstack-fn-and-convex"],
    mobileApp: "apps/mobile-convex",
  },
  "desktop-local-first": {
    label: "local-first desktop",
    prompt: "Desktop local-first -- Electron or Tauri app, no server, no web client",
    apps: [],
    mobileApp: null,
  },
} satisfies Record<string, PatternConfig>;

type Pattern = keyof typeof PATTERNS;

const PATTERN_KEYS = Object.keys(PATTERNS) as Pattern[];

const PATTERN_ALIASES: Record<string, Pattern> = {
  elysia: "client-server-elysia",
  hono: "client-server-hono",
  "server-only": "server-only-hono",
  backend: "server-only-hono",
  fn: "fullstack-fn-only",
  convex: "fullstack-fn-and-convex",
  desktop: "desktop-local-first",
};

// At most one desktop runtime survives: an add-on in every pattern, the whole point of the
// desktop one. See docs/adr/0002-desktop-tauri-alongside-electron.md.
const DESKTOP_APPS = {
  electron: { dir: "apps/desktop-electron", prompt: "Electron (node:sqlite in the main process)" },
  tauri: { dir: "apps/desktop-tauri", prompt: "Tauri (a Rust core owns SQLite)" },
};

type DesktopRuntime = keyof typeof DESKTOP_APPS;

const DESKTOP_RUNTIMES = Object.keys(DESKTOP_APPS) as DesktopRuntime[];

const DOCS_APP = "apps/documentation";
const CONVEX_PACKAGE = "packages/convex-api";

/** What only serves the template itself, so no generated project keeps it. */
const TEMPLATE_ONLY = [
  "scripts/customize.ts",
  "scripts/customize.test.ts",
  "scripts/customize-graph.ts",
  "scripts/customize-graph.test.ts",
  "scripts/rename.ts",
  "scripts/rename.test.ts",
  ".github/workflows/customizer-test.yml",
  ".claude/commands/customize-template.md",
  ".claude/skills/customize-template",
  ".claude/skills/extending-the-template",
  "docs/features/customize.md",
  "docs/port-company-system-note.md",
  "docs/reviews",
];

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

const abs = (rel: string) => path.join(ROOT, rel);
const exists = (rel: string) => existsSync(abs(rel));
const readText = (rel: string) => readFileSync(abs(rel), "utf8");
const writeText = (rel: string, text: string) => writeFileSync(abs(rel), text);
const readJson = (rel: string) => JSON.parse(readText(rel));
const writeJson = (rel: string, data: unknown) =>
  writeText(rel, `${JSON.stringify(data, null, 2)}\n`);

function remove(rel: string): void {
  if (!exists(rel)) return;
  rmSync(abs(rel), { recursive: true, force: true });
  console.log(`  Deleted ${rel}`);
}

/**
 * Replaces text that must be there. A miss means the template changed under this script, and a
 * silent skip would hand over a broken project.
 */
function edit(rel: string, replacements: [from: string, to: string][]): void {
  let text = readText(rel);
  for (const [from, to] of replacements) {
    if (!text.includes(from)) throw new Error(`${rel} no longer contains: ${from}`);
    text = text.replaceAll(from, to);
  }
  writeText(rel, text);
  console.log(`  Updated ${rel}`);
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

interface Choices {
  pattern: Pattern;
  keepMobile: boolean;
  keepDocs: boolean;
  keepConvex: boolean;
  /** The desktop runtime to keep, or `null` to drop both desktop apps. */
  desktop: DesktopRuntime | null;
  projectName: string | null;
}

interface CliArgs {
  pattern?: string;
  mobile?: boolean;
  docs?: boolean;
  convex?: boolean;
  /** A runtime from `--desktop[=<runtime>]`, `null` from `--no-desktop`. */
  desktop?: DesktopRuntime | null;
  name?: string;
  yes: boolean;
  dryRun: boolean;
  skipVerify: boolean;
  allowDirty: boolean;
  help: boolean;
}

const HELP = `Monorepo Template Customizer

Interactive:
  bun run customize

Non-interactive (for CI / agents):
  bun run customize --pattern <p> [options]

Patterns (--pattern):
  client-server-elysia    | elysia
  client-server-hono      | hono
  server-only-hono        | server-only | backend
  fullstack-fn-only       | fn
  fullstack-fn-and-convex | convex
  desktop-local-first     | desktop

Options:
  --name <kebab>         Project name and scope (@name). Omit to skip the rename.
  --mobile / --no-mobile Keep/drop the Expo app (default: drop)
  --docs   / --no-docs   Keep/drop the docs site (default: drop)
  --convex / --no-convex Keep/drop the Convex package (default: drop; the convex
                         pattern always keeps it)
  --desktop[=electron|tauri] / --no-desktop
                         Keep one desktop app, or none (default: none; a bare
                         --desktop means electron). The desktop pattern always
                         keeps one, electron unless you pass --desktop=tauri.
  --dry-run              Print the plan and exit without touching anything
  --skip-verify          Transform only: skip install, format, verify and builds
  --allow-dirty          Run although the git tree has uncommitted changes
  --yes, -y              Skip the confirmation prompt (interactive mode)
  -h, --help             Show this help

Exit codes: 0 ok - 1 a step or a check failed - 2 refused, nothing was changed`;

/** Refuse to run. Only valid before the first change. */
function fail(message: string): never {
  console.error(`Error: ${message}`);
  console.error("Nothing was changed. Run 'bun run customize --help' for usage.");
  process.exit(2);
}

function parseArgs(argv: string[]): CliArgs {
  const out: CliArgs = {
    yes: false,
    dryRun: false,
    skipVerify: false,
    allowDirty: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const [flag, inline] = argv[i]!.split(/=(.*)/s, 2) as [string, string | undefined];
    const value = () => {
      const v = inline ?? argv[++i];
      if (!v || v.startsWith("-")) fail(`${flag} needs a value.`);
      return v;
    };
    if (flag === "--pattern") out.pattern = value();
    else if (flag === "--name") out.name = value();
    else if (flag === "--desktop") {
      const runtime = (inline ?? "electron").toLowerCase();
      if (!Object.hasOwn(DESKTOP_APPS, runtime)) {
        fail(`Unknown desktop runtime: "${runtime}". One of: ${DESKTOP_RUNTIMES.join(", ")}`);
      }
      out.desktop = runtime as DesktopRuntime;
    } else if (inline !== undefined) fail(`Unknown argument: ${argv[i]}`);
    else if (flag === "--no-desktop") out.desktop = null;
    else if (flag === "--mobile") out.mobile = true;
    else if (flag === "--no-mobile") out.mobile = false;
    else if (flag === "--docs") out.docs = true;
    else if (flag === "--no-docs") out.docs = false;
    else if (flag === "--convex") out.convex = true;
    else if (flag === "--no-convex") out.convex = false;
    else if (flag === "--dry-run") out.dryRun = true;
    else if (flag === "--skip-verify") out.skipVerify = true;
    else if (flag === "--allow-dirty") out.allowDirty = true;
    else if (flag === "-y" || flag === "--yes") out.yes = true;
    else if (flag === "-h" || flag === "--help") out.help = true;
    else fail(`Unknown argument: ${flag}`);
  }
  return out;
}

const cleanName = (raw: string) => raw.trim().replace(/^@/, "");

function choicesFromArgs(args: CliArgs & { pattern: string }): Choices {
  const key = args.pattern.trim().toLowerCase();
  const pattern = PATTERN_KEYS.find((k) => k === key) ?? PATTERN_ALIASES[key];
  if (!pattern) {
    fail(`Unknown pattern: "${args.pattern}". One of: ${PATTERN_KEYS.join(", ")}`);
  }
  const { mobileApp } = PATTERNS[pattern];
  const isConvex = pattern === "fullstack-fn-and-convex";
  const isDesktop = pattern === "desktop-local-first";
  if (args.mobile && !mobileApp) console.error("Warning: --mobile ignored: no backend for it.");
  if (args.convex === false && isConvex) console.error("Warning: --no-convex ignored.");
  if (args.desktop === null && isDesktop) console.error("Warning: --no-desktop ignored.");
  return {
    pattern,
    keepMobile: mobileApp !== null && (args.mobile ?? false),
    keepDocs: args.docs ?? false,
    keepConvex: isConvex || (args.convex ?? false),
    desktop: args.desktop ?? (isDesktop ? "electron" : null),
    projectName: args.name === undefined ? null : cleanName(args.name),
  };
}

/** `prompt` cannot tell an empty answer from a closed terminal, so a few of them end the run. */
function ask<T>(question: string, parse: (answer: string) => T | undefined, hint: string): T {
  for (let attempt = 0; attempt < 5; attempt++) {
    const parsed = parse((prompt(question) ?? "").trim());
    if (parsed !== undefined) return parsed;
    console.log(`  ${hint}`);
  }
  return fail("no valid answer.");
}

function choose(question: string, options: string[]): number {
  console.log(`\n${question}\n`);
  options.forEach((option, i) => console.log(`  ${i + 1}) ${option}`));
  console.log();
  const range = `1-${options.length}`;
  const parse = (a: string) =>
    /^\d+$/.test(a) && options[Number(a) - 1] ? Number(a) - 1 : undefined;
  return ask(`  Choice (${range}):`, parse, `Please enter ${range}`);
}

function yesNo(question: string): boolean {
  const parse = (a: string) => (/^y(es)?$/i.test(a) ? true : /^no?$/i.test(a) ? false : undefined);
  return ask(`${question} (y/n):`, parse, "Please enter y or n");
}

function choicesInteractive(): Choices {
  const prompts = PATTERN_KEYS.map((key) => PATTERNS[key].prompt);
  const pattern = PATTERN_KEYS[choose("Which architecture pattern?", prompts)]!;
  const keepMobile = PATTERNS[pattern].mobileApp
    ? yesNo("\nKeep the mobile app (Expo + React Native)?")
    : false;
  const keepDocs = yesNo("Keep the documentation site (Astro Starlight)?");
  const keepConvex =
    pattern === "fullstack-fn-and-convex" || yesNo("Keep the Convex package (to add it later)?");
  const runtimes = DESKTOP_RUNTIMES.map((runtime) => DESKTOP_APPS[runtime].prompt);
  const desktop =
    pattern === "desktop-local-first"
      ? DESKTOP_RUNTIMES[choose("Which desktop runtime?", runtimes)]!
      : [null, ...DESKTOP_RUNTIMES][choose("Keep a desktop app?", ["No", ...runtimes])]!;

  console.log(
    '\nProject name (kebab-case, e.g. "my-app"). It replaces the template\'s everywhere.',
  );
  const projectName = ask<string | null>(
    "  Name (or press Enter to skip):",
    (answer) => {
      const name = cleanName(answer);
      if (!name) return null;
      return projectNameError(name) ? undefined : name;
    },
    "Use kebab-case that starts with a letter, e.g. my-app",
  );
  return { pattern, keepMobile, keepDocs, keepConvex, desktop, projectName };
}

// ---------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------

interface Plan {
  label: string;
  /** Kept app folders: the pattern's own first, in deploy order, then the add-ons. */
  apps: string[];
  kept: Workspace[];
  removed: Workspace[];
}

function makePlan(choices: Choices, workspaces: Workspace[]): Plan {
  const pattern: PatternConfig = PATTERNS[choices.pattern];
  const apps = [...pattern.apps];
  if (choices.desktop) apps.push(DESKTOP_APPS[choices.desktop].dir);
  if (choices.keepMobile && pattern.mobileApp) apps.push(pattern.mobileApp);
  if (choices.keepDocs) apps.push(DOCS_APP);
  const roots = [...apps, ...(pattern.extraPackages ?? [])];
  if (choices.keepConvex) roots.push(CONVEX_PACKAGE);

  const kept = reachable(workspaces, roots);
  return {
    label: pattern.label,
    apps,
    kept: workspaces.filter((w) => kept.has(w.dir)),
    removed: workspaces.filter((w) => !kept.has(w.dir)),
  };
}

/** Why customizing now could lose work, or null when git can bring everything back. */
function unsafeReason(plan: Plan, allowDirty: boolean): string | null {
  const git = (...args: string[]) => {
    const proc = Bun.spawnSync(["git", ...args], { cwd: ROOT, stderr: "ignore" });
    return proc.exitCode === 0 ? proc.stdout.toString().trim() : null;
  };
  const top = git("rev-parse", "--show-toplevel");
  if (!top || realpathSync(top) !== realpathSync(ROOT) || !git("rev-parse", "--verify", "HEAD")) {
    return `this folder is not a git repository with a commit, so nothing could be undone. Run:
  git init && git add -A && git commit -m "chore: start from the template"`;
  }
  // git cannot restore what it ignores, and dotenv files hold values nobody else may have.
  const removedDirs = plan.removed.map((w) => w.dir);
  const ignored = git(
    "ls-files",
    "--others",
    "--ignored",
    "--exclude-standard",
    "--directory",
    "--",
    ...removedDirs,
  );
  const dotenvs = (ignored ?? "").split("\n").filter((f) => path.basename(f).startsWith(".env"));
  if (dotenvs.length > 0) {
    return `these git-ignored files would be deleted for good. Move or delete them first:
  ${dotenvs.join("\n  ")}`;
  }
  if (!allowDirty && git("status", "--porcelain") !== "") {
    return "the git tree has uncommitted changes. Commit them, or pass --allow-dirty.";
  }
  return null;
}

// ---------------------------------------------------------------------------
// Transforms
// ---------------------------------------------------------------------------

/** The variables an app's Varlock schema declares; none when it has no schema. */
function envOf(app: string): EnvItem[] {
  return exists(`${app}/.env.schema`) ? readEnvSchema(readText(`${app}/.env.schema`)) : [];
}

function deleteFiles(plan: Plan): void {
  for (const { dir } of plan.removed) remove(dir);
  for (const file of TEMPLATE_ONLY) remove(file);
  if (exists("docs/features") && readdirSync(abs("docs/features")).length === 0) {
    remove("docs/features");
  }
  if (!exists(CONVEX_PACKAGE)) remove("scripts/generate-convex-jwt-keys.ts");
  if (!plan.apps.some((app) => envOf(app).length > 0)) {
    for (const file of ["scripts/env-pull.ts", "scripts/env-pull.test.ts", ".infisical.json"]) {
      remove(file);
    }
  }
  // The skill drives apps/mobile through that app's scripts/verify.sh.
  if (!exists("apps/mobile")) remove(".claude/skills/verify");
}

/** Returns the names of the scripts it removed. */
function updateRootManifest(plan: Plan): string[] {
  const manifest = readJson("package.json");
  const scripts: Record<string, string> = manifest.scripts;
  manifest.description = `${TEMPLATE_NAME}: ${plan.label}, DDD + Hexagonal Architecture`;

  const mobile = plan.kept.find((w) => w.dir.startsWith("apps/mobile"));
  if (mobile) scripts["dev:native"] = `turbo run dev -F ${mobile.name}`;

  // db:* reads DATABASE_URL from the app that declares it.
  const dataApp = plan.apps.find((app) => envOf(app).some((item) => item.name === "DATABASE_URL"));
  for (const key of Object.keys(scripts)) {
    if (dataApp)
      scripts[key] = scripts[key]!.replace(/--path apps\/[^/\s]+\//, `--path ${dataApp}/`);
  }

  const stale = staleScripts(scripts, plan.removed, exists);
  for (const key of stale) delete scripts[key];

  if (!dataApp) delete manifest.devDependencies.varlock;
  if (!exists("scripts/generate-convex-jwt-keys.ts")) delete manifest.devDependencies.jose;

  const { catalog } = manifest.workspaces;
  const used = [manifestDeps(manifest), ...readWorkspaces(ROOT).map((w) => w.deps)];
  const unused = unusedCatalogEntries(catalog, used);
  for (const name of unused) delete catalog[name];

  writeJson("package.json", manifest);
  console.log(`  Removed scripts: ${stale.join(", ")}`);
  console.log(`  Removed catalog entries: ${unused.join(", ") || "none"}`);
  return stale;
}

/**
 * The servers trust Expo's origins and load its auth plugin. With no Expo app left, that is an
 * unused dependency and an allowlist entry for a client that does not exist.
 */
function dropExpo(server: string): void {
  const manifest = readJson(`${server}/package.json`);
  delete manifest.dependencies["@better-auth/expo"];
  writeJson(`${server}/package.json`, manifest);

  edit(`${server}/src/lib/auth.ts`, [
    ['import { expo } from "@better-auth/expo";\n', ""],
    [", expo()]", "]"],
    ['[...env.CORS_ORIGIN, "exp://", "mobile://", "exp://*"]', "[...env.CORS_ORIGIN]"],
  ]);
  edit(`${server}/src/index.ts`, [
    [
      'import { auth } from "./lib/auth";\n',
      'import { env } from "./env";\nimport { auth } from "./lib/auth";\n',
    ],
    [
      `// CORS only needed for mobile apps — web requests come through
// the web Worker proxy via Service Bindings (same-origin, no CORS needed)
`,
      `// Only for clients on another origin: a web app behind the Service Binding proxy is
// same-origin. The allowlist is configuration because credentials forbid a wildcard.
`,
    ],
    ['origin: ["exp://", "mobile://", "exp://*"]', "origin: [...env.CORS_ORIGIN]"],
  ]);
}

function updateGuides(plan: Plan): void {
  for (const file of ["CLAUDE.md", ".claude/ai-context.md", "lefthook.yml"]) {
    writeText(file, pruneMarkedBlocks(readText(file), exists));
    console.log(`  Updated ${file}`);
  }
  const title = "# Development Rules\n";
  edit("CLAUDE.md", [
    [
      title,
      `${title}
A **${plan.label}** monorepo (DDD + Hexagonal Architecture, TypeScript, Bun, Turborepo), scaffolded
from ${TEMPLATE_LINK}.
`,
    ],
  ]);

  for (const file of [".oxlintrc.json", ".oxfmtrc.json"]) {
    const config = readJson(file);
    config.ignorePatterns = config.ignorePatterns.filter((pattern: string) => {
      const app = /^apps\/[^/*]+/.exec(pattern)?.[0];
      return !app || exists(app);
    });
    writeJson(file, config);
  }

  if (!exists(DOCS_APP)) {
    const site = "apps/documentation/src/content/docs";
    edit(".claude/skills/feature-docs/SKILL.md", [
      [`\`${site}\``, "`docs`"],
      ["| `.mdx`  ", "| `.md`  "],
      ["| `index.mdx`  ", "| `README.md`  "],
    ]);
    edit(".claude/skills/plan-to-backlog/SKILL.md", [
      [`${site}/backlog`, "docs/backlog"],
      ["`.mdx` (Astro Starlight — frontmatter", "`.md` (frontmatter"],
      ["in the\ndocumentation app, so", "in\n`docs/backlog`, so"],
      [
        "```bash\ncd apps/documentation && bun run build   # all pages build, new docs included\n```\n\nThen check",
        "Check",
      ],
      [".mdx", ".md"],
    ]);
  }

  writeText("README.md", readme(plan));
  writeText(".claude/architecture.md", architecture(plan));
  console.log("  Generated README.md and .claude/architecture.md");
}

const bullets = (items: string[]) => items.map((item) => `- ${item}`).join("\n");
const code = (text: string) => `\`${text}\``;

function readme(plan: Plan): string {
  const deployed = deployedApps(plan);
  const env = deployed.flatMap(envOf);
  const names = (isPublic: boolean) =>
    [...new Set(env.filter((i) => i.isPublic === isPublic).map((i) => code(i.name)))].join(", ");
  const hasDatabase = exists("packages/infra-db");
  const setup = [
    "bun install",
    ...(env.length > 0 ? ["# fill in .env.local next to each app's .env.schema"] : []),
    ...(hasDatabase ? ["bun run db:push"] : []),
    "bun run dev",
  ];
  const scripts = [
    "`bun run dev`: start the apps",
    "`bun run verify`: lint, format check, package builds, types and tests; the pre-push hook runs it",
    ...(hasDatabase
      ? ["`bun run db:push`, `db:studio`, `db:generate`, `db:migrate`: the database"]
      : []),
  ];
  const deploy = `
## Deploy

A push to \`production\` runs \`.github/workflows/deploy-production.yml\`. In the repository's
\`production\` environment it needs the secrets \`CLOUDFLARE_API_TOKEN\`, \`CLOUDFLARE_ACCOUNT_ID\`${
    names(false) && `, ${names(false)}`
  } and the variables ${names(true)}.
`;
  return `# Monorepo Template

A ${plan.label} monorepo: DDD + Hexagonal Architecture, TypeScript, Bun and Turborepo. Scaffolded
from ${TEMPLATE_LINK}.

## Getting started

\`\`\`bash
${setup.join("\n")}
\`\`\`

## Apps

${bullets(plan.apps.map(code))}

Shared packages live in \`packages/\`; \`.claude/architecture.md\` says what each one is for.

## Scripts

${bullets(scripts)}
${deployed.length > 0 ? deploy : ""}
## Architecture

Layer-first packages with one strict rule: \`domain <- application <- infra-*\`, and only apps wire
them together. See \`CLAUDE.md\` and \`.claude/architecture.md\`.
`;
}

/** What each package is for. A package missing here is still listed, without a description. */
const PACKAGE_PURPOSE: Record<string, string> = {
  domain: "Pure: Zod schemas, types, constants, repository interfaces (leaf, no deps)",
  application: "Use cases (depend only on domain interfaces)",
  "infra-db": "Drizzle schemas, repositories, mappers, Neon client",
  "infra-auth": "Better Auth base config",
  "infra-cloudflare": "Service Binding fetch + proxy handler",
  "convex-api": "Convex functions for the web app",
  "convex-auth-api": "Convex functions + Better Auth hosted in Convex, for the mobile app",
  "web-ui": "Shared React UI (shadcn-cssinjs on StyleX); exports its built `dist/`",
  i18n: "Message catalogs, a React provider and a non-React `core` export for email and push copy",
  tokens: "Design tokens: one TypeScript source that generates the stylesheets",
  config: "Shared tsconfig",
};

function architecture(plan: Plan): string {
  const packages = plan.kept
    .filter((w) => w.dir.startsWith("packages/"))
    .map(({ dir }) => {
      const purpose = PACKAGE_PURPOSE[path.basename(dir)];
      return code(dir) + (purpose ? `: ${purpose}` : "");
    });
  const hub = "https://github.com/csdev19/general-knowledge/blob/main";
  return `# Architecture Context

A **${plan.label}** project (DDD + Hexagonal Architecture), scaffolded from
${TEMPLATE_LINK}.

> General architecture knowledge (bounded contexts, repository pattern, Result types, dependency
> injection) lives in the [general-knowledge hub](${hub}/architecture/README.md). This file only maps
> what is specific to _this project_.

## Apps

${bullets(plan.apps.map(code))}

## Shared packages (layer-first)

${bullets(packages)}

**Dependency rule (strict):** \`domain <- application <- infra-*\`; only apps wire them together.
\`domain\` is a leaf, so importing it can never pull in server code.

## Inherited decisions

\`docs/adr/\` and \`docs/specs/\` come from the template. Some describe apps this project does not
include; the reasoning still explains how the shared parts are built.
`;
}

// ---------------------------------------------------------------------------
// Workflows
// ---------------------------------------------------------------------------

/** Kept apps that ship as Cloudflare Workers, in deploy order. */
function deployedApps(plan: Plan): string[] {
  return plan.apps.filter((app) => readJson(`${app}/package.json`).scripts?.deploy);
}

function buildableApps(plan: Plan): string[] {
  return plan.apps.filter((app) => readJson(`${app}/package.json`).scripts?.build);
}

/**
 * Varlock validates every item of the schema when an app builds, so a build that only checks the
 * code still needs a well-formed value for each one.
 */
function placeholder({ name, type }: EnvItem): string {
  if (name === "DATABASE_URL") {
    return "postgresql://placeholder:placeholder@localhost:5432/placeholder";
  }
  if (name === "VITE_CONVEX_URL") return "https://placeholder.convex.cloud";
  if (name === "JWT_PRIVATE_JWK") {
    return '{"kty":"RSA","n":"placeholder","e":"AQAB","kid":"placeholder","alg":"RS256","use":"sig"}';
  }
  if (type === "url" || /_(URL|ORIGIN)$/.test(name)) return "https://placeholder.example.com";
  return "placeholder-value-for-build-validation";
}

/** One step per app. Quoted values: a bare JWK would be a YAML mapping, which GitHub rejects. */
function appStep(verb: string, app: string, command: string, env: [string, string][]): string {
  const lines = env.map(([key, value]) => `          ${key}: ${value}\n`).join("");
  return `
      - name: ${verb} ${app} (${command})
        working-directory: ${app}
${lines && `        env:\n${lines}`}        run: ${command}
`;
}

const setupSteps = `      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Bun
        uses: oven-sh/setup-bun@v2
        with:
          bun-version: ${readJson("package.json").packageManager.split("@")[1]}
`;

function prValidation(plan: Plan): string {
  const builds = buildableApps(plan).map((app) =>
    appStep(
      "Build",
      app,
      "bun run build",
      envOf(app).map((item) => [item.name, `'${placeholder(item)}'`]),
    ),
  );
  return `name: PR Validation

# On demand only (hub: monorepos/release-gated-verification.md). With one owner and no branch
# protection, a check on every pull request bills each push and repeats what the pre-push hook
# (\`bun run verify\`) already verified. Dispatch it from the Actions tab after a risky change
# (lockfile, workflows, scripts/, build config).
#
# Reopen (back to pull requests) when a second person merges to main, or branch protection
# makes the check required.

on:
  workflow_dispatch:

concurrency:
  group: \${{ github.workflow }}-\${{ github.ref }}
  cancel-in-progress: true

jobs:
  validate:
    name: Validate PR
    runs-on: ubuntu-latest
    steps:
${setupSteps}
      # Keyed on inputs, never on github.sha: cache entries are immutable, so a per-SHA
      # key mints a new entry on every push.
      - name: Cache bun dependencies
        uses: actions/cache@v4
        with:
          path: ~/.bun/install/cache
          key: \${{ runner.os }}-bun-\${{ hashFiles('bun.lock') }}
          restore-keys: |
            \${{ runner.os }}-bun-

      - name: Cache turbo outputs
        uses: actions/cache@v4
        with:
          path: .turbo
          key: \${{ runner.os }}-turbo-\${{ hashFiles('bun.lock', 'turbo.json') }}
          restore-keys: |
            \${{ runner.os }}-turbo-

      - name: Install dependencies
        run: bun install --frozen-lockfile

      - name: Verify
        run: bun run verify

      # Placeholder values: these builds check the code and are never deployed.
${builds.join("").replace(/^\n/, "")}`;
}

function deployProduction(apps: string[]): string {
  const cloudflare = ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"].map(
    (key): [string, string] => [key, `\${{ secrets.${key} }}`],
  );
  const envFor = (app: string) =>
    envOf(app).map((item): [string, string] => [
      item.name,
      `\${{ ${item.isPublic ? "vars" : "secrets"}.${item.name} }}`,
    ]);
  const builds = apps.map((app) => appStep("Build", app, "bun run build", envFor(app)));
  const deploys = apps.map((app) =>
    appStep("Deploy", app, "bun run deploy", [...cloudflare, ...envFor(app)]),
  );
  return `name: Deploy to Production

on:
  push:
    branches:
      - production

jobs:
  deploy-production:
    name: Deploy to production
    runs-on: ubuntu-latest
    environment: production

    steps:
${setupSteps}
      - name: Install dependencies
        run: bun install --frozen-lockfile

      - name: Build packages
        run: bun run build --filter='@${TEMPLATE_NAME}/*'

      # Each step gets exactly what the app's .env.schema declares: Varlock validates it on
      # build, and \`varlock-wrangler deploy\` uploads it with the Worker. Everything builds
      # before anything deploys, and a Worker deploys after the ones its bindings name.
${builds.join("").replace(/^\n/, "")}${deploys.join("")}`;
}

function updateWorkflows(plan: Plan, staleScriptNames: string[]): void {
  const dir = ".github/workflows";
  writeText(`${dir}/pr-validation.yml`, prValidation(plan));
  const deployed = deployedApps(plan);
  if (deployed.length > 0) {
    writeText(`${dir}/deploy-production.yml`, deployProduction(deployed));
  } else {
    remove(`${dir}/deploy-production.yml`);
  }
  // The rest are committed. One that enters a removed workspace, or runs a removed script, goes.
  for (const file of readdirSync(abs(dir))) {
    const text = readText(`${dir}/${file}`);
    const words = new Set(text.split(/[\s'"]+/));
    const entersRemoved = plan.removed.some((w) => new RegExp(`${w.dir}(?![\\w-])`).test(text));
    const runsRemoved = staleScriptNames.some(
      (name) => words.has(name) && text.includes(`bun run ${name}`),
    );
    if (entersRemoved || runsRemoved) remove(`${dir}/${file}`);
  }
  console.log(`  Kept workflows: ${readdirSync(abs(dir)).join(", ")}`);
}

// ---------------------------------------------------------------------------
// Verification
// ---------------------------------------------------------------------------

async function run(cmd: string[], cwd = ROOT, env: Record<string, string> = {}): Promise<boolean> {
  console.log(`\n$ ${cmd.join(" ")}${cwd === ROOT ? "" : `   (${path.relative(ROOT, cwd)})`}`);
  const proc = Bun.spawn(cmd, {
    cwd,
    env: { ...process.env, ...env },
    stdin: "ignore",
    stdout: "inherit",
    stderr: "inherit",
  });
  return (await proc.exited) === 0;
}

/** Installs, formats, verifies and builds the result. Returns the first command that failed. */
async function verify(plan: Plan): Promise<string | null> {
  if (!(await run(["bun", "install"]))) return "bun install";
  if (!(await run(["bun", "run", "format"]))) return "bun run format";
  if (!(await run(["bun", "run", "verify"]))) return "bun run verify";
  for (const app of buildableApps(plan)) {
    const env = envOf(app).map((item) => [item.name, placeholder(item)]);
    const ok = await run(["bun", "run", "build"], abs(app), Object.fromEntries(env));
    // Varlock inlines public values, so this output must never reach a deploy.
    if (env.length > 0) rmSync(abs(`${app}/dist`), { recursive: true, force: true });
    if (!ok) return `bun run build in ${app}`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function printPlan(plan: Plan, choices: Choices): void {
  const dirs = (list: Workspace[]) => list.map((w) => w.dir).join(", ");
  console.log(`
Plan
  Pattern: ${plan.label}
  Name:    ${choices.projectName ?? `${TEMPLATE_NAME} (no rename)`}
  Keep:    ${dirs(plan.kept)}
  Delete:  ${dirs(plan.removed)}`);
}

function printNextSteps(plan: Plan): void {
  const steps: string[] = [];
  const envApps = plan.apps.filter((app) => envOf(app).length > 0);
  if (envApps.length > 0) {
    steps.push(`Fill in .env.local next to .env.schema in: ${envApps.join(", ")}`);
  }
  if (exists(DOCS_APP)) {
    steps.push(`Review ${DOCS_APP}: its pages still describe every pattern of the template`);
  }
  const origin = Bun.spawnSync(["git", "remote", "get-url", "origin"], {
    cwd: ROOT,
    stderr: "ignore",
  });
  if (origin.stdout.toString().includes(TEMPLATE_REPO)) {
    steps.push("Point the git remote `origin` at your own repository: it is still the template's");
  }
  steps.push("Commit the result");
  console.log(`\nNext steps:\n${bullets(steps)}\n`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(HELP);
    return;
  }

  const { pattern } = args;
  if (pattern === undefined) {
    const choiceFlags = [args.mobile, args.docs, args.convex, args.desktop, args.name];
    if (choiceFlags.some((flag) => flag !== undefined)) {
      fail("pass --pattern too: without it the other choices would be ignored.");
    }
    if (!process.stdin.isTTY) fail("--pattern is required when there is no terminal to ask in.");
  }
  const choices =
    pattern === undefined ? choicesInteractive() : choicesFromArgs({ ...args, pattern });

  const workspaces = readWorkspaces(ROOT);
  const { projectName } = choices;
  if (projectName !== null) {
    const nameError = projectNameError(projectName);
    if (nameError) fail(nameError);
    // The root package takes this name, and two workspaces cannot share one.
    if (workspaces.some((w) => w.name === projectName)) {
      fail(`"${projectName}" is already the name of an app in the template.`);
    }
  }

  const plan = makePlan(choices, workspaces);
  printPlan(plan, choices);
  if (args.dryRun) {
    console.log("\nDry run: nothing was changed.");
    return;
  }
  const reason = unsafeReason(plan, args.allowDirty);
  if (reason) fail(reason);
  if (pattern === undefined && !args.yes && !yesNo("\nProceed?")) {
    console.log("Aborted: nothing was changed.");
    return;
  }

  try {
    console.log("\n[1/6] Deleting what the pattern does not use...");
    deleteFiles(plan);
    console.log("\n[2/6] Updating the kept apps...");
    if (!choices.keepMobile) {
      for (const app of plan.apps.filter((a) => a.startsWith("apps/server-"))) dropExpo(app);
    }
    // After the apps: the catalog keeps exactly what their manifests still use.
    console.log("\n[3/6] Updating the root package.json...");
    const stale = updateRootManifest(plan);
    console.log("\n[4/6] Updating docs, hooks and lint config...");
    updateGuides(plan);
    console.log("\n[5/6] Updating workflows...");
    updateWorkflows(plan, stale);
    console.log("\n[6/6] Renaming...");
    const renamed = projectName ? renameProject(projectName).length : 0;
    console.log(`  ${renamed} files`);
  } catch (error) {
    console.error(`\nError: ${error instanceof Error ? error.message : String(error)}`);
    console.error(
      args.allowDirty
        ? "The project is half customized. Review it with `git status`: resetting would also drop the changes you had."
        : "The project is half customized. Go back with: git reset --hard && git clean -fd",
    );
    process.exit(1);
  }

  const failed = args.skipVerify ? null : await verify(plan);
  if (failed) {
    console.error(`\nError: the project is customized, but \`${failed}\` failed (output above).`);
    process.exit(1);
  }
  console.log(
    args.skipVerify
      ? "\nDone. Not verified (--skip-verify): run bun install, bun run format and bun run verify."
      : "\nDone. It installs, passes `bun run verify`, and every kept app with a build builds.",
  );
  printNextSteps(plan);
}

if (import.meta.main) await main();

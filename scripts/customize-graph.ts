/**
 * What survives customization is computed here, never listed by hand.
 *
 * The chosen apps are the roots. Whatever they reach through `workspace:` dependencies stays;
 * every other workspace, and every script, catalog entry and marked text block that only served
 * it, goes. A hand-written list per pattern drifted as soon as an app gained a dependency, and
 * generated projects that could not install (docs/features/customize.md).
 *
 * Pure functions, except `readWorkspaces`. `customize.ts` deletes this file with itself.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export interface Workspace {
  /** Folder relative to the repository root, e.g. `packages/domain`. */
  dir: string;
  name: string;
  /** Every dependency, whatever its kind, with its declared version. */
  deps: Record<string, string>;
}

export interface EnvItem {
  name: string;
  isPublic: boolean;
  /** The `@type` decorator, or null when the item has none. */
  type: string | null;
}

/** Every dependency a manifest declares, whatever its kind. */
export function manifestDeps(manifest: Record<string, unknown>): Record<string, string> {
  const kinds = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"];
  return Object.assign({}, ...kinds.map((kind) => manifest[kind] ?? {}));
}

export function readWorkspaces(root: string): Workspace[] {
  return ["apps", "packages"].flatMap((parent) => {
    const parentDir = path.join(root, parent);
    if (!existsSync(parentDir)) return [];
    return readdirSync(parentDir)
      .sort()
      .filter((name) => existsSync(path.join(parentDir, name, "package.json")))
      .map((name) => {
        const manifest = JSON.parse(
          readFileSync(path.join(parentDir, name, "package.json"), "utf8"),
        );
        return { dir: `${parent}/${name}`, name: manifest.name, deps: manifestDeps(manifest) };
      });
  });
}

/** The folders of `roots` and of every workspace they depend on, directly or not. */
export function reachable(workspaces: Workspace[], roots: string[]): Set<string> {
  const byDir = new Map(workspaces.map((w) => [w.dir, w]));
  const byName = new Map(workspaces.map((w) => [w.name, w]));
  const kept = new Set<string>();
  const queue = roots.map((dir) => {
    const workspace = byDir.get(dir);
    if (!workspace) throw new Error(`${dir} is not a workspace of this repository.`);
    return workspace;
  });
  for (let next = queue.pop(); next; next = queue.pop()) {
    if (kept.has(next.dir)) continue;
    kept.add(next.dir);
    for (const [name, version] of Object.entries(next.deps)) {
      if (!version.startsWith("workspace:")) continue;
      const dependency = byName.get(name);
      if (!dependency) throw new Error(`${next.dir} depends on ${name}, which does not exist.`);
      queue.push(dependency);
    }
  }
  return kept;
}

/**
 * Root scripts that can no longer work: they filter or enter a removed workspace (Turbo fails on
 * a filter that matches nothing), or run a file that is gone.
 */
export function staleScripts(
  scripts: Record<string, string>,
  removed: Workspace[],
  fileExists: (rel: string) => boolean,
): string[] {
  const names = new Set(removed.map((w) => w.name));
  const isStale = (command: string) => {
    const words = command.replace(/['"]/g, "").split(/\s+/);
    return words.some((word, i) => {
      const filter = word.startsWith("--filter=") ? word.slice("--filter=".length) : null;
      if (filter && names.has(filter)) return true;
      if (["-F", "--filter"].includes(words[i - 1] ?? "") && names.has(word)) return true;
      if (/^(\.\/)?scripts\/.+\.ts$/.test(word) && !fileExists(word)) return true;
      return removed.some(({ dir }) => word === dir || word.startsWith(`${dir}/`));
    });
  };
  return Object.keys(scripts).filter((key) => isStale(scripts[key]!));
}

/** Catalog entries that no manifest pulls with `catalog:`. */
export function unusedCatalogEntries(
  catalog: Record<string, string>,
  manifests: Record<string, string>[],
): string[] {
  const used = new Set(
    manifests.flatMap((deps) => Object.keys(deps).filter((n) => deps[n]!.startsWith("catalog:"))),
  );
  return Object.keys(catalog).filter((name) => !used.has(name));
}

/** The items a Varlock `.env.schema` declares, with the decorators right above each one. */
export function readEnvSchema(text: string): EnvItem[] {
  const items: EnvItem[] = [];
  let comments: string[] = [];
  for (const line of text.split("\n")) {
    if (line.startsWith("#")) {
      // `# ---` closes the header, whose prose also mentions decorators.
      comments = /^# ?---/.test(line) ? [] : [...comments, line];
      continue;
    }
    const name = /^([A-Za-z_]\w*)=/.exec(line)?.[1];
    if (name) {
      const decorators = comments.filter((c) => /^#\s*@/.test(c)).join(" ");
      items.push({
        name,
        isPublic: /@public\b/.test(decorators),
        type: /@type=(\w+)/.exec(decorators)?.[1] ?? null,
      });
    }
    comments = [];
  }
  return items;
}

/**
 * Text that only makes sense while some app, package or script exists sits between `>>> <paths>` and
 * `<<<` comment lines (`#` or `<!-- -->`). A block stays when any of its paths does. The marker
 * lines always go: they mean nothing in a generated project.
 */
export function pruneMarkedBlocks(text: string, isKept: (rel: string) => boolean): string {
  const out: string[] = [];
  let open: { paths: string; keep: boolean } | null = null;
  let afterMarker = false;
  for (const line of text.split("\n")) {
    // Markdown markers stand between blank lines; dropping one avoids leaving two in a row.
    if (afterMarker && line === "") {
      afterMarker = false;
      continue;
    }
    afterMarker = /^\s*<!-- (>>>|<<<)/.test(line);
    const start = /^\s*(?:#|<!--) >>> (.+?)(?: -->)?$/.exec(line);
    if (start) {
      if (open) throw new Error(`Marked block "${open.paths}" is not closed.`);
      const paths = start[1]!
        .split(/\s+/)
        .filter((word) => /^(apps|packages|scripts)\//.test(word));
      if (paths.length === 0) throw new Error(`Marked block "${start[1]}" names no path.`);
      open = { paths: paths.join(" "), keep: paths.some(isKept) };
    } else if (/^\s*(?:#|<!--) <<</.test(line)) {
      if (!open) throw new Error("A marked block is closed but was never opened.");
      open = null;
    } else if (!open || open.keep) {
      out.push(line);
    }
  }
  if (open) throw new Error(`Marked block "${open.paths}" is not closed.`);
  return out.join("\n");
}

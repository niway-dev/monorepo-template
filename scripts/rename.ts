#!/usr/bin/env bun
/**
 * Rename the template across the entire project, in every spelling its name takes.
 *
 * Usage: bun run rename <new-name>
 * Example: bun run rename my-app
 *
 *   @monorepo-template -> @my-app     Monorepo Template -> My App
 *   monorepo-template  -> my-app      monorepo_template -> my_app
 *   MONOREPO_TEMPLATE  -> MY_APP      monorepotemplate  -> myapp
 *
 * Flags:
 *   --skip-install  Skip `bun install` and the formatting that needs it
 */

import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readWorkspaces } from "./customize-graph";

const OLD_NAME = "monorepo-template";
const ROOT = path.resolve(import.meta.dir, "..");
const MAX_LENGTH = 40;

/** Every spelling of a kebab-case name used in the repository. */
function spellings(name: string): string[] {
  const words = name.split("-");
  return [
    name,
    words.map((w) => w[0]!.toUpperCase() + w.slice(1)).join(" "),
    words.join("_"),
    words.join("_").toUpperCase(),
    words.join(""),
  ];
}

/** Why `name` cannot be a project name, or null when it can. */
export function projectNameError(name: string): string | null {
  // The name becomes an npm scope, a Worker name, a bundle id and a TypeScript identifier.
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
    return `"${name}" is not a valid project name: use kebab-case that starts with a letter, e.g. my-app.`;
  }
  if (name.length > MAX_LENGTH) {
    return `"${name}" is too long: at most ${MAX_LENGTH} characters, so Worker names stay under 63.`;
  }
  // The root package takes this name, and two workspaces cannot share one.
  if (readWorkspaces(ROOT).some((w) => w.name === name)) {
    return `"${name}" is already the name of an app in the template.`;
  }
  return null;
}

/** One pass, so a new name that contains the old one is not replaced again. */
export function renameText(text: string, newName: string): string {
  const from = spellings(OLD_NAME);
  const to = spellings(newName);
  // Links to the template's own repository (`niway-dev/…`) must keep working.
  return text.replace(new RegExp(`(?<!niway-dev/)(?:${from.join("|")})`, "g"), (match) => {
    return to[from.indexOf(match)]!;
  });
}

/** Rewrites every file git tracks or would track; returns the changed ones. */
export function renameProject(newName: string): string[] {
  // Asking git leaves out node_modules, build output, Rust's target/ and agent worktrees.
  const ls = Bun.spawnSync(["git", "ls-files", "-z", "-co", "--exclude-standard"], { cwd: ROOT });
  if (ls.exitCode !== 0) throw new Error(`git ls-files failed: ${ls.stderr}`);

  const changed: string[] = [];
  for (const rel of new Set(ls.stdout.toString().split("\0").filter(Boolean))) {
    const full = path.join(ROOT, rel);
    // `bun install` rewrites the lockfile.
    if (rel === "bun.lock" || !existsSync(full) || !statSync(full).isFile()) continue;
    const bytes = readFileSync(full);
    if (bytes.includes(0)) continue; // binary: decoding it as text would corrupt it
    const before = bytes.toString("utf8");
    const after = renameText(before, newName);
    if (after === before) continue;
    writeFileSync(full, after);
    changed.push(rel);
  }
  return changed.sort();
}

async function main() {
  const args = process.argv.slice(2);
  const input = args.find((a) => !a.startsWith("--"))?.replace(/^@/, "");
  const error = input ? projectNameError(input) : "a new name is required.";
  if (!input || error) {
    console.error(`Error: ${error}\nUsage: bun run rename <new-name>, e.g. bun run rename my-app`);
    process.exit(2);
  }

  const changed = renameProject(input);
  console.log(`Renamed ${OLD_NAME} to ${input} in ${changed.length} files:\n`);
  for (const file of changed) console.log(`  ${file}`);

  // A name of another length moves line breaks, and `bun run verify` checks the format.
  const steps = [
    ["bun", "install"],
    ["bun", "run", "format"],
  ];
  if (args.includes("--skip-install")) {
    console.log("\nNow run `bun install` and `bun run format`.");
    return;
  }
  for (const step of steps) {
    console.log(`\nRunning ${step.join(" ")}...`);
    const code = await Bun.spawn(step, { cwd: ROOT, stdout: "inherit", stderr: "inherit" }).exited;
    if (code !== 0) {
      console.error(`Error: the files are renamed, but ${step.join(" ")} failed.`);
      process.exit(1);
    }
  }
}

if (import.meta.main) await main();

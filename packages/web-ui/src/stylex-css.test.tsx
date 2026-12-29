// @vitest-environment node
import { existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Each web app compiles this package's StyleX source itself. A token import
 * that resolves to the wrong file, or a file outside the PostCSS `include`
 * globs, still builds and type-checks but renders unstyled. These tests build
 * every app's stylesheet the way its PostCSS config does and read the result.
 */
const srcDir = dirname(fileURLToPath(import.meta.url));
const appsDir = join(srcDir, "../../../apps");
const require = createRequire(import.meta.url);

const webApps = readdirSync(appsDir).filter((app) =>
  existsSync(join(appsDir, app, "postcss.config.cjs")),
);

async function compileStylex(app: string): Promise<string> {
  const appDir = join(appsDir, app);
  const config = require(join(appDir, "postcss.config.cjs")) as {
    plugins: Record<string, Record<string, unknown>>;
  };
  const postcss = require("postcss") as typeof import("postcss").default;
  const stylexPlugin = require("@stylexjs/postcss-plugin") as (
    options: Record<string, unknown>,
  ) => import("postcss").Plugin;

  const result = await postcss([
    stylexPlugin({
      ...config.plugins["@stylexjs/postcss-plugin"],
      cwd: appDir,
      babelConfig: { babelrc: false, configFile: join(appDir, "babel.config.cjs") },
    }),
  ]).process("@stylex;", { from: join(appDir, "src/index.css") });
  return result.css;
}

const matches = (css: string, pattern: RegExp) =>
  new Set([...css.matchAll(pattern)].map((match) => match[1]));

describe.skipIf(webApps.length === 0)("compiled StyleX CSS", () => {
  it.each(webApps)(
    "%s resolves every token and includes the components",
    async (app) => {
      const css = await compileStylex(app);

      const used = matches(css, /var\((--x[0-9a-z]+)[,)]/g);
      const defined = matches(css, /(--x[0-9a-z]+)\s*:/g);
      expect([...used].filter((name) => !defined.has(name))).toEqual([]);

      // Button fill, dialog surface and the sidebar, which no app renders yet.
      expect(css).toContain("var(--primary)");
      expect(css).toContain("var(--popover)");
      expect(css).toContain("var(--sidebar-width)");
    },
    60_000,
  );
});

import { createRequire } from "node:module";

/**
 * The StyleX Babel plugin, passed inline to `@vitejs/plugin-react` by the test
 * config. The options live in `stylex.options.cjs`.
 */
const require = createRequire(import.meta.url);
const { stylexOptions } = require("./stylex.options.cjs") as {
  stylexOptions: Record<string, unknown>;
};

export const stylexBabel = ["@stylexjs/babel-plugin", stylexOptions] as const;

/**
 * This app's StyleX options. It starts from the shared set in
 * packages/web-ui/stylex.options.cjs and changes only what depends on the
 * app folder: the module-resolution root and the `@/*` alias. The Babel plugin
 * (vite.config.ts), babel.config.cjs and postcss.config.cjs all read this one
 * object, so the class names they emit always match.
 *
 * `@/*` means this app only. web-ui imports its own files by package name, so a
 * token import can never resolve to a different file here than in web-ui.
 */
const path = require("node:path");
const { stylexOptions: shared } = require("../../packages/web-ui/stylex.options.cjs");

const stylexOptions = {
  ...shared,
  unstable_moduleResolution: { type: "commonJS", rootDir: __dirname },
  // The StyleX resolver does not read tsconfig `paths`; mirror the app's alias.
  aliases: { "@/*": [path.join(__dirname, "src/*")] },
};

module.exports = { stylexOptions };

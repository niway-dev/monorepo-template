/**
 * `@stylexjs/postcss-plugin` scans the StyleX sources listed in `include` and
 * writes their atomic CSS where a stylesheet says `@stylex;` (src/index.css).
 * The include list covers this app, web-ui's components and lib (the registry
 * keeps shared styles in `lib`), and the Niway tokens. A file outside these
 * globs renders unstyled while build and type-check stay green.
 */
const { stylexOptions } = require("./stylex.options.cjs");

module.exports = {
  plugins: {
    "@stylexjs/postcss-plugin": {
      ...stylexOptions,
      include: [
        "src/**/*.{ts,tsx}",
        "../../packages/web-ui/src/{components,lib}/**/*.{ts,tsx}",
        "../../packages/tokens/stylex/*.stylex.ts",
      ],
      useCSSLayers: true,
    },
  },
};

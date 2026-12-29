/**
 * The StyleX options for this package's tests (`stylex.babel.ts`). The package
 * ships TypeScript source, so each web app compiles the components itself with
 * its own `stylex.options.cjs`. The values mirror the niway-ui consumer setup.
 *
 * `dev: false` pins hashed class names in every environment. `rootDir` is this
 * package, so the module resolution does not depend on the process cwd.
 */
const stylexOptions = {
  dev: false,
  runtimeInjection: false,
  styleResolution: "property-specificity",
  treeshakeCompensation: true,
  unstable_moduleResolution: { type: "commonJS", rootDir: __dirname },
};

module.exports = { stylexOptions };

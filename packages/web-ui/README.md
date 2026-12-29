# @monorepo-template/web-ui

The shared UI components of the web apps: [`@niway`](https://ui.niway.dev) registry components
(StyleX on Base UI), copied into this package. There is no runtime dependency on the registry and
no build step: the package exports its TypeScript source, and each web app compiles it.

## Usage

```tsx
import { Button, Card, Toaster, toast } from "@monorepo-template/web-ui";
```

```css
/* the app's src/index.css */
@import "@monorepo-template/web-ui/styles.css";
@stylex;
```

Override a component with `style`, a StyleX style. Components take no `className`, and spreading
`{...stylex.props(...)}` onto one silently replaces its own classes.

```tsx
const styles = stylex.create({ wide: { width: "100%" } });

<Button style={styles.wide}>Save</Button>;
```

A component sets `paddingBlock` and `paddingInline`, so override those two. `padding` has no effect
on it.

A web app needs, next to the import above, a `postcss.config.cjs` whose `include` covers
`packages/web-ui/src/{components,lib}` and `packages/tokens/stylex`, and a `stylex.options.cjs`.
Copy both from an existing app.

## Themes

`src/styles.css` imports the `@niway` default values (`src/lib/tokens.css`) and then one brand
file, the Niway one. To use another `@niway` theme, replace that line:

```css
@import "./lib/tokens.css";
@import "./lib/neobrutalism.css"; /* was @monorepo-template/tokens/css/theme.css */
```

Replace the line rather than adding one after it: most themes leave some variables to the defaults,
so the Niway values would show through. `theme-neobrutalism` is installed; add another with the
command below. Themes name fonts that this package does not ship, so load them in the app or the
fallback fonts apply.

To rebrand instead, change the values in `packages/tokens/css/theme.css`.

## Adding and updating components

From this folder:

```bash
bunx shadcn@4.24.1 add @niway/<name>
```

Then export it from `src/index.ts`, and put back any `catalog:` versions the CLI replaced with a
range in `package.json`.

Do not pass `--overwrite` for `@niway/theme` or a theme: those files hold brand values. To update a
component, preview with `--diff` first and merge by hand if the file has local changes. The copies here are formatted with `oxfmt`,
so part of that diff is formatting.

## What is not from the registry

- `src/components/ui/sidebar.tsx`: the registry has no sidebar. It is built from the registry's
  button, input, separator, sheet, skeleton and tooltip.
- `src/components/markdown-content.tsx`: renders Markdown with its own CSS.

Licenses are in [NOTICE](NOTICE).

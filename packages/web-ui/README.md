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
@import "./lib/kaipu.css"; /* was @monorepo-template/tokens/css/theme.css */
```

Replace the line rather than adding one after it: most themes leave some variables to the defaults,
so the Niway values would show through. `theme-kaipu` (`./lib/kaipu.css`) and
`theme-neobrutalism` (`./lib/neobrutalism.css`) are installed; add another with the command below.
Themes name fonts that this package does not ship, so load them in the app or the fallback fonts
apply.

App screens take spacing, type sizes and some radii from `packages/tokens/stylex`, so those stay
Niway's under any theme.

Kaipu's field and checkbox outlines are faint: about 1.46:1 against a card in dark mode and 1.36:1 in
light mode, below the 3:1 that WCAG asks of a control's boundary. That is the registry theme's
`--input` value, so change it there and not in `src/lib/kaipu.css`.

To rebrand instead, change the values in `packages/tokens/css/theme.css`.

## Adding and updating components

From this folder:

```bash
bunx shadcn@4.24.1 add @niway/<name>
```

Then export it from `src/index.ts`, and put back any `catalog:` versions the CLI replaced with a
range in `package.json`.

The files copied from the registry are excluded from `oxfmt` (see `.oxfmtrc.json`), so they stay as
the CLI wrote them and it skips the ones it finds unchanged. A new shared file in `src/lib` needs
its own entry there.

The CLI still asks to overwrite a file that differs: one with local edits, or one the registry has
changed since it was copied. **Answer no**, then merge that file by hand. Run `add` in a terminal:
without one, the question cannot be answered, and the command exits 0 having created nothing.

Do not pass `--overwrite` for `@niway/theme` or a theme: those files hold brand values. To update a
component, preview with `--diff` first and merge by hand if the file has local changes.

## What is not from the registry

- `src/components/ui/sidebar.tsx`: the registry has no sidebar. It is built from the registry's
  button, input, separator, sheet, skeleton and tooltip.
- `src/components/markdown-content.tsx`: renders Markdown with its own CSS.

Licenses are in [NOTICE](NOTICE).

# @monorepo-template/tokens

Design tokens for the monorepo, in two forms:

- **StyleX tokens** (`stylex/tokens.stylex.ts`): the Niway light and dark values
  as `defineVars` / `createTheme`. Web apps and web-ui components import them
  with `stylex.props`.
- **CSS variables** (`css/theme.css`): the `--background`, `--primary`,
  `--destructive`… variables that the web-ui components read, with the Niway
  values. They override the `@niway/theme` defaults that web-ui imports first.
  Dark mode is the `.dark` class, or the system preference when the page sets
  neither `.dark` nor `.light`.

There is also an older `--mt-*` generator (`src/`, `css/tokens.css`) that is
not wired into the apps.

## Exports

| Import                                    | Resolves to                     |
| ----------------------------------------- | ------------------------------- |
| `@monorepo-template/tokens/tokens.stylex` | `stylex/tokens.stylex.ts`       |
| `@monorepo-template/tokens/stylex`        | same file as above              |
| `@monorepo-template/tokens/css/theme.css` | CSS variables (light + dark)    |
| `@monorepo-template/tokens/css`           | `--mt-*` stylesheet (generated) |
| `@monorepo-template/tokens`               | `--mt-*` TS objects             |

The `files` list publishes `css`, `dist`, `src` and `stylex`.

## Rebranding

Change the values in two places, and keep them equal:

1. `stylex/tokens.stylex.ts`: the light `tokens` and the `darkTheme` overrides.
2. `css/theme.css`: the light block, and both dark blocks.

`src/theme.test.ts` checks that `theme.css` defines every color variable for
light and dark, and pins the Niway values. Update the pinned values with the
rebrand.

To use another `@niway` theme instead of the Niway look, which drops `theme.css`, see "Themes" in
the README of `packages/web-ui` (in projects with web apps).

## Editing the `--mt-*` tokens

Edit `src/base.ts` or `src/themes/*.ts`, then run `bun run generate` to rewrite
`css/tokens.css`. `bun run test` fails if the committed CSS is stale.

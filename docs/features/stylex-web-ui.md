---
title: StyleX web UI
description: Web components come from the @niway registry, styled with StyleX, themed with CSS variables.
lastVerified: 2026-12-29
paths:
  - packages/web-ui
  - packages/tokens/css/theme.css
---

# StyleX web UI

## What it does

A new project starts with the `@niway` components in its web apps, in the Niway colors, light and
dark. Replacing one CSS import gives the components and colors another `@niway` theme; spacing and
type sizes of app screens stay Niway's.

## How it works

1. `packages/web-ui` holds copies of `@niway` components, plus a local sidebar and Markdown
   renderer. It exports TypeScript source.
2. An app imports `@monorepo-template/web-ui/styles.css` and then `@stylex;` in `src/index.css`.
3. `styles.css` loads the `@niway` default variables, then the Niway values from
   `packages/tokens/css/theme.css` (the line a theme replaces), then base rules in a `reset` layer.
4. Each app's PostCSS plugin compiles the app, `web-ui/src/{components,lib}` and the Niway StyleX
   tokens into one stylesheet.
5. Dark mode is the `.dark` class, or the system preference when the page sets no class.

## Decisions

- **Copy components from `@niway`.** They are the owner's, and themes work in them.
  _Rejected:_ shadcn-cssinjs with local fixes, which never receives those changes.
  _Reopen when:_ the registry publishes a package.
- **Export source, not `dist/`.** One StyleX compilation per app, one configuration to get right.
  _Rejected:_ a library build, which compiled styles twice and lost token variables silently.
  _Reopen when:_ something outside this monorepo consumes the package.
- **Niway is one override file that a theme replaces.** That keeps a theme switch at one line.
  _Rejected:_ editing `lib/tokens.css`, which a registry update would fight; importing themes
  after Niway, which lets Niway values show through most themes. _Reopen when:_ an app must switch
  themes at runtime.
- **Overrides use the `style` prop, as the registry does.** _Rejected:_ adding `className` back,
  which forks every copied file. _Reopen when:_ the registry accepts `className`.

## Gotchas

- `{...stylex.props(x)}` spread onto a component replaces its classes. Use `style={x}`.
- `padding` on a component that sets `paddingBlock`/`paddingInline` does nothing.
- A StyleX file outside an app's PostCSS `include` renders unstyled with a green build.
- The shadcn CLI writes version ranges over `catalog:`. Restore them after `add`.
- Reformatting a copied file makes `add` ask to overwrite it; without a terminal it then creates
  nothing and exits 0. `.oxfmtrc.json` excludes the copied files.
- `theme-neobrutalism` gives success and error toasts the same colors (`--chart-2` equals
  `--destructive`). The fix belongs in the registry.
- Never `--overwrite` `@niway/theme` or a theme: they hold brand values.

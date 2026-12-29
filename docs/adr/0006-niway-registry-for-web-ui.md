# ADR 0006 — web-ui components come from the @niway registry

- **Status:** accepted
- **Date:** 2026-12-29
- **Applies to:** `packages/web-ui`, `packages/tokens/css/theme.css`, the four web apps
- **Supersedes:** decision 2 of [ADR 0004](0004-stylex-and-shadcn-cssinjs-for-web-styling.md) (the
  shadcn-cssinjs registry). The rest of 0004 stands: StyleX, no Tailwind.

## Context

The owner publishes their own StyleX component registry, [`@niway`](https://ui.niway.dev), which
derives from shadcn/ui and shadcn-cssinjs. The template copied shadcn-cssinjs and carried its own
fixes on top, so improvements to the owner's components never reached new projects, and the
`@niway` themes could not be used in them.

## Decision

1. **`web-ui` copies every component it can from `@niway`** and adds new ones with
   `bunx shadcn@4.24.1 add @niway/<name>`. The sidebar and the Markdown renderer stay local,
   because the registry has neither.
2. **`sonner` is replaced by `@niway/toast`**, which keeps the `toast.success(...)` call shape.
3. **`web-ui` exports TypeScript source.** It has no build and no `dist/`; each web app compiles
   the components with its own StyleX setup. Its files import each other by package name, so an
   app's `@/*` alias cannot capture them.
4. **The Niway look is a layer of CSS variables** in `packages/tokens/css/theme.css`, imported
   after `@niway/theme`. Another theme takes that import's place, so switching is one line and no
   Niway color, shadow or component radius remains. The spacing, type sizes and radii that app
   screens read from `packages/tokens/stylex` stay Niway's.
5. **The registry's conventions apply to overrides:** a StyleX `style` prop, no `className`.

## Alternatives rejected

- **Keep shadcn-cssinjs and restyle it with `@niway` values.** Themes would look right, but fixes
  and new behavior in the owner's components would still not arrive.
- **Install `@niway` as a package.** The registry publishes no package: it copies source.
- **Keep building `web-ui` to `dist/`.** It compiled the styles twice with two configurations. The
  old build left some token variables undefined in its stylesheet without failing.
- **Keep the old `className` support through a wrapper.** It would fork every copied file and turn
  each update into a merge.

## Consequences

- Breaking for a project that copies this change: components lose `className`, the `*Styles`
  exports (`buttonStyles`, `badgeStyles`, ...) and some parts (`SheetPortal`, `SheetOverlay`,
  `AlertDialogPortal`, `AlertDialogOverlay`, `TooltipPortal`, `TooltipArrow`).
- The focus ring is solid where it was translucent: the primary color in light, `#a98bff` in dark.
  Text fields also draw a translucent halo of the same color around their border.
- A theme may name fonts that the template does not ship.
- The copies are ours. An update is a diff and a merge, not an automatic upgrade.

## Not done here

- `packages/tokens` still has the older `--mt-*` generator, used by the desktop apps. Converging it
  with the `@niway` variables is a follow-up.

## What would reopen this

- `@niway` stops being maintained, or publishes a package.
- A project needs the sidebar or Markdown rendering to come from the registry too.

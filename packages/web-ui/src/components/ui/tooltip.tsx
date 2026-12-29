"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * A short label shown on hover and on keyboard focus. It is visual only (Base
 * UI does not link it to the trigger, and touch devices never show it), so the
 * trigger needs its own accessible name and the tooltip must not carry anything
 * the user cannot get otherwise.
 *
 * Wrap the app in one `<TooltipProvider>` so that, after one tooltip has
 * opened, its neighbours open without waiting again.
 */

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";

import {
  colors,
  layout,
  motion,
  radius,
  typography,
} from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui tooltip @ 675c31b19bc5 */

const styles = stylex.create({
  positioner: {
    isolation: "isolate",
    outline: "none",
    // Above dialogs (60) and toasts (70), which may hold the trigger.
    zIndex: 80,
  },
  content: {
    "--tooltip-enter-scale": {
      "@media (prefers-reduced-motion: reduce)": "scale(1)",
      default: "scale(0.95)",
    },
    backgroundColor: colors.foreground,
    borderRadius: radius.md,
    boxSizing: "border-box",
    color: colors.background,
    fontFamily: typography.fontSans,
    fontSize: 12,
    lineHeight: "16px",
    maxWidth: "20rem",
    opacity: {
      "[data-ending-style]": 0,
      "[data-starting-style]": 0,
      default: 1,
    },
    paddingBlock: layout.space1,
    paddingInline: layout.space2,
    textWrap: "balance",
    transform: {
      "[data-ending-style]": "var(--tooltip-enter-scale)",
      "[data-starting-style]": "var(--tooltip-enter-scale)",
      default: "scale(1)",
    },
    transformOrigin: "var(--transform-origin)",
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": motion.durationFast,
      // Set when a neighbour was already open, and for focus and dismissal.
      "[data-instant]": "0s",
      default: motion.durationBase,
    },
    transitionProperty: "opacity, transform",
    transitionTimingFunction: motion.easeStandard,
  },
});

export type TooltipProviderProps = TooltipPrimitive.Provider.Props;

const TooltipProvider = (props: TooltipProviderProps) => <TooltipPrimitive.Provider {...props} />;

export type TooltipProps = TooltipPrimitive.Root.Props;

const Tooltip = (props: TooltipProps) => <TooltipPrimitive.Root data-slot="tooltip" {...props} />;

export type TooltipTriggerProps = TooltipPrimitive.Trigger.Props;

const TooltipTrigger = (props: TooltipTriggerProps) => (
  <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
);

export type TooltipContentProps = Omit<TooltipPrimitive.Popup.Props, "className" | "style"> &
  Pick<TooltipPrimitive.Positioner.Props, "align" | "alignOffset" | "side" | "sideOffset"> & {
    /** Consumer overrides. StyleX styles, never a className string. */
    style?: StyleXStyles;
    /** Where the portal mounts; pass an element to keep a scoped theme's tokens. */
    container?: TooltipPrimitive.Portal.Props["container"];
  };

const TooltipContent = ({
  side = "top",
  sideOffset = 6,
  align = "center",
  alignOffset = 0,
  container,
  style,
  children,
  ...props
}: TooltipContentProps) => (
  <TooltipPrimitive.Portal container={container}>
    <TooltipPrimitive.Positioner
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...stylex.props(styles.positioner)}
    >
      <TooltipPrimitive.Popup
        data-slot="tooltip-content"
        {...stylex.props(styles.content, style)}
        {...props}
      >
        {children}
      </TooltipPrimitive.Popup>
    </TooltipPrimitive.Positioner>
  </TooltipPrimitive.Portal>
);

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };

"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * A Base UI Checkbox is a `role="checkbox"` span (or button with
 * `nativeButton`) with a visually hidden input beside it. It takes its
 * accessible name from a wrapping `<label>`, a sibling `<label htmlFor>`, a
 * `<Field.Label>` in the same `Field`, `aria-label` or `aria-labelledby`.
 *
 * State comes from Base UI's `data-checked`, `data-indeterminate`,
 * `data-disabled` and `data-invalid` attributes (and an explicit
 * `aria-invalid="true"`), never from a render callback.
 */

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import { CheckIcon, MinusIcon } from "lucide-react";
import type * as React from "react";

import { colors, layout, motion, radius } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui checkbox @ 423371ac4c26 */

const styles = stylex.create({
  root: {
    "::after": {
      bottom: -8,
      content: '""',
      left: -12,
      position: "absolute",
      right: -12,
      top: -8,
    },
    alignItems: "center",
    backgroundColor: {
      "[data-checked]": colors.primary,
      "[data-indeterminate]": colors.primary,
      "[data-invalid][data-invalid][data-checked]": colors.destructive,
      "[data-invalid][data-invalid][data-indeterminate]": colors.destructive,
      '[aria-invalid="true"][aria-invalid="true"][data-checked]': colors.destructive,
      '[aria-invalid="true"][aria-invalid="true"][data-indeterminate]': colors.destructive,
      default: colors.background,
    },
    borderColor: {
      "[data-checked]": colors.primaryOutline,
      "[data-indeterminate]": colors.primaryOutline,
      "[data-invalid][data-invalid]": colors.destructive,
      '[aria-invalid="true"][aria-invalid="true"]': colors.destructive,
      default: colors.input,
    },
    borderRadius: radius.sm,
    borderStyle: "solid",
    borderWidth: layout.borderWidth,
    boxShadow: {
      ":focus-visible": `0 0 0 3px color-mix(in oklab, ${colors.ring} 50%, transparent)`,
      default: null,
      "[data-invalid][data-invalid]": `0 0 0 3px color-mix(in oklab, ${colors.destructive} 20%, transparent)`,
      '[aria-invalid="true"][aria-invalid="true"]': `0 0 0 3px color-mix(in oklab, ${colors.destructive} 20%, transparent)`,
      "[data-invalid][data-invalid]:focus-visible": `0 0 0 3px color-mix(in oklab, ${colors.destructive} 55%, transparent)`,
      '[aria-invalid="true"][aria-invalid="true"]:focus-visible': `0 0 0 3px color-mix(in oklab, ${colors.destructive} 55%, transparent)`,
    },
    boxSizing: "border-box",
    color: {
      "[data-checked]": colors.primaryForeground,
      "[data-indeterminate]": colors.primaryForeground,
      default: colors.foreground,
    },
    cursor: {
      "[data-disabled]": "not-allowed",
      ":disabled": "not-allowed",
      default: "pointer",
    },
    display: "flex",
    flexShrink: 0,
    // Grows with the border width, so a thick-bordered theme keeps room for the mark.
    height: `calc(14px + 2 * ${layout.borderWidth})`,
    justifyContent: "center",
    opacity: {
      "[data-disabled]": 0.5,
      ":disabled": 0.5,
      default: 1,
    },
    outline: "none",
    padding: 0,
    position: "relative",
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": "0s",
      default: motion.durationFast,
    },
    transitionProperty: "background-color, border-color, box-shadow, color",
    transitionTimingFunction: motion.easeStandard,
    width: `calc(14px + 2 * ${layout.borderWidth})`,
  },
  indicator: {
    alignItems: "center",
    color: "currentColor",
    display: "flex",
    height: 12,
    justifyContent: "center",
    pointerEvents: "none",
    width: 12,
  },
  icon: {
    height: 12,
    pointerEvents: "none",
    width: 12,
  },
});

export type CheckboxProps = Omit<CheckboxPrimitive.Root.Props, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
  /** The checked mark; a lucide `CheckIcon` at 12 px by default. */
  indicatorIcon?: React.ReactNode;
  /** The indeterminate mark; a lucide `MinusIcon` at 12 px by default. */
  indeterminateIcon?: React.ReactNode;
};

const Checkbox = ({ style, indicatorIcon, indeterminateIcon, ...props }: CheckboxProps) => (
  <CheckboxPrimitive.Root data-slot="checkbox" {...stylex.props(styles.root, style)} {...props}>
    <CheckboxPrimitive.Indicator
      render={(indicatorProps, state) => (
        <span
          {...indicatorProps}
          data-slot="checkbox-indicator"
          {...stylex.props(styles.indicator)}
        >
          {state.indeterminate
            ? (indeterminateIcon ?? <MinusIcon aria-hidden="true" {...stylex.props(styles.icon)} />)
            : (indicatorIcon ?? <CheckIcon aria-hidden="true" {...stylex.props(styles.icon)} />)}
        </span>
      )}
    />
  </CheckboxPrimitive.Root>
);

export { Checkbox };
export type { CheckboxProps as CheckboxComponentProps };

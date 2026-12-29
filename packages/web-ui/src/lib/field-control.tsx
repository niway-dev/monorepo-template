"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * The look every text field shares: Input and Textarea apply `control` first
 * and then their own box. State is read from DOM attributes: `:disabled` for
 * disabled, `[readonly]` for read-only text controls, `[data-invalid]` (set by Base UI Field.Root invalid) and
 * `[aria-invalid="true"]` for invalid. Invalid selectors repeat the attribute
 * so they beat `:hover` and `:focus-visible`; a separate focused-invalid rule
 * raises the destructive halo from 20% to 55%, so keyboard focus stays visible
 * on an invalid control.
 */

import * as stylex from "@stylexjs/stylex";

import {
  colors,
  layout,
  motion,
  radius,
  shadows,
  typography,
} from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui field-control @ 47928dbd9583 */

const fieldControlStyles = stylex.create({
  control: {
    "::placeholder": {
      color: colors.mutedForeground,
      opacity: 1,
    },
    backgroundColor: {
      ":disabled": `color-mix(in oklab, ${colors.muted} 50%, ${colors.background})`,
      "[readonly]": `color-mix(in oklab, ${colors.muted} 50%, ${colors.background})`,
      default: colors.fieldBackground,
    },
    borderColor: {
      ":focus-visible": colors.ring,
      ":hover:not(:disabled)": colors.ring,
      default: colors.input,
      "[data-invalid][data-invalid]": colors.destructive,
      '[aria-invalid="true"][aria-invalid="true"]': colors.destructive,
    },
    borderRadius: radius.field,
    borderStyle: "solid",
    borderWidth: layout.fieldBorderWidth,
    boxShadow: {
      ":focus-visible": `0 0 0 3px color-mix(in oklab, ${colors.ring} 50%, transparent)`,
      default: shadows.field,
      "[data-invalid][data-invalid]": `0 0 0 3px color-mix(in oklab, ${colors.destructive} 20%, transparent)`,
      '[aria-invalid="true"][aria-invalid="true"]': `0 0 0 3px color-mix(in oklab, ${colors.destructive} 20%, transparent)`,
      "[data-invalid][data-invalid]:focus-visible": `0 0 0 3px color-mix(in oklab, ${colors.destructive} 55%, transparent)`,
      '[aria-invalid="true"][aria-invalid="true"]:focus-visible': `0 0 0 3px color-mix(in oklab, ${colors.destructive} 55%, transparent)`,
    },
    boxSizing: "border-box",
    color: {
      ":disabled": colors.mutedForeground,
      "[readonly]": colors.mutedForeground,
      default: colors.foreground,
    },
    cursor: {
      ":disabled": "not-allowed",
      default: "auto",
    },
    fontFamily: typography.fontSans,
    fontSize: 13,
    lineHeight: "20px",
    opacity: {
      ":disabled": 0.5,
      default: 1,
    },
    outline: "none",
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": "0s",
      default: motion.durationFast,
    },
    transitionProperty: "background-color, border-color, box-shadow, color, opacity",
    transitionTimingFunction: motion.easeStandard,
    width: "100%",
  },
});

export { fieldControlStyles };

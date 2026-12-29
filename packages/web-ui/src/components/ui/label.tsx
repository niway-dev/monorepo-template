"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 */

import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import type * as React from "react";

import { colors, layout, typography } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui label @ 3731a870b460 */

const styles = stylex.create({
  root: {
    alignItems: "center",
    color: {
      "[data-disabled]": colors.mutedForeground,
      default: colors.foreground,
    },
    cursor: {
      "[data-disabled]": "not-allowed",
      '[aria-disabled="true"]': "not-allowed",
      default: "default",
    },
    display: "inline-flex",
    fontFamily: typography.fontSans,
    fontSize: 13,
    fontWeight: 500,
    gap: layout.space2,
    lineHeight: "20px",
    opacity: {
      "[data-disabled]": 0.5,
      '[aria-disabled="true"]': 0.5,
      default: 1,
    },
    userSelect: "none",
  },
});

export type LabelProps = Omit<React.ComponentProps<"label">, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

const Label = ({ style, ...props }: LabelProps) => (
  // oxlint-disable-next-line eslint-plugin-jsx-a11y/label-has-associated-control -- htmlFor or wrapping is the consumer's
  <label data-slot="label" {...stylex.props(styles.root, style)} {...props} />
);

export { Label };
export type { LabelProps as LabelComponentProps };

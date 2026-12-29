"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 */

import { Separator as SeparatorPrimitive } from "@base-ui/react/separator";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";

import { colors, layout } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui separator @ 48a0ff5b07e2 */

const styles = stylex.create({
  root: {
    backgroundColor: colors.border,
    borderStyle: "none",
    flexShrink: 0,
    margin: 0,
  },
  horizontal: {
    height: layout.borderWidth,
    width: "100%",
  },
  vertical: {
    alignSelf: "stretch",
    height: "auto",
    width: layout.borderWidth,
  },
});

export type SeparatorProps = Omit<SeparatorPrimitive.Props, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

const Separator = ({ orientation = "horizontal", style, ...props }: SeparatorProps) => (
  <SeparatorPrimitive
    data-slot="separator"
    orientation={orientation}
    {...stylex.props(
      styles.root,
      orientation === "vertical" ? styles.vertical : styles.horizontal,
      style,
    )}
    {...props}
  />
);

export { Separator };
export type { SeparatorProps as SeparatorComponentProps };

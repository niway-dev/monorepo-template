"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 */

import { Input as InputPrimitive } from "@base-ui/react/input";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import type * as React from "react";

import { fieldControlStyles } from "@monorepo-template/web-ui/lib/field-control";
import { colors, layout } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui input @ 61cfe2301e6a */

const styles = stylex.create({
  root: {
    "::file-selector-button": {
      backgroundColor: "transparent",
      borderStyle: "none",
      borderWidth: 0,
      color: colors.foreground,
      cursor: "pointer",
      fontFamily: "inherit",
      fontSize: 13,
      fontWeight: 500,
      marginInlineEnd: layout.space2,
      padding: 0,
    },
    height: layout.controlHeight,
    minWidth: 0,
    paddingBlock: layout.space1,
    paddingInline: layout.space3,
  },
});

export type InputProps = Omit<React.ComponentProps<"input">, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

const Input = ({ style, ...props }: InputProps) => (
  <InputPrimitive
    data-slot="input"
    {...stylex.props(fieldControlStyles.control, styles.root, style)}
    {...props}
  />
);

export { Input };
export type { InputProps as InputComponentProps };

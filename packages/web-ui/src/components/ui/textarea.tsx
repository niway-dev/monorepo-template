"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * Built on Base UI Field.Control rendered as a textarea, so a wrapping
 * `Field.Root invalid` (or `disabled`) reaches it as `data-invalid` /
 * `aria-invalid` and FieldLabel associates itself with it.
 */

import { Field as FieldPrimitive } from "@base-ui/react/field";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import type * as React from "react";

import { fieldControlStyles } from "@monorepo-template/web-ui/lib/field-control";
import { layout } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui textarea @ de7ad1ff3a1c */

const styles = stylex.create({
  root: {
    display: "block",
    minHeight: 64,
    paddingBlock: layout.space2,
    paddingInline: layout.space3,
    resize: "vertical",
  },
});

export type TextareaProps = Omit<React.ComponentProps<"textarea">, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

const Textarea = ({ style, ...props }: TextareaProps) => (
  <FieldPrimitive.Control
    {...(props as FieldPrimitive.Control.Props)}
    data-slot="textarea"
    render={<textarea />}
    {...stylex.props(fieldControlStyles.control, styles.root, style)}
  />
);

export { Textarea };
export type { TextareaProps as TextareaComponentProps };

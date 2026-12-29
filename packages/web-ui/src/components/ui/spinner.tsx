"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * A small StyleX keyframes spinner. Replaces an `animate-spin` class on a
 * lucide loader icon. Under `prefers-reduced-motion: reduce` the rotation
 * stops; the icon stays visible as a static status mark.
 */

import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import { Loader2Icon } from "lucide-react";
import type * as React from "react";
/* niway-ui spinner @ 8c1b6bdda293 */

const spin = stylex.keyframes({
  from: { transform: "rotate(0deg)" },
  to: { transform: "rotate(360deg)" },
});

const styles = stylex.create({
  spinner: {
    animationDuration: "1s",
    animationIterationCount: "infinite",
    animationName: {
      default: spin,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationTimingFunction: "linear",
    color: "currentColor",
    flexShrink: 0,
    transformOrigin: "center",
  },
});

export type SpinnerProps = Omit<
  React.ComponentProps<"svg">,
  "className" | "color" | "style" | "children"
> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
  /** Icon edge length in px. Defaults to 16. */
  size?: number;
  /** Accessible name announced with role="status"; pass "" to mark it decorative. */
  label?: string;
};

const Spinner = ({ style, size = 16, label = "Loading", ...props }: SpinnerProps) => (
  <Loader2Icon
    aria-hidden={label === "" ? true : undefined}
    aria-label={label === "" ? undefined : label}
    data-slot="spinner"
    role={label === "" ? undefined : "status"}
    size={size}
    {...stylex.props(styles.spinner, style)}
    {...props}
  />
);

export { Spinner };
export type { SpinnerProps as SpinnerComponentProps };

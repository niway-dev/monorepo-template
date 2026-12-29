"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 */

import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import type * as React from "react";

import { colors, radius } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui skeleton @ 4fe14a5f5ec7 */

/** A highlight sweeps once per cycle; the block itself stays still. */
const sweep = stylex.keyframes({
  from: { transform: "translateX(-100%)" },
  to: { transform: "translateX(100%)" },
});

const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  skeleton: {
    "::after": {
      animationDuration: "1.6s",
      animationIterationCount: "infinite",
      animationName: {
        default: sweep,
        [reducedMotion]: "none",
      },
      animationTimingFunction: "linear",
      backgroundColor: colors.foreground,
      content: '""',
      inset: 0,
      maskImage: "linear-gradient(90deg, transparent 0, #000 50%, transparent 100%)",
      opacity: {
        default: 0.06,
        [reducedMotion]: 0,
      },
      position: "absolute",
      WebkitMaskImage: "linear-gradient(90deg, transparent 0, #000 50%, transparent 100%)",
    },
    backgroundColor: colors.muted,
    borderRadius: radius.md,
    height: 16,
    overflow: "hidden",
    position: "relative",
  },
});

export type SkeletonProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

const Skeleton = ({ style, ...props }: SkeletonProps) => (
  <div
    data-slot="skeleton"
    aria-hidden="true"
    {...stylex.props(styles.skeleton, style)}
    {...props}
  />
);

export { Skeleton };
export type { SkeletonProps as SkeletonComponentProps };

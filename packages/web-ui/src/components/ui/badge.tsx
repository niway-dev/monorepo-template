"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 */

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";

import {
  colors,
  layout,
  motion,
  radius,
  typography,
} from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui badge @ 4aae13e108b9 */

const styles = stylex.create({
  base: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: radius.badge,
    borderStyle: "solid",
    borderWidth: layout.borderWidth,
    boxSizing: "border-box",
    display: "inline-flex",
    flexShrink: 0,
    fontFamily: typography.fontBadge,
    fontSize: 12,
    fontWeight: 500,
    fontVariantCaps: typography.labelCaps,
    letterSpacing: typography.labelLetterSpacing,
    textTransform: typography.labelTransform,
    gap: layout.space1,
    // Grows with the border width, so a thick-bordered theme keeps the text inside.
    height: `calc(18px + 2 * ${layout.borderWidth})`,
    justifyContent: "center",
    lineHeight: "16px",
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: {
      ":focus-visible": "solid",
      default: "none",
    },
    outlineWidth: 2,
    overflow: "hidden",
    paddingBlock: 0,
    paddingInline: layout.space2,
    textDecorationLine: "none",
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": "0s",
      default: motion.durationFast,
    },
    transitionProperty: "background-color, border-color, color",
    transitionTimingFunction: motion.easeStandard,
    whiteSpace: "nowrap",
    width: "fit-content",
  },
  default: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryBorder,
    color: colors.primaryForeground,
  },
  secondary: {
    borderColor: colors.filledBorder,
    backgroundColor: colors.secondary,
    color: colors.secondaryForeground,
  },
  destructive: {
    borderColor: colors.filledBorder,
    backgroundColor: `color-mix(in oklab, ${colors.destructive} 10%, transparent)`,
    color: colors.destructive,
  },
  outline: {
    borderColor: colors.border,
    color: colors.foreground,
  },
  ghost: {
    backgroundColor: {
      ":hover": colors.accent,
      default: "transparent",
    },
    color: {
      ":hover": colors.accentForeground,
      default: colors.foreground,
    },
  },
  link: {
    backgroundColor: "transparent",
    color: colors.primaryText,
    textDecorationLine: {
      ":hover": "underline",
      default: "none",
    },
    textUnderlineOffset: 4,
  },
});

export type BadgeVariant = "default" | "secondary" | "destructive" | "outline" | "ghost" | "link";

const variantStyles: Record<BadgeVariant, StyleXStyles> = {
  default: styles.default,
  secondary: styles.secondary,
  destructive: styles.destructive,
  outline: styles.outline,
  ghost: styles.ghost,
  link: styles.link,
};

export type BadgeProps = Omit<useRender.ComponentProps<"span">, "className" | "style"> & {
  variant?: BadgeVariant;
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

const Badge = ({ variant = "default", render, style, ...props }: BadgeProps) => {
  const styleProps = stylex.props(styles.base, variantStyles[variant], style);

  return useRender({
    defaultTagName: "span",
    props: mergeProps(
      {
        "data-slot": "badge",
        "data-variant": variant,
        style: styleProps.style,
        className: styleProps.className,
      },
      props,
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  });
};

export { Badge };
export type { BadgeProps as BadgeComponentProps };

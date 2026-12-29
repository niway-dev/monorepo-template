"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 */

import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import type * as React from "react";

import { colors, layout, radius, typography } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui empty @ 502fc4ffe08b */

const styles = stylex.create({
  empty: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderStyle: "dashed",
    borderWidth: layout.borderWidth,
    boxSizing: "border-box",
    color: colors.foreground,
    display: "flex",
    flex: 1,
    flexDirection: "column",
    fontFamily: typography.fontSans,
    gap: layout.space4,
    justifyContent: "center",
    minWidth: 0,
    padding: layout.space6,
    textAlign: "center",
    textWrap: "balance",
    width: "100%",
  },
  header: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    gap: layout.space2,
    maxWidth: "24rem",
  },
  mediaBase: {
    alignItems: "center",
    display: "flex",
    flexShrink: 0,
    justifyContent: "center",
    marginBottom: layout.space2,
  },
  mediaDefault: {
    backgroundColor: "transparent",
  },
  mediaIcon: {
    backgroundColor: colors.muted,
    borderRadius: radius.md,
    color: colors.foreground,
    height: 32,
    width: 32,
  },
  title: {
    fontFamily: typography.fontTitle,
    letterSpacing: typography.titleLetterSpacing,
    textTransform: typography.titleTransform,
    fontSize: 14,
    fontWeight: typography.weightTitle,
    lineHeight: "20px",
    margin: 0,
  },
  description: {
    color: colors.mutedForeground,
    fontSize: 13,
    lineHeight: "20px",
    margin: 0,
    maxWidth: "20rem",
  },
  content: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    fontSize: 13,
    gap: layout.space2,
    maxWidth: "24rem",
    minWidth: 0,
    textWrap: "balance",
    width: "100%",
  },
});

type DivProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

export type EmptyProps = DivProps;

const Empty = ({ style, ...props }: EmptyProps) => (
  <div data-slot="empty" {...stylex.props(styles.empty, style)} {...props} />
);

export type EmptyHeaderProps = DivProps;

const EmptyHeader = ({ style, ...props }: EmptyHeaderProps) => (
  <div data-slot="empty-header" {...stylex.props(styles.header, style)} {...props} />
);

export type EmptyMediaVariant = "default" | "icon";

const mediaVariantStyles: Record<EmptyMediaVariant, StyleXStyles> = {
  default: styles.mediaDefault,
  icon: styles.mediaIcon,
};

export type EmptyMediaProps = DivProps & { variant?: EmptyMediaVariant };

const EmptyMedia = ({ style, variant = "default", ...props }: EmptyMediaProps) => (
  <div
    data-slot="empty-icon"
    data-variant={variant}
    {...stylex.props(styles.mediaBase, mediaVariantStyles[variant], style)}
    {...props}
  />
);

export type EmptyTitleProps = DivProps;

const EmptyTitle = ({ style, ...props }: EmptyTitleProps) => (
  <div data-slot="empty-title" {...stylex.props(styles.title, style)} {...props} />
);

export type EmptyDescriptionProps = DivProps;

const EmptyDescription = ({ style, ...props }: EmptyDescriptionProps) => (
  <div data-slot="empty-description" {...stylex.props(styles.description, style)} {...props} />
);

export type EmptyContentProps = DivProps;

const EmptyContent = ({ style, ...props }: EmptyContentProps) => (
  <div data-slot="empty-content" {...stylex.props(styles.content, style)} {...props} />
);

export { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle };

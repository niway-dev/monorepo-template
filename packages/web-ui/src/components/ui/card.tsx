"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 */

import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import type * as React from "react";

import {
  colors,
  layout,
  radius,
  shadows,
  typography,
} from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui card @ ff22b48124e6 */

const styles = stylex.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.xl,
    backdropFilter: layout.surfaceFilter,
    borderStyle: layout.cardBorderStyle,
    borderWidth: layout.cardBorderWidth,
    boxShadow: shadows.card,
    boxSizing: "border-box",
    color: colors.cardForeground,
    display: "flex",
    flexDirection: "column",
    fontFamily: typography.fontSans,
    fontSize: 13,
    gap: layout.space4,
    lineHeight: "20px",
    overflow: "hidden",
    paddingBlock: layout.space4,
  },
  header: {
    alignItems: "start",
    display: "grid",
    gap: 6,
    gridAutoRows: "min-content",
    gridTemplateColumns: "minmax(0, 1fr) auto",
    paddingInline: layout.space4,
  },
  title: {
    fontFamily: typography.fontTitle,
    letterSpacing: typography.titleLetterSpacing,
    textTransform: typography.titleTransform,
    fontSize: 16,
    fontWeight: typography.weightTitle,
    gridColumnStart: 1,
    lineHeight: "24px",
    margin: 0,
  },
  description: {
    color: colors.mutedForeground,
    fontSize: 13,
    gridColumnStart: 1,
    lineHeight: "20px",
    margin: 0,
  },
  action: {
    alignSelf: "start",
    gridColumnStart: 2,
    gridRowEnd: "span 2",
    gridRowStart: 1,
    justifySelf: "end",
  },
  content: {
    paddingInline: layout.space4,
  },
  footer: {
    alignItems: "center",
    borderTopColor: colors.border,
    borderTopStyle: "solid",
    borderTopWidth: layout.borderWidth,
    display: "flex",
    gap: layout.space2,
    paddingInline: layout.space4,
    paddingTop: layout.space4,
    // The card's bottom padding moved into the footer so the divider spans the edge.
    marginBottom: `calc(-1 * ${layout.space4})`,
    paddingBottom: layout.space4,
  },
});

type DivProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

export type CardProps = DivProps;

const Card = ({ style, ...props }: CardProps) => (
  <div data-slot="card" {...stylex.props(styles.card, style)} {...props} />
);

export type CardHeaderProps = DivProps;

const CardHeader = ({ style, ...props }: CardHeaderProps) => (
  <div data-slot="card-header" {...stylex.props(styles.header, style)} {...props} />
);

export type CardTitleProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  style?: StyleXStyles;
};

const CardTitle = ({ style, ...props }: CardTitleProps) => (
  <div data-slot="card-title" {...stylex.props(styles.title, style)} {...props} />
);

export type CardDescriptionProps = DivProps;

const CardDescription = ({ style, ...props }: CardDescriptionProps) => (
  <div data-slot="card-description" {...stylex.props(styles.description, style)} {...props} />
);

export type CardActionProps = DivProps;

const CardAction = ({ style, ...props }: CardActionProps) => (
  <div data-slot="card-action" {...stylex.props(styles.action, style)} {...props} />
);

export type CardContentProps = DivProps;

const CardContent = ({ style, ...props }: CardContentProps) => (
  <div data-slot="card-content" {...stylex.props(styles.content, style)} {...props} />
);

export type CardFooterProps = DivProps;

const CardFooter = ({ style, ...props }: CardFooterProps) => (
  <div data-slot="card-footer" {...stylex.props(styles.footer, style)} {...props} />
);

export { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };

"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 */

import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import type * as React from "react";

import { colors, layout, motion, typography } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui table @ c6944f407634 */

/*
 * StyleX has no bare descendant selectors. A `:nth-child(n) > tr...` key on a
 * container's style compiles to a child selector (the `:nth-child(n)` matches
 * any element and raises specificity), so tbody/tfoot above can own their
 * rows' last-child border rule.
 */
const styles = stylex.create({
  container: {
    overflowX: "auto",
    position: "relative",
    width: "100%",
  },
  table: {
    borderCollapse: "collapse",
    captionSide: "bottom",
    fontFamily: typography.fontSans,
    fontSize: 13,
    lineHeight: "20px",
    width: "100%",
  },
  body: {
    borderBottomWidth: {
      ":nth-child(n) > tr:last-child": 0,
      default: null,
    },
  },
  footer: {
    backgroundColor: `color-mix(in oklab, ${colors.muted} 50%, transparent)`,
    borderBottomWidth: {
      ":nth-child(n) > tr:last-child": 0,
      default: null,
    },
    borderTopColor: colors.border,
    borderTopStyle: "solid",
    borderTopWidth: layout.borderWidth,
    fontWeight: 500,
  },
  row: {
    backgroundColor: {
      ":has([aria-expanded=true])": `color-mix(in oklab, ${colors.muted} 50%, transparent)`,
      ":hover": `color-mix(in oklab, ${colors.muted} 50%, transparent)`,
      ":nth-child(n)[data-state=selected]": colors.muted,
      default: "transparent",
    },
    borderBottomColor: colors.border,
    borderBottomStyle: "solid",
    borderBottomWidth: layout.borderWidth,
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": "0s",
      default: motion.durationFast,
    },
    transitionProperty: "color, background-color, border-color",
    transitionTimingFunction: motion.easeStandard,
  },
  head: {
    color: colors.foreground,
    fontSize: 13,
    fontWeight: 500,
    height: 40,
    lineHeight: "20px",
    paddingInline: layout.space2,
    paddingRight: {
      ":has([role=checkbox])": 0,
      default: null,
    },
    textAlign: "left",
    verticalAlign: "middle",
    whiteSpace: "nowrap",
  },
  cell: {
    paddingBlock: layout.space2,
    paddingInline: layout.space2,
    paddingRight: {
      ":has([role=checkbox])": 0,
      default: null,
    },
    verticalAlign: "middle",
  },
  caption: {
    color: colors.mutedForeground,
    fontSize: 12,
    lineHeight: "16px",
    marginTop: layout.space4,
  },
});

type PartProps<T extends React.ElementType> = Omit<
  React.ComponentProps<T>,
  "className" | "style"
> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

export type TableProps = PartProps<"table">;

const Table = ({ style, ...props }: TableProps) => (
  <div data-slot="table-container" {...stylex.props(styles.container)}>
    <table data-slot="table" {...stylex.props(styles.table, style)} {...props} />
  </div>
);

export type TableHeaderProps = PartProps<"thead">;

const TableHeader = ({ style, ...props }: TableHeaderProps) => (
  // Header rows already get their bottom border from TableRow; no extra rule.
  <thead data-slot="table-header" {...stylex.props(style)} {...props} />
);

export type TableBodyProps = PartProps<"tbody">;

const TableBody = ({ style, ...props }: TableBodyProps) => (
  <tbody data-slot="table-body" {...stylex.props(styles.body, style)} {...props} />
);

export type TableFooterProps = PartProps<"tfoot">;

const TableFooter = ({ style, ...props }: TableFooterProps) => (
  <tfoot data-slot="table-footer" {...stylex.props(styles.footer, style)} {...props} />
);

export type TableRowProps = PartProps<"tr">;

const TableRow = ({ style, ...props }: TableRowProps) => (
  <tr data-slot="table-row" {...stylex.props(styles.row, style)} {...props} />
);

export type TableHeadProps = PartProps<"th">;

const TableHead = ({ style, ...props }: TableHeadProps) => (
  <th data-slot="table-head" {...stylex.props(styles.head, style)} {...props} />
);

export type TableCellProps = PartProps<"td">;

const TableCell = ({ style, ...props }: TableCellProps) => (
  <td data-slot="table-cell" {...stylex.props(styles.cell, style)} {...props} />
);

export type TableCaptionProps = PartProps<"caption">;

const TableCaption = ({ style, ...props }: TableCaptionProps) => (
  <caption data-slot="table-caption" {...stylex.props(styles.caption, style)} {...props} />
);

export { Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow };

"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * The panel's height animates from Base UI's `--accordion-panel-height`, and
 * the chevron turns with the trigger's `[data-panel-open]`.
 */

import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import { ChevronDownIcon } from "lucide-react";
import * as React from "react";

import { colors, layout, motion, typography } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui accordion @ b69a9e0f38eb */

const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    fontFamily: typography.fontSans,
    width: "100%",
  },
  item: {
    borderBottomColor: colors.border,
    borderBottomStyle: "solid",
    borderBottomWidth: {
      ":last-child": 0,
      default: layout.borderWidth,
    },
  },
  header: {
    display: "flex",
    margin: 0,
  },
  trigger: {
    // The chevron is a child, so the open state reaches it through a variable.
    "--accordion-icon-turn": {
      "[data-panel-open]": "180deg",
      default: "0deg",
    },
    alignItems: "center",
    backgroundColor: "transparent",
    borderStyle: "none",
    color: colors.foreground,
    cursor: {
      "[data-disabled]": "not-allowed",
      default: "pointer",
    },
    display: "flex",
    flex: 1,
    fontFamily: "inherit",
    fontSize: 14,
    fontWeight: 500,
    gap: layout.space3,
    justifyContent: "space-between",
    lineHeight: "20px",
    minWidth: 0,
    opacity: {
      "[data-disabled]": 0.5,
      default: 1,
    },
    outlineColor: colors.ring,
    outlineOffset: -2,
    outlineStyle: {
      ":focus-visible": "solid",
      default: "none",
    },
    outlineWidth: 2,
    paddingBlock: layout.space3,
    paddingInline: layout.space1,
    textAlign: "start",
  },
  // The title shrinks and breaks long words, so it never pushes the chevron out.
  title: {
    alignItems: "center",
    display: "flex",
    gap: layout.space3,
    minWidth: 0,
    overflowWrap: "anywhere",
  },
  icon: {
    color: colors.mutedForeground,
    flexShrink: 0,
    pointerEvents: "none",
    transform: "rotate(var(--accordion-icon-turn))",
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": "0s",
      default: motion.durationBase,
    },
    transitionProperty: "transform",
    transitionTimingFunction: motion.easeStandard,
  },
  panel: {
    fontSize: 14,
    height: {
      "[data-ending-style]": 0,
      "[data-starting-style]": 0,
      default: "var(--accordion-panel-height)",
    },
    lineHeight: "22px",
    overflow: "hidden",
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": "0s",
      default: motion.durationBase,
    },
    transitionProperty: "height",
    transitionTimingFunction: motion.easeStandard,
  },
  body: {
    color: colors.mutedForeground,
    paddingBottom: layout.space3,
    paddingInline: layout.space1,
  },
});

export type AccordionProps = Omit<AccordionPrimitive.Root.Props, "className" | "style"> & {
  /** Consumer overrides. StyleX styles, never a className string. */
  style?: StyleXStyles;
};

const Accordion = ({ style, ...props }: AccordionProps) => (
  <AccordionPrimitive.Root data-slot="accordion" {...stylex.props(styles.root, style)} {...props} />
);

export type AccordionItemProps = Omit<AccordionPrimitive.Item.Props, "className" | "style"> & {
  style?: StyleXStyles;
};

const AccordionItem = ({ style, ...props }: AccordionItemProps) => (
  <AccordionPrimitive.Item
    data-slot="accordion-item"
    {...stylex.props(styles.item, style)}
    {...props}
  />
);

export type AccordionTriggerProps = Omit<
  AccordionPrimitive.Trigger.Props,
  "className" | "style"
> & {
  style?: StyleXStyles;
  /** The level of the heading around the trigger, to fit the page's outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** The chevron; lucide `ChevronDownIcon` at 16 px by default. */
  icon?: React.ReactNode;
};

const AccordionTrigger = ({
  headingLevel = 3,
  icon,
  style,
  children,
  ...props
}: AccordionTriggerProps) => (
  <AccordionPrimitive.Header
    render={React.createElement(`h${headingLevel}`)}
    {...stylex.props(styles.header)}
  >
    <AccordionPrimitive.Trigger
      data-slot="accordion-trigger"
      {...stylex.props(styles.trigger, style)}
      {...props}
    >
      <span data-slot="accordion-trigger-title" {...stylex.props(styles.title)}>
        {children}
      </span>
      <span data-slot="accordion-trigger-icon" aria-hidden="true" {...stylex.props(styles.icon)}>
        {icon ?? <ChevronDownIcon size={16} style={{ display: "block" }} />}
      </span>
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>
);

export type AccordionContentProps = Omit<AccordionPrimitive.Panel.Props, "className" | "style"> & {
  style?: StyleXStyles;
};

const AccordionContent = ({ style, children, ...props }: AccordionContentProps) => (
  <AccordionPrimitive.Panel
    data-slot="accordion-content"
    {...stylex.props(styles.panel, style)}
    {...props}
  >
    <div {...stylex.props(styles.body)}>{children}</div>
  </AccordionPrimitive.Panel>
);

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };

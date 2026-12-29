"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * A dialog that slides in from a screen edge. It is Dialog with another shape:
 * the backdrop, the close button, focus handling and the dialog layer are the
 * ones in `dialog.tsx`, so a fix there reaches the sheet too.
 */

import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  type DialogCloseProps,
  type DialogContentProps,
  type DialogDescriptionProps,
  type DialogFooterProps,
  type DialogHeaderProps,
  type DialogProps,
  type DialogTitleProps,
  type DialogTriggerProps,
} from "@monorepo-template/web-ui/components/ui/dialog";
import { layout, motion } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui sheet @ 54142761dd78 */

/* Every property here replaces the one Dialog sets for its centered box. */
const styles = stylex.create({
  content: {
    // The slide distance lives in a variable so the reduced-motion media query
    // can neutralise it: the sheet then only fades.
    "--sheet-offset": {
      "@media (prefers-reduced-motion: reduce)": "0%",
      default: "100%",
    },
    alignContent: "flex-start",
    borderRadius: 0,
    borderWidth: 0,
    display: "flex",
    flexDirection: "column",
    left: "auto",
    maxWidth: "none",
    top: "auto",
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": motion.durationFast,
      default: motion.durationSlow,
    },
  },
  footer: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    flexDirection: "column",
    justifyContent: "flex-start",
    marginTop: "auto",
  },
});

const sides = stylex.create({
  right: {
    borderLeftWidth: layout.borderWidth,
    height: "100dvh",
    maxHeight: "100dvh",
    right: 0,
    top: 0,
    transform: {
      "[data-ending-style]": "translateX(var(--sheet-offset))",
      "[data-starting-style]": "translateX(var(--sheet-offset))",
      default: "translateX(0)",
    },
    width: "min(85vw, 24rem)",
  },
  left: {
    borderRightWidth: layout.borderWidth,
    height: "100dvh",
    left: 0,
    maxHeight: "100dvh",
    top: 0,
    transform: {
      "[data-ending-style]": "translateX(calc(-1 * var(--sheet-offset)))",
      "[data-starting-style]": "translateX(calc(-1 * var(--sheet-offset)))",
      default: "translateX(0)",
    },
    width: "min(85vw, 24rem)",
  },
  top: {
    borderBottomWidth: layout.borderWidth,
    left: 0,
    maxHeight: "85dvh",
    right: 0,
    top: 0,
    transform: {
      "[data-ending-style]": "translateY(calc(-1 * var(--sheet-offset)))",
      "[data-starting-style]": "translateY(calc(-1 * var(--sheet-offset)))",
      default: "translateY(0)",
    },
    width: "100%",
  },
  bottom: {
    borderTopWidth: layout.borderWidth,
    bottom: 0,
    left: 0,
    maxHeight: "85dvh",
    right: 0,
    transform: {
      "[data-ending-style]": "translateY(var(--sheet-offset))",
      "[data-starting-style]": "translateY(var(--sheet-offset))",
      default: "translateY(0)",
    },
    width: "100%",
  },
});

export type SheetSide = keyof typeof sides;

export type SheetProps = DialogProps;

const Sheet = (props: SheetProps) => <Dialog {...props} />;

export type SheetTriggerProps = DialogTriggerProps;

const SheetTrigger = (props: SheetTriggerProps) => (
  <DialogTrigger data-slot="sheet-trigger" {...props} />
);

export type SheetCloseProps = DialogCloseProps;

const SheetClose = (props: SheetCloseProps) => <DialogClose data-slot="sheet-close" {...props} />;

export type SheetContentProps = DialogContentProps & {
  /** The screen edge the sheet slides from. */
  side?: SheetSide;
};

const SheetContent = ({ side = "right", style, ...props }: SheetContentProps) => (
  <DialogContent
    data-slot="sheet-content"
    data-side={side}
    // StyleX types a `transform` with attribute conditions as unknown, hence the cast.
    style={[styles.content, sides[side] as StyleXStyles, style]}
    {...props}
  />
);

export type SheetHeaderProps = DialogHeaderProps;

const SheetHeader = (props: SheetHeaderProps) => (
  <DialogHeader data-slot="sheet-header" {...props} />
);

export type SheetFooterProps = DialogFooterProps;

const SheetFooter = ({ style, ...props }: SheetFooterProps) => (
  <DialogFooter data-slot="sheet-footer" style={[styles.footer, style]} {...props} />
);

export type SheetTitleProps = DialogTitleProps;

const SheetTitle = (props: SheetTitleProps) => <DialogTitle data-slot="sheet-title" {...props} />;

export type SheetDescriptionProps = DialogDescriptionProps;

const SheetDescription = (props: SheetDescriptionProps) => (
  <DialogDescription data-slot="sheet-description" {...props} />
);

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
};

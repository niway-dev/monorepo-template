"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * A dialog that asks before something happens. A click outside does not close
 * it, it is announced as `alertdialog`, and focus starts on its first button,
 * so put Cancel before the action. Base UI's AlertDialog shares Dialog's parts,
 * so the box, focus handling and layer are the ones in `dialog.tsx`.
 */

import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import type * as React from "react";

import {
  Button,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
} from "@monorepo-template/web-ui/components/ui/button";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  type DialogContentProps,
  type DialogDescriptionProps,
  type DialogFooterProps,
  type DialogHeaderProps,
  type DialogTitleProps,
  type DialogTriggerProps,
} from "@monorepo-template/web-ui/components/ui/dialog";
import { colors, layout, radius } from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui alert-dialog @ 6e0c5ecc06f5 */

const styles = stylex.create({
  small: {
    maxWidth: {
      "@media (min-width: 640px)": "20rem",
      default: "calc(100% - 2rem)",
    },
  },
  media: {
    alignItems: "center",
    backgroundColor: colors.muted,
    borderRadius: radius.md,
    display: "inline-flex",
    height: 40,
    justifyContent: "center",
    marginBottom: layout.space1,
    width: 40,
  },
});

export type AlertDialogProps = AlertDialogPrimitive.Root.Props;

const AlertDialog = (props: AlertDialogProps) => (
  <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
);

export type AlertDialogTriggerProps = DialogTriggerProps;

const AlertDialogTrigger = (props: AlertDialogTriggerProps) => (
  <DialogTrigger data-slot="alert-dialog-trigger" {...props} />
);

export type AlertDialogContentProps = Omit<
  DialogContentProps,
  "closeIcon" | "closeLabel" | "showCloseButton"
> & {
  size?: "default" | "sm";
};

const AlertDialogContent = ({ size = "default", style, ...props }: AlertDialogContentProps) => (
  <DialogContent
    data-slot="alert-dialog-content"
    data-size={size}
    style={[size === "sm" && styles.small, style]}
    showCloseButton={false}
    {...props}
  />
);

export type AlertDialogHeaderProps = DialogHeaderProps;

const AlertDialogHeader = (props: AlertDialogHeaderProps) => (
  <DialogHeader data-slot="alert-dialog-header" {...props} />
);

export type AlertDialogMediaProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  style?: StyleXStyles;
};

/** A box for an icon, above the title. */
const AlertDialogMedia = ({ style, ...props }: AlertDialogMediaProps) => (
  <div data-slot="alert-dialog-media" {...stylex.props(styles.media, style)} {...props} />
);

export type AlertDialogFooterProps = Omit<DialogFooterProps, "showCloseButton" | "closeLabel">;

const AlertDialogFooter = (props: AlertDialogFooterProps) => (
  <DialogFooter data-slot="alert-dialog-footer" {...props} />
);

export type AlertDialogTitleProps = DialogTitleProps;

const AlertDialogTitle = (props: AlertDialogTitleProps) => (
  <DialogTitle data-slot="alert-dialog-title" {...props} />
);

export type AlertDialogDescriptionProps = DialogDescriptionProps;

const AlertDialogDescription = (props: AlertDialogDescriptionProps) => (
  <DialogDescription data-slot="alert-dialog-description" {...props} />
);

export type AlertDialogActionProps = ButtonProps;

/**
 * The button that confirms. It does not close the dialog by itself, so the
 * dialog can stay open while the work runs: close it with `open`/`onOpenChange`.
 */
const AlertDialogAction = (props: AlertDialogActionProps) => (
  <Button data-slot="alert-dialog-action" {...props} />
);

export type AlertDialogCancelProps = Omit<
  AlertDialogPrimitive.Close.Props,
  "className" | "style"
> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  style?: StyleXStyles;
};

const AlertDialogCancel = ({
  variant = "outline",
  size = "default",
  style,
  ...props
}: AlertDialogCancelProps) => (
  <AlertDialogPrimitive.Close
    data-slot="alert-dialog-cancel"
    render={<Button variant={variant} size={size} style={style} />}
    {...props}
  />
);

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
};

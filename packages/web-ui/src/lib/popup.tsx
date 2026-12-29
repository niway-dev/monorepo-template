"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 *
 * What every floating primitive shares: the popup surface, the option row, the
 * modal scrim and the layer each one draws on.
 *
 * Layers: a menu, popover or select normally sits on the popover layer (50),
 * below a dialog (60). One opened inside a dialog takes the dialog's layer and
 * wins by portal order, because its portal is appended after the dialog's.
 * Dialog and sheet content say so with <DialogLayer>.
 *
 * State is read from data attributes (Base UI's [data-highlighted],
 * [data-disabled], [data-starting-style], [data-ending-style]) inside
 * stylex.create, never from a className or render callback: the callbacks only
 * return `.className`, which silently drops the inline `--x-*` variables a
 * dynamic StyleX rule needs.
 */

import * as stylex from "@stylexjs/stylex";
import { createContext, useContext, type ReactNode } from "react";

import {
  colors,
  layout,
  motion,
  radius,
  shadows,
  typography,
} from "@monorepo-template/web-ui/lib/tokens.stylex";
/* niway-ui popup @ caafd1ab9ac9 */

const zIndex = {
  popover: 50,
  dialog: 60,
} as const;

const popupStyles = stylex.create({
  layerDialog: { zIndex: zIndex.dialog },
  layerPopover: { zIndex: zIndex.popover },

  menuShape: { borderRadius: radius.lg },
  dialogShape: { borderRadius: radius.xl },

  surface: {
    backdropFilter: layout.surfaceFilter,
    backgroundColor: colors.popover,
    borderColor: colors.border,
    borderStyle: "solid",
    borderWidth: layout.borderWidth,
    boxSizing: "border-box",
    boxShadow: shadows.lg,
    color: colors.popoverForeground,
    fontFamily: typography.fontSans,
    outline: "none",
  },

  overlay: {
    // StyleX emits the -webkit- prefix for backdropFilter itself.
    backdropFilter: `blur(${layout.overlayBlur})`,
    backgroundColor: colors.overlay,
    inset: 0,
    isolation: "isolate",
    opacity: {
      "[data-ending-style]": 0,
      "[data-starting-style]": 0,
      default: 1,
    },
    position: "fixed",
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": motion.durationFast,
      default: motion.durationBase,
    },
    transitionProperty: "opacity",
    transitionTimingFunction: motion.easeStandard,
    zIndex: zIndex.dialog,
  },

  option: {
    alignItems: "center",
    backgroundColor: {
      "[data-highlighted]": colors.accent,
      default: "transparent",
    },
    borderRadius: radius.sm,
    boxSizing: "border-box",
    color: {
      "[data-highlighted]": colors.accentForeground,
      default: colors.popoverForeground,
    },
    cursor: {
      "[data-disabled]": "not-allowed",
      default: "default",
    },
    display: "flex",
    fontFamily: typography.fontSans,
    fontSize: 13,
    gap: layout.space2,
    lineHeight: "20px",
    minHeight: 30,
    opacity: {
      "[data-disabled]": 0.5,
      default: 1,
    },
    outline: "none",
    paddingBlock: 6,
    paddingInlineEnd: layout.space8,
    paddingInlineStart: layout.space2,
    position: "relative",
    // Menu items may render as links (render={<a />}); the UA underline does not belong on rows.
    textDecorationLine: "none",
    userSelect: "none",
  },

  optionLabel: {
    color: colors.mutedForeground,
    fontFamily: typography.fontSans,
    fontSize: 12,
    fontWeight: 500,
    lineHeight: "16px",
    paddingBlock: layout.space2,
    paddingInline: layout.space2,
  },

  separator: {
    backgroundColor: colors.border,
    height: 1,
    marginBlock: layout.space1,
    // Inside a list padded by space1 the line runs the full width of the popup.
    marginInline: `calc(-1 * ${layout.space1})`,
    pointerEvents: "none",
  },
});

const InDialogContext = createContext(false);

/** Wraps the content of a dialog or sheet, so popups opened from it draw above it. */
const DialogLayer = ({ children }: { children: ReactNode }) => (
  <InDialogContext.Provider value>{children}</InDialogContext.Provider>
);

/** The layer style for the positioner of a menu, popover, select or combobox. */
const usePopupLayer = () =>
  useContext(InDialogContext) ? popupStyles.layerDialog : popupStyles.layerPopover;

export { DialogLayer, popupStyles, usePopupLayer };

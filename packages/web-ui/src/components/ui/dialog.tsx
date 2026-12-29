"use client";

/*
 * Derived from shadcn/ui (MIT, Copyright (c) 2023 shadcn) and
 * shadcn-labs/shadcn-cssinjs (MIT, Copyright (c) 2026 Shadcn Labs).
 * License texts: https://github.com/niway-dev/niway-ui/blob/main/NOTICE
 */

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import * as stylex from "@stylexjs/stylex";
import type { StyleXStyles } from "@stylexjs/stylex";
import { XIcon } from "lucide-react";
import * as React from "react";

import {
  colors,
  layout,
  motion,
  radius,
  typography,
} from "@monorepo-template/web-ui/lib/tokens.stylex";
import { Button } from "@monorepo-template/web-ui/components/ui/button";
import { DialogLayer, popupStyles } from "@monorepo-template/web-ui/lib/popup";
/* niway-ui dialog @ fcb2db9e268c */

/*
 * Where focus goes when a dialog closes.
 *
 * Base UI remembers the focused element in a layout effect. React focuses an
 * `autoFocus` field before that effect runs, so Base UI remembers a field
 * inside the dialog, and closing it leaves focus on `<body>`. `OpenerProbe`
 * reads the opener earlier, in an insertion effect of the commit that mounts
 * the popup.
 */
const openersOf = new WeakMap<Element, HTMLElement[]>();

/** The focused element, then whoever opened the layer it sits in (a menu row, another dialog). */
function currentOpeners(): HTMLElement[] {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active === document.body) return [];
  // A menu row goes away with its menu, so only the menu's button can take focus back.
  const openers = active.closest('[role="menu"]') === null ? [active] : [];
  for (let node: Element | null = active; node !== null; node = node.parentElement) {
    openers.push(...(openersOf.get(node) ?? []));
    // A menu is labelled by the button that opened it.
    if (node.getAttribute("role") === "menu") {
      const trigger = document.getElementById(node.getAttribute("aria-labelledby") ?? "");
      if (trigger !== null) openers.push(trigger);
    }
  }
  return openers;
}

function OpenerProbe({ onOpeners }: { onOpeners(openers: HTMLElement[]): void }) {
  React.useInsertionEffect(() => {
    onOpeners(currentOpeners());
    // Only the mount matters: later renders happen with focus already inside.
  }, []);
  return null;
}

type FinalFocus = () => HTMLElement | boolean;

/** Spread `popupProps` on the popup, after the caller's own ref, and render `probe` inside it. */
function useDialogFocus(callerRef?: React.Ref<HTMLElement>): {
  popupProps: { ref: React.RefCallback<HTMLElement>; finalFocus: FinalFocus };
  probe: React.ReactNode;
} {
  const popup = React.useRef<HTMLElement | null>(null);
  const openers = React.useRef<HTMLElement[]>([]);

  const ref = React.useCallback(
    (element: HTMLElement | null) => {
      if (element !== null) {
        popup.current = element;
        openersOf.set(element, openers.current);
      }
      if (typeof callerRef === "function") return callerRef(element);
      if (callerRef != null) callerRef.current = element;
    },
    [callerRef],
  );

  const finalFocus = React.useCallback((): HTMLElement | boolean => {
    const active = document.activeElement;
    const free = active === null || active === document.body;
    // The action that closed the dialog already moved focus (a new dialog, the editor): keep it.
    if (!free && popup.current?.contains(active) !== true) return false;
    const inside = (element: HTMLElement) => popup.current?.contains(element) === true;
    return openers.current.find((element) => element.isConnected && !inside(element)) ?? true;
  }, []);

  return {
    popupProps: { finalFocus, ref },
    probe: <OpenerProbe onOpeners={(found) => (openers.current = found)} />,
  };
}

const styles = stylex.create({
  closeButton: {
    position: "absolute",
    right: layout.space2,
    top: layout.space2,
  },
  content: {
    // The enter/exit scale lives in a variable so the reduced-motion media
    // query can neutralise it: attribute selectors compile into a higher
    // StyleX priority layer than media queries, so a media rule on `transform`
    // itself would lose to the data-attribute rule.
    "--dialog-enter-scale": {
      "@media (prefers-reduced-motion: reduce)": "scale(1)",
      default: "scale(0.97)",
    },
    display: "grid",
    fontSize: 14,
    gap: layout.space4,
    // One column that may shrink, so a wide table scrolls inside itself instead of widening the box.
    gridTemplateColumns: "minmax(0, 1fr)",
    left: "50%",
    lineHeight: "20px",
    maxHeight: "calc(100dvh - 2rem)",
    maxWidth: {
      "@media (min-width: 640px)": "24rem",
      default: "calc(100% - 2rem)",
    },
    opacity: {
      "[data-ending-style]": 0,
      "[data-starting-style]": 0,
      default: 1,
    },
    overflow: "auto",
    padding: layout.space4,
    position: "fixed",
    top: "50%",
    transform: {
      "[data-ending-style]": "translate(-50%, -50%) var(--dialog-enter-scale)",
      "[data-starting-style]": "translate(-50%, -50%) var(--dialog-enter-scale)",
      default: "translate(-50%, -50%) scale(1)",
    },
    transitionDuration: {
      "@media (prefers-reduced-motion: reduce)": motion.durationFast,
      default: motion.durationBase,
    },
    transitionProperty: "opacity, transform",
    transitionTimingFunction: motion.easeStandard,
    width: "100%",
  },
  description: {
    color: colors.mutedForeground,
    fontFamily: typography.fontSans,
    fontSize: 14,
    lineHeight: "20px",
    margin: 0,
  },
  footer: {
    backgroundColor: `color-mix(in oklab, ${colors.muted} 50%, transparent)`,
    borderBottomLeftRadius: `calc(${radius.xl} - ${layout.borderWidth})`,
    borderBottomRightRadius: `calc(${radius.xl} - ${layout.borderWidth})`,
    borderTopColor: colors.border,
    borderTopStyle: "solid",
    borderTopWidth: layout.borderWidth,
    display: "flex",
    flexDirection: {
      "@media (min-width: 640px)": "row",
      default: "column-reverse",
    },
    gap: layout.space2,
    justifyContent: {
      "@media (min-width: 640px)": "flex-end",
      default: "flex-start",
    },
    marginBottom: `calc(-1 * ${layout.space4})`,
    marginInline: `calc(-1 * ${layout.space4})`,
    padding: layout.space4,
  },
  header: {
    display: "flex",
    flexDirection: "column",
    gap: layout.space2,
  },
  srOnly: {
    borderWidth: 0,
    clip: "rect(0, 0, 0, 0)",
    height: 1,
    margin: -1,
    overflow: "hidden",
    padding: 0,
    position: "absolute",
    whiteSpace: "nowrap",
    width: 1,
  },
  title: {
    fontFamily: typography.fontTitle,
    letterSpacing: typography.titleLetterSpacing,
    textTransform: typography.titleTransform,
    fontSize: 16,
    fontWeight: typography.weightTitle,
    lineHeight: "24px",
    margin: 0,
  },
});

export type DialogProps = DialogPrimitive.Root.Props;

const Dialog = ({ ...props }: DialogProps) => (
  <DialogPrimitive.Root data-slot="dialog" {...props} />
);

export type DialogTriggerProps = DialogPrimitive.Trigger.Props;

const DialogTrigger = ({ ...props }: DialogTriggerProps) => (
  <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
);

export type DialogPortalProps = DialogPrimitive.Portal.Props;

const DialogPortal = ({ ...props }: DialogPortalProps) => (
  <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
);

export type DialogCloseProps = DialogPrimitive.Close.Props;

const DialogClose = ({ ...props }: DialogCloseProps) => (
  <DialogPrimitive.Close data-slot="dialog-close" {...props} />
);

export type DialogOverlayProps = Omit<DialogPrimitive.Backdrop.Props, "className" | "style"> & {
  style?: StyleXStyles;
};

const DialogOverlay = ({ style, ...props }: DialogOverlayProps) => (
  <DialogPrimitive.Backdrop
    data-slot="dialog-overlay"
    {...stylex.props(popupStyles.overlay, style)}
    {...props}
  />
);

export type DialogContentProps = Omit<DialogPrimitive.Popup.Props, "className" | "style"> & {
  style?: StyleXStyles;
  showCloseButton?: boolean;
  /** The accessible name of the close button, for a screen in another language. */
  closeLabel?: string;
  /** The close icon; a lucide `X` by default. */
  closeIcon?: React.ReactNode;
  /** Where the portal mounts; pass an element to keep a scoped theme's tokens. */
  container?: DialogPrimitive.Portal.Props["container"];
};

const DialogContent = ({
  children,
  showCloseButton = true,
  closeLabel = "Close",
  closeIcon,
  style,
  container,
  ref,
  ...props
}: DialogContentProps) => {
  const { popupProps, probe } = useDialogFocus(ref);
  return (
    <DialogPortal container={container}>
      <DialogOverlay />
      <DialogPrimitive.Popup
        {...popupProps}
        data-slot="dialog-content"
        {...stylex.props(
          popupStyles.surface,
          popupStyles.dialogShape,
          popupStyles.layerDialog,
          styles.content,
          style,
        )}
        {...props}
      >
        <DialogLayer>
          {probe}
          {children}
          {showCloseButton && (
            <DialogPrimitive.Close
              data-slot="dialog-close"
              render={
                <Button variant="ghost" size="icon-sm" style={styles.closeButton}>
                  {closeIcon ?? <XIcon size={16} aria-hidden="true" />}
                  <span {...stylex.props(styles.srOnly)}>{closeLabel}</span>
                </Button>
              }
            />
          )}
        </DialogLayer>
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
};

export type DialogHeaderProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  style?: StyleXStyles;
};

const DialogHeader = ({ style, ...props }: DialogHeaderProps) => (
  <div data-slot="dialog-header" {...stylex.props(styles.header, style)} {...props} />
);

export type DialogFooterProps = Omit<React.ComponentProps<"div">, "className" | "style"> & {
  style?: StyleXStyles;
  showCloseButton?: boolean;
  closeLabel?: string;
};

const DialogFooter = ({
  showCloseButton = false,
  closeLabel = "Close",
  children,
  style,
  ...props
}: DialogFooterProps) => (
  <div data-slot="dialog-footer" {...stylex.props(styles.footer, style)} {...props}>
    {children}
    {showCloseButton && (
      <DialogPrimitive.Close
        data-slot="dialog-close"
        render={<Button variant="outline">{closeLabel}</Button>}
      />
    )}
  </div>
);

export type DialogTitleProps = Omit<DialogPrimitive.Title.Props, "className" | "style"> & {
  style?: StyleXStyles;
};

const DialogTitle = ({ style, ...props }: DialogTitleProps) => (
  <DialogPrimitive.Title
    data-slot="dialog-title"
    {...stylex.props(styles.title, style)}
    {...props}
  />
);

export type DialogDescriptionProps = Omit<
  DialogPrimitive.Description.Props,
  "className" | "style"
> & {
  style?: StyleXStyles;
};

const DialogDescription = ({ style, ...props }: DialogDescriptionProps) => (
  <DialogPrimitive.Description
    data-slot="dialog-description"
    {...stylex.props(styles.description, style)}
    {...props}
  />
);

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
